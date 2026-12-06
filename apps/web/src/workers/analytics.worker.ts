import {
  ConnectorError,
  parseCsvText,
  parseJsonText,
  parseNdjsonText,
  parseParquetBytes,
  parseXlsxBytes,
} from '@dataverity/connectors';
import type {
  Column,
  FileFormat,
  ImportConfig,
  Profile,
  ProfilingMode,
  ReconcileConfig,
  Rule,
  RulePack,
} from '@dataverity/contracts';
import { WorkerMessageSchema } from '@dataverity/contracts';
import {
  computeQualityScorecard,
  discoverRuleRecommendations,
  executeRulePack,
  profileDataset,
  reconcileDatasets,
} from '@dataverity/engine';

const activeControllers = new Map<string, AbortController>();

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
        postSafe({
          type: 'PROGRESS',
          jobId: msg.jobId,
          phase: 'Parsing Parquet locally (zero network)',
        });
        const table = await parseParquetBytes(bytes, { signal: controller.signal });
        activeControllers.delete(msg.jobId);
        postSafe({ type: 'RESULT', jobId: msg.jobId, result: table });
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
      const profilingMode = msg.config.profilingMode as ProfilingMode | undefined;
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
        ...(profilingMode !== undefined ? { profilingMode } : {}),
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
      const sampleLimit = msg.config.sampleLimit as number | undefined;

      postSafe({
        type: 'PROGRESS',
        jobId: msg.jobId,
        phase: `Evaluating ${rulePack.rules.filter((r) => r.enabled).length} rule(s) across ${
          sampleLimit !== undefined ? sampleLimit.toLocaleString() : rows.length.toLocaleString()
        } row(s)`,
      });

      const run = executeRulePack({
        runId: `run_${Date.now()}`,
        datasetId,
        datasetFingerprint,
        schema,
        rows,
        rulePack,
        ...(sampleLimit !== undefined ? { sampleLimit } : {}),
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

    if (msg.operation === 'RECOMMEND_RULES') {
      const datasetId = msg.config.datasetId as string;
      const datasetFingerprint = msg.config.datasetFingerprint as string;
      const schema = msg.config.schema as Column[];
      const profile = msg.config.profile as Profile;
      const rows = msg.config.rows as string[][];
      const existingRules = (msg.config.existingRules as Rule[] | undefined) ?? [];
      const sampleLimit = msg.config.sampleLimit as number | undefined;

      const result = discoverRuleRecommendations({
        datasetId,
        datasetFingerprint,
        schema,
        profile,
        rows,
        existingRules,
        ...(sampleLimit !== undefined ? { sampleLimit } : {}),
        signal: controller.signal,
        onProgress: (phase, completed, total) => {
          postSafe({ type: 'PROGRESS', jobId: msg.jobId, phase, completed, total });
        },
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
