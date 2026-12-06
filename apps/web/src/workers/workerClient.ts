export interface WorkerLike {
  postMessage: (message: unknown, transfer: Transferable[]) => void;
  addEventListener: (type: 'message' | 'error', listener: (ev: Event) => void) => void;
  removeEventListener: (type: 'message' | 'error', listener: (ev: Event) => void) => void;
  terminate: () => void;
}

export type WorkerOperation = 'INGEST' | 'PROFILE' | 'RUN_RULES' | 'RECONCILE' | 'RECOMMEND_RULES';

interface PendingJob {
  jobId: string;
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  onProgress?: (phase: string) => void;
  cleanup: () => void;
}

/**
 * Manages Web Worker lifecycle: jobId correlation, stale-message filtering,
 * idempotent/repeated cancellation, worker error recovery, and memory cleanup.
 */
export class WorkerJobCoordinator {
  private worker: WorkerLike | null = null;
  private activeJob: PendingJob | null = null;
  private readonly factory: () => WorkerLike;

  constructor(factory: () => WorkerLike) {
    this.factory = factory;
  }

  private getOrCreateWorker(): WorkerLike {
    if (!this.worker) {
      this.worker = this.factory();
    }
    return this.worker;
  }

  getActiveJobId(): string | null {
    return this.activeJob?.jobId ?? null;
  }

  hasWorker(): boolean {
    return this.worker !== null;
  }

  runJob<T>(
    operation: WorkerOperation,
    config: Record<string, unknown>,
    options: { transfer?: Transferable[]; onProgress?: (phase: string) => void } = {}
  ): Promise<T> {
    // Supersede any still-active job cleanly so stale responses cannot corrupt state
    if (this.activeJob) {
      this.cancelActiveJob('Superseded by a newer operation.');
    }

    let worker: WorkerLike;
    try {
      worker = this.getOrCreateWorker();
    } catch (err) {
      this.worker = null;
      return Promise.reject(
        err instanceof Error ? err : new Error('UNSUPPORTED_BROWSER: Failed to initialize worker.')
      );
    }

    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    return new Promise<T>((resolve, reject) => {
      const handleMessage = (rawEv: Event) => {
        const msg = (rawEv as MessageEvent).data as Record<string, unknown> | undefined;
        // Ignore stale or malformed messages from previous/cancelled jobs
        if (!msg || msg.jobId !== jobId || this.activeJob?.jobId !== jobId) {
          return;
        }

        if (msg.type === 'PROGRESS') {
          options.onProgress?.(String(msg.phase ?? 'Working...'));
        } else if (msg.type === 'RESULT') {
          cleanup();
          this.activeJob = null;
          resolve(msg.result as T);
        } else if (msg.type === 'ERROR') {
          cleanup();
          this.activeJob = null;
          reject(new Error(`${String(msg.code)}: ${String(msg.safeMessage)}`));
        }
      };

      const handleError = (rawEv: Event) => {
        if (this.activeJob?.jobId !== jobId) return;
        cleanup();
        this.activeJob = null;
        this.terminate();
        const errMsg =
          (rawEv as ErrorEvent).message || 'Worker crashed during execution.';
        reject(new Error(`UNSUPPORTED_BROWSER: ${errMsg}`));
      };

      const cleanup = () => {
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
      };

      this.activeJob = {
        jobId,
        resolve: resolve as (v: unknown) => void,
        reject,
        ...(options.onProgress ? { onProgress: options.onProgress } : {}),
        cleanup,
      };

      worker.addEventListener('message', handleMessage);
      worker.addEventListener('error', handleError);
      worker.postMessage(
        { type: 'START', jobId, operation, config },
        options.transfer ?? []
      );
    });
  }

  /**
   * Idempotent cancellation: safe to call repeatedly or when idle.
   */
  cancelActiveJob(reason = 'CANCELLED: Operation cancelled by user.'): void {
    const job = this.activeJob;
    if (!job) return;
    this.activeJob = null;
    job.cleanup();
    try {
      this.worker?.postMessage({ type: 'CANCEL', jobId: job.jobId }, []);
    } catch {
      // ignore if worker already terminated
    }
    job.reject(new Error(reason));
  }

  /**
   * Terminates the worker to reclaim WASM/buffer memory; next runJob reinitializes cleanly.
   */
  terminate(): void {
    if (this.activeJob) {
      this.cancelActiveJob('CANCELLED: Worker terminated.');
    }
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
