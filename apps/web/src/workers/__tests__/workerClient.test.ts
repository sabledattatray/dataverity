import { describe, expect, it } from 'vitest';
import { WorkerJobCoordinator, type WorkerLike } from '../workerClient.js';

class MockWorker implements WorkerLike {
  private listeners = new Map<string, Set<(ev: Event) => void>>();
  posted: Array<Record<string, unknown>> = [];
  terminated = false;

  postMessage(message: unknown) {
    this.posted.push(message as Record<string, unknown>);
  }
  addEventListener(type: 'message' | 'error', listener: (ev: Event) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }
  removeEventListener(type: 'message' | 'error', listener: (ev: Event) => void) {
    this.listeners.get(type)?.delete(listener);
  }
  emitMessage(data: unknown) {
    const ev = { data } as MessageEvent;
    for (const l of this.listeners.get('message') ?? []) l(ev);
  }
  emitError(message: string) {
    const ev = { message } as ErrorEvent;
    for (const l of this.listeners.get('error') ?? []) l(ev);
  }
  terminate() {
    this.terminated = true;
    this.listeners.clear();
  }
}

describe('WorkerJobCoordinator — DuckDB-Wasm & Worker Lifecycle', () => {
  it('handles cancellation, repeated cancellation, stale responses, and recovery', async () => {
    const workers: MockWorker[] = [];
    const coord = new WorkerJobCoordinator(() => {
      const w = new MockWorker();
      workers.push(w);
      return w;
    });

    const p1 = coord.runJob('INGEST', { format: 'parquet' });
    const jobId1 = coord.getActiveJobId()!;
    expect(jobId1).toBeTruthy();

    // Cancel & repeated cancel (idempotent)
    coord.cancelActiveJob();
    coord.cancelActiveJob();
    await expect(p1).rejects.toThrow(/CANCELLED/);
    expect(coord.getActiveJobId()).toBeNull();

    // Stale response for jobId1 must be ignored
    workers[0]!.emitMessage({ type: 'RESULT', jobId: jobId1, result: { stale: true } });

    // Subsequent job succeeds cleanly
    const p2 = coord.runJob<{ ok: boolean }>('PROFILE', {});
    const jobId2 = coord.getActiveJobId()!;
    workers[0]!.emitMessage({ type: 'RESULT', jobId: jobId2, result: { ok: true } });
    await expect(p2).resolves.toEqual({ ok: true });
  });

  it('supersedes concurrent requests safely and ignores stale first job', async () => {
    const w = new MockWorker();
    const coord = new WorkerJobCoordinator(() => w);

    const p1 = coord.runJob('PROFILE', { seq: 1 });
    const jobId1 = coord.getActiveJobId()!;
    const p2 = coord.runJob<{ seq: number }>('PROFILE', { seq: 2 });
    const jobId2 = coord.getActiveJobId()!;

    await expect(p1).rejects.toThrow(/Superseded/);
    w.emitMessage({ type: 'RESULT', jobId: jobId1, result: { seq: 1 } });
    w.emitMessage({ type: 'RESULT', jobId: jobId2, result: { seq: 2 } });
    await expect(p2).resolves.toEqual({ seq: 2 });
  });

  it('terminates on worker error, reclaims worker, and reinitializes on next job', async () => {
    const workers: MockWorker[] = [];
    const coord = new WorkerJobCoordinator(() => {
      const w = new MockWorker();
      workers.push(w);
      return w;
    });

    const p1 = coord.runJob('INGEST', {});
    workers[0]!.emitError('OOM in WASM');
    await expect(p1).rejects.toThrow(/OOM in WASM/);
    expect(workers[0]!.terminated).toBe(true);
    expect(coord.hasWorker()).toBe(false);

    // Reinitializes fresh worker on next job
    const p2 = coord.runJob<string>('INGEST', {});
    expect(workers).toHaveLength(2);
    workers[1]!.emitMessage({ type: 'RESULT', jobId: coord.getActiveJobId(), result: 'recovered' });
    await expect(p2).resolves.toBe('recovered');

    // Explicit terminate cleans up
    coord.terminate();
    expect(workers[1]!.terminated).toBe(true);
    expect(coord.hasWorker()).toBe(false);
  });

  it('handles failed worker initialization gracefully', async () => {
    const coord = new WorkerJobCoordinator(() => {
      throw new Error('WASM blocked');
    });
    await expect(coord.runJob('INGEST', {})).rejects.toThrow(/WASM blocked/);
    expect(coord.hasWorker()).toBe(false);
  });
});
