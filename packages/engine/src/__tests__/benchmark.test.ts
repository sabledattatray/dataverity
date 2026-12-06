import { describe, expect, it } from 'vitest';
import type { Column } from '@dataverity/contracts';
import { profileDataset } from '../index.js';

const SCHEMA: Column[] = [
  { id: 'c0', originalName: 'id', name: 'id', logicalType: 'string', inferredType: 'string', nullable: false, confidence: 1, warnings: [] },
  { id: 'c1', originalName: 'val', name: 'val', logicalType: 'integer', inferredType: 'integer', nullable: false, confidence: 1, warnings: [] },
  { id: 'c2', originalName: 'cat', name: 'cat', logicalType: 'string', inferredType: 'string', nullable: false, confidence: 1, warnings: [] },
];

function makeRows(count: number): string[][] {
  const rows: string[][] = new Array(count);
  for (let i = 0; i < count; i++) {
    rows[i] = [`ID-${i}`, String(i % 1000), i % 2 === 0 ? 'A' : 'B'];
  }
  return rows;
}

describe('Performance Benchmark — Profiling Engine', () => {
  it('profiles 10k rows', () => {
    const rows = makeRows(10_000);
    const t0 = performance.now();
    const profile = profileDataset({
      datasetId: 'bench-10k',
      schema: SCHEMA,
      rows,
      acceptedCount: 10_000,
      rejectedCount: 0,
    });
    const elapsed = performance.now() - t0;
    console.info(`[Benchmark 10k rows x 3 cols] duration=${elapsed.toFixed(1)}ms`);
    expect(profile.rowCount).toBe(10_000);
    expect(profile.sampling.exactness).toBe('EXACT');
  });

  it('profiles 100k rows within the 10-second target budget', () => {
    const rows = makeRows(100_000);
    const t0 = performance.now();
    const profile = profileDataset({
      datasetId: 'bench-100k',
      schema: SCHEMA,
      rows,
      acceptedCount: 100_000,
      rejectedCount: 0,
    });
    const elapsed = performance.now() - t0;
    console.info(`[Benchmark 100k rows x 3 cols] duration=${elapsed.toFixed(1)}ms`);
    expect(profile.rowCount).toBe(100_000);
    expect(profile.sampling.exactness).toBe('EXACT');
    expect(elapsed).toBeLessThan(10_000);
  });

  it('profiles 1M rows with deterministic sampling', { timeout: 20_000 }, () => {
    const rows = makeRows(1_000_000);
    const t0 = performance.now();
    const profile = profileDataset({
      datasetId: 'bench-1m',
      schema: SCHEMA,
      rows,
      acceptedCount: 1_000_000,
      rejectedCount: 0,
    });
    const elapsed = performance.now() - t0;
    console.info(`[Benchmark 1M rows x 3 cols] duration=${elapsed.toFixed(1)}ms (${profile.sampling.exactness})`);
    expect(profile.sampling.totalRows).toBe(1_000_000);
    expect(profile.sampling.exactness).toBe('SAMPLED');
    expect(profile.sampling.sampleSize).toBe(100_000);
  });
});
