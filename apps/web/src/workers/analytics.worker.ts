import { ConnectorError, parseCsvText } from '@datatrust/connectors';
import type { Column, ImportConfig } from '@datatrust/contracts';
import { WorkerMessageSchema } from '@datatrust/contracts';
import { profileDataset } from '@datatrust/engine';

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
      postSafe({
        type: 'RESULT',
        jobId: msg.jobId,
        result: table,
      });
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
      postSafe({
        type: 'RESULT',
        jobId: msg.jobId,
        result: profile,
      });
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
