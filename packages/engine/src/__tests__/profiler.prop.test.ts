import { describe, expect, it } from 'vitest';
import type { Column } from '@dataverity/contracts';
import { escapeCsvCell, profileDataset, serializeRowsToCsv } from '../index.js';

const baseCol: Column = {
  id: 'c0',
  originalName: 'val',
  name: 'val',
  logicalType: 'integer',
  inferredType: 'integer',
  nullable: true,
  confidence: 1,
  warnings: [],
};

describe('Profiling Engine — Properties & Edge Cases', () => {
  it('handles empty datasets, constant columns, and all-null columns without NaN', () => {
    const emptyProfile = profileDataset({
      datasetId: 'empty',
      schema: [baseCol],
      rows: [],
      acceptedCount: 0,
      rejectedCount: 0,
    });
    expect(emptyProfile.rowCount).toBe(0);
    expect(emptyProfile.columns[0]?.mean).toBeNull();
    expect(emptyProfile.columns[0]?.uniquenessRatio).toBeNull();

    const allNullProfile = profileDataset({
      datasetId: 'all-null',
      schema: [baseCol],
      rows: [[''], ['NULL'], ['NA']],
      acceptedCount: 3,
      rejectedCount: 0,
    });
    expect(allNullProfile.columns[0]?.nullCount).toBe(3);
    expect(allNullProfile.columns[0]?.mean).toBeNull();

    const constProfile = profileDataset({
      datasetId: 'const',
      schema: [baseCol],
      rows: [['7'], ['7'], ['7']],
      acceptedCount: 3,
      rejectedCount: 0,
    });
    expect(constProfile.columns[0]?.mean).toBe(7);
    expect(constProfile.columns[0]?.stddevSample).toBe(0);
    expect(constProfile.columns[0]?.histogram).toHaveLength(1);
  });

  it('conserves counts and is invariant under row permutation', () => {
    const rowsA = [['10'], ['20'], ['30'], [''], ['20']];
    const rowsB = [['20'], [''], ['30'], ['10'], ['20']];

    const profA = profileDataset({
      datasetId: 'perm-a',
      schema: [baseCol],
      rows: rowsA,
      acceptedCount: 5,
      rejectedCount: 0,
    });
    const profB = profileDataset({
      datasetId: 'perm-b',
      schema: [baseCol],
      rows: rowsB,
      acceptedCount: 5,
      rejectedCount: 0,
    });

    const colA = profA.columns[0]!;
    const colB = profB.columns[0]!;
    expect(colA.nullCount + colA.nonNullCount).toBe(profA.rowCount);
    expect(colA.mean).toBeCloseTo(colB.mean!, 12);
    expect(colA.stddevSample).toBeCloseTo(colB.stddevSample!, 12);
    expect(colA.distinctCount).toBe(colB.distinctCount);
    expect(profA.duplicateRowGroups).toBe(profB.duplicateRowGroups);
  });

  it('produces identical sampled profiles for the same seed', () => {
    const rows = Array.from({ length: 200 }, (_, i) => [String(i)]);
    const p1 = profileDataset({
      datasetId: 's1',
      schema: [baseCol],
      rows,
      acceptedCount: 200,
      rejectedCount: 0,
      sampleLimit: 50,
      seed: 12345,
    });
    const p2 = profileDataset({
      datasetId: 's2',
      schema: [baseCol],
      rows,
      acceptedCount: 200,
      rejectedCount: 0,
      sampleLimit: 50,
      seed: 12345,
    });

    expect(p1.sampling.exactness).toBe('SAMPLED');
    expect(p1.sampling.sampleSize).toBe(50);
    expect(p1.columns[0]?.mean).toBe(p2.columns[0]?.mean);
    expect(p1.columns[0]?.median).toBe(p2.columns[0]?.median);
  });

  it('neutralizes CSV formula injection triggers by default', () => {
    const triggers = ['=CMD()', '+1+1', '-2+3', '@SUM(A1)', '\tcmd', '\rcmd', '＝1+1'];
    for (const t of triggers) {
      const escaped = escapeCsvCell(t);
      expect(escaped.startsWith('"\'')).toBe(true);
    }
    const rawAllowed = escapeCsvCell('=1+1', { allowFormulas: true });
    expect(rawAllowed).toBe('"=1+1"');

    const csv = serializeRowsToCsv(['name', 'formula'], [['Alice', '=HYPERLINK("http://evil")']]);
    expect(csv).toContain('"\'=HYPERLINK(""http://evil"")"');
  });
});
