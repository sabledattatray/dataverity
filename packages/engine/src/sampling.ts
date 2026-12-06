import type { SamplingInfo } from '@dataverity/contracts';

/**
 * Deterministic 32-bit PRNG (Mulberry32) for reproducible reservoir sampling (PRD §13).
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function selectEvaluatedRows(
  rows: string[][],
  sampleLimit: number,
  seed: number
): { evaluatedRows: string[][]; sampling: SamplingInfo } {
  const totalRows = rows.length;
  if (totalRows <= sampleLimit) {
    return {
      evaluatedRows: rows,
      sampling: {
        exactness: 'EXACT',
        totalRows,
        sampleSize: totalRows,
        method: 'full_scan',
        estimator: 'exact_full_dataset',
        limitations: 'None; 100% of accepted rows evaluated.',
      },
    };
  }

  const rng = mulberry32(seed);
  const reservoir: string[][] = rows.slice(0, sampleLimit);
  for (let i = sampleLimit; i < totalRows; i++) {
    const j = Math.floor(rng() * (i + 1));
    if (j < sampleLimit) {
      reservoir[j] = rows[i]!;
    }
  }

  return {
    evaluatedRows: reservoir,
    sampling: {
      exactness: 'SAMPLED',
      totalRows,
      sampleSize: sampleLimit,
      seed,
      method: 'reservoir_seeded',
      estimator: `uniform_reservoir_v1(seed=${seed})`,
      limitations: `Computed on a deterministic sample of ${sampleLimit} of ${totalRows} rows. Rare values, exact distinct counts, and duplicate groups may be underestimated.`,
    },
  };
}
