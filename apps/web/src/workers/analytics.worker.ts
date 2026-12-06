import * as duckdb from '@duckdb/duckdb-wasm';
import duckdbMvpWasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import duckdbMvpWorker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdbEhWasm from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import duckdbEhWorker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';
import {
  assertValidParquetBytes,
  ConnectorError,
  parquetRecordsToParsedTable,
  parseCsvText,
  parseJsonText,
  parseNdjsonText,
  parseXlsxBytes,
} from '@dataverity/connectors';
import type {
  Column,
  FileFormat,
  ImportConfig,
  Profile,
  ReconcileConfig,
  RulePack,
} from '@dataverity/contracts';
import { WorkerMessageSchema } from '@dataverity/contracts';
import {
  computeQualityScorecard,
  executeRulePack,
  profileDataset,
  reconcileDatasets,
} from '@dataverity/engine';

const activeControllers = new Map<string, AbortController>();
let duckDbPromise: Promise<duckdb.AsyncDuckDB> | null = null;
let duckDbWorkerRef: Worker | null = null;

async function resetDuckDb(): Promise<void> {
  if (duckDbPromise) {
    try {
      const db = await duckDbPromise;
      await db.terminate();
    } catch {
      // ignore termination errors
    }
    duckDbPromise = null;
  }
  if (duckDbWorkerRef) {
    duckDbWorkerRef.terminate();
    duckDbWorkerRef = null;
  }
}

async function getSelfHostedDuckDb(): Promise<duckdb.AsyncDuckDB> {
  if (!duckDbPromise) {
    duckDbPromise = (async () => {
      const bundles: duckdb.DuckDBBundles = {
        mvp: {
          mainModule: duckdbMvpWasm,
          mainWorker: duckdbMvpWorker,
        },
        eh: {
          mainModule: duckdbEhWasm,
          mainWorker: duckdbEhWorker,
        },
      };
      const bundle = await duckdb.selectBundle(bundles);
      const worker = new Worker(bundle.mainWorker!);
      duckDbWorkerRef = worker;
      const logger = new duckdb.VoidLogger();
      const db = new duckdb.AsyncDuckDB(logger, worker);
      await db.instantiate(bundle.mainModule);
      return db;
    })();
  }
  return duckDbPromise;
}

function postSafe(msg: unknown): void {
  self.postMessage(msg);
}

self.onmessage = async (event: MessageEvent) => {
  const parsedMsg = WorkerMessageSchema.safeParse(event.data);
  if (!parsedMsg.success) {
    return;
  }

  const msg = parsedMsg.data;
  if (msg.type === 'CANCEL') {
    const ctrl = activeControllers.get(msg.jobId);
    ctrl?.abort();
    activeControllers.delete(msg.jobId);
    void resetDuckDb();
    postSafe({
      type: 'ERROR',
      jobId: msg.jobId,
      code: 'CANCELLED',
      safeMessage: 'Operation cancelled by user.',
    });
    return;
  }

  if (msg.type !== 'START') {
    return;
  }

  const controller = new AbortController();
  activeControllers.set(msg.jobId, controller);

  try {
    if (msg.operation === 'INGEST') {
      const format = (msg.config.format as FileFormat | undefined) ?? 'csv';

      if (format === 'xlsx') {
        const buffer = msg.config.bytes as ArrayBuffer;
        const sheetName = msg.config.sheetName as string | undefined;
        postSafe({
          type: 'PROGRESS',
          jobId: msg.jobId,
          phase: 'Inspecting ZIP safety & parsing XLSX',
        });
        const table = await parseXlsxBytes(new Uint8Array(buffer), {
          ...(sheetName ? { sheetName } : {}),
          signal: controller.signal,
        });
        activeControllers.delete(msg.jobId);
        postSafe({ type: 'RESULT', jobId: msg.jobId, result: table });
        return;
      }

      if (format === 'json') {
        const rawText = msg.config.rawText as string;
        const jsonPath = msg.config.jsonPath as string | undefined;
        postSafe({ type: 'PROGRESS', jobId: msg.jobId, phase: 'Parsing JSON locally' });
        const table = await parseJsonText(rawText, {
          ...(jsonPath ? { jsonPath } : {}),
          signal: controller.signal,
        });
        activeControllers.delete(msg.jobId);
        postSafe({ type: 'RESULT', jobId: msg.jobId, result: table });
        return;
      }

      if (format === 'ndjson') {
        const rawText = msg.config.rawText as string;
        postSafe({ type: 'PROGRESS', jobId: msg.jobId, phase: 'Parsing NDJSON lines locally' });
        const table = await parseNdjsonText(rawText, { signal: controller.signal });
        activeControllers.delete(msg.jobId);
        postSafe({ type: 'RESULT', jobId: msg.jobId, result: table });
        return;
      }

      if (format === 'parquet') {
        const bytes = new Uint8Array(msg.config.bytes as ArrayBuffer);
        assertValidParquetBytes(bytes);
        postSafe({
          type: 'PROGRESS',
          jobId: msg.jobId,
          phase: 'Reading Parquet via self-hosted DuckDB-Wasm',
        });
        const db = await getSelfHostedDuckDb();
        const fileName = `upload_${Date.now()}.parquet`;
        await db.registerFileBuffer(fileName, bytes);
        const conn = await db.connect();
        try {
          const arrowTable = await conn.query(`SELECT * FROM read_parquet('${fileName}') LIMIT 500000`);
          const headers = arrowTable.schema.fields.map((f) => f.name);
          const rows: string[][] = [];
          for (let r = 0; r < arrowTable.numRows; r++) {
            const rowObj = arrowTable.get(r);
            rows.push(
              headers.map((h) => {
                const v = rowObj?.[h];
                return v === null || v === undefined ? '' : String(v);
              })
            );
          }
          const table = await parquetRecordsToParsedTable(headers, rows, bytes.byteLength);
          activeControllers.delete(msg.jobId);
          postSafe({ type: 'RESULT', jobId: msg.jobId, result: table });
        } finally {
          await conn.close();
          await db.dropFile(fileName);
        }
        return;
      }

      const rawText = msg.config.rawText as string;
      const importConfig = (msg.config.importConfig ?? {}) as Partial<ImportConfig>;

      postSafe({
        type: 'PROGRESS',
        jobId: msg.jobId,
        phase: 'Parsing CSV/TSV locally',
      });

      const table = await parseCsvText(rawText, importConfig, {
        signal: controller.signal,
        onProgress: (rows) => {
          postSafe({
            type: 'PROGRESS',
            jobId: msg.jobId,
            phase: `Parsed ${rows.toLocaleString()} rows`,
            completed: rows,
          });
        },
      });

      activeControllers.delete(msg.jobId);
      postSafe({ type: 'RESULT', jobId: msg.jobId, result: table });
      return;
    }

    if (msg.operation === 'PROFILE') {
      const datasetId = msg.config.datasetId as string;
      const schema = msg.config.schema as Column[];
      const rows = msg.config.rows as string[][];
      const acceptedCount = msg.config.acceptedCount as number;
      const rejectedCount = msg.config.rejectedCount as number;
      const nullTokens = msg.config.nullTokens as string[] | undefined;
      const sampleLimit = msg.config.sampleLimit as number | undefined;
      const seed = msg.config.seed as number | undefined;

      postSafe({
        type: 'PROGRESS',
        jobId: msg.jobId,
        phase: 'Computing exact & statistical column profiles',
      });

      const profile = profileDataset({
        datasetId,
        schema,
        rows,
        acceptedCount,
        rejectedCount,
        ...(nullTokens !== undefined ? { nullTokens } : {}),
        ...(sampleLimit !== undefined ? { sampleLimit } : {}),
        ...(seed !== undefined ? { seed } : {}),
        signal: controller.signal,
      });

      activeControllers.delete(msg.jobId);
      postSafe({ type: 'RESULT', jobId: msg.jobId, result: profile });
      return;
    }

    if (msg.operation === 'RUN_RULES') {
      const datasetId = msg.config.datasetId as string;
      const datasetFingerprint = msg.config.datasetFingerprint as string;
      const schema = msg.config.schema as Column[];
      const rows = msg.config.rows as string[][];
      const rulePack = msg.config.rulePack as RulePack;
      const profile = msg.config.profile as Profile;

      postSafe({
        type: 'PROGRESS',
        jobId: msg.jobId,
        phase: `Evaluating ${rulePack.rules.filter((r) => r.enabled).length} rule(s)`,
      });

      const run = executeRulePack({
        runId: `run_${Date.now()}`,
        datasetId,
        datasetFingerprint,
        schema,
        rows,
        rulePack,
        signal: controller.signal,
      });

      const scorecard = computeQualityScorecard({ profile, run });

      activeControllers.delete(msg.jobId);
      postSafe({ type: 'RESULT', jobId: msg.jobId, result: { run, scorecard } });
      return;
    }

    if (msg.operation === 'RECONCILE') {
      postSafe({
        type: 'PROGRESS',
        jobId: msg.jobId,
        phase: 'Reconciling source and target datasets',
      });
      const result = reconcileDatasets({
        sourceFingerprint: msg.config.sourceFingerprint as string,
        targetFingerprint: msg.config.targetFingerprint as string,
        sourceSchema: msg.config.sourceSchema as Column[],
        targetSchema: msg.config.targetSchema as Column[],
        sourceRows: msg.config.sourceRows as string[][],
        targetRows: msg.config.targetRows as string[][],
        config: msg.config.reconcileConfig as ReconcileConfig,
      });
      activeControllers.delete(msg.jobId);
      postSafe({ type: 'RESULT', jobId: msg.jobId, result });
      return;
    }
  } catch (err) {
    activeControllers.delete(msg.jobId);
    if (err instanceof ConnectorError) {
      postSafe({
        type: 'ERROR',
        jobId: msg.jobId,
        code: err.code,
        safeMessage: err.message,
      });
      return;
    }
    const message = err instanceof Error ? err.message : 'Worker execution failed.';
    postSafe({
      type: 'ERROR',
      jobId: msg.jobId,
      code: message === 'CANCELLED' ? 'CANCELLED' : 'INVALID_FORMAT',
      safeMessage: message,
    });
  }
};
