import { describe, expect, it } from 'vitest';
import type { Column } from '@datatrust/contracts';
import { profileDataset } from '../index.js';

describe('Performance Benchmark — Profiling Engine', () => {
  it('profiles 100k rows within the 10-second target budget', () => {
    const schema: Column[] = [
      { id: 'c0', originalName: 'id', name: 'id', logicalType: 'string', inferredType: 'string', nullable: false, confidence: 1, warnings: [] },
      { id: 'c1', originalName: 'val', name: 'val', logicalType: 'integer', inferredType: 'integer', nullable: false, confidence: 1, warnings: [] },
      { id: 'c2', originalName: 'cat', name: 'cat', logicalType: 'string', inferredType: 'string', nullable: false, confidence: 1, warnings: [] },
    ];

    const rows: string[][] = new Array(100_000);
    for (let i = 0; i < 100_000; i++) {
      rows[i] = [`ID-${i}`, String(i % 1000), i % 2 === 0 ? 'A' : 'B'];
    }

    const t0 = performance.now();
    const profile = profileDataset({
      datasetId: 'bench-100k',
      schema,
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
});
