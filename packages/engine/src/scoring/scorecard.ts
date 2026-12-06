import {
  SCORE_FORMULA_VERSION,
  type DimensionScore,
  type Profile,
  type QualityDimensionName,
  type QualityScorecard,
  type RunSnapshot,
  type SeverityCounts,
} from '@dataverity/contracts';

const ALL_DIMENSIONS: QualityDimensionName[] = [
  'completeness',
  'validity',
  'uniqueness',
  'consistency',
  'freshness',
  'accuracy',
];

export interface ComputeScorecardInput {
  profile: Profile;
  run?: RunSnapshot;
  weights?: Partial<Record<QualityDimensionName, number>>;
}

/**
 * Computes transparent Data Quality Dimensions & Composite Score (PRD §14).
 * Zero denominator always yields score = null (N/A), never 100%.
 */
export function computeQualityScorecard(input: ComputeScorecardInput): QualityScorecard {
  const weights: Record<QualityDimensionName, number> = {
    completeness: input.weights?.completeness ?? 1,
    validity: input.weights?.validity ?? 1,
    uniqueness: input.weights?.uniqueness ?? 1,
    consistency: input.weights?.consistency ?? 1,
    freshness: input.weights?.freshness ?? 1,
    accuracy: input.weights?.accuracy ?? 1,
  };

  const results = input.run?.results ?? [];
  const dimensions: DimensionScore[] = [];

  for (const dim of ALL_DIMENSIONS) {
    const dimResults = results.filter(
      (r) => r.dimension === dim && (r.status === 'PASS' || r.status === 'FAIL')
    );

    let numerator = 0;
    let denominator = 0;
    let exclusionNotes: string;
    let nullPolicySummary: string;

    if (dim === 'completeness' && dimResults.length === 0) {
      const totalCells = input.profile.rowCount * input.profile.columnCount;
      numerator = Math.max(0, totalCells - input.profile.totalNullCells);
      denominator = totalCells;
      exclusionNotes =
        totalCells > 0
          ? 'Derived from dataset profile (present cells / total cells).'
          : 'Zero cells in dataset; completeness is N/A.';
      nullPolicySummary = 'Configured dataset null tokens counted as missing.';
    } else {
      for (const r of dimResults) {
        numerator += r.passedCount;
        denominator += r.evaluatedCount;
      }
      const skipped = results.filter((r) => r.dimension === dim && r.status === 'SKIPPED').length;
      const errored = results.filter((r) => r.dimension === dim && r.status === 'ERROR').length;
      exclusionNotes =
        denominator === 0
          ? `No evaluated ${dim} assertions.`
          : `${dimResults.length} rule(s) evaluated${skipped ? `, ${skipped} skipped` : ''}${errored ? `, ${errored} errored` : ''}.`;
      nullPolicySummary =
        dimResults.length > 0 ? 'Per-rule nullPolicy applied.' : 'Not assessed.';
    }

    const assessed = denominator > 0;
    const score = assessed ? (numerator / denominator) * 100 : null;

    dimensions.push({
      dimension: dim,
      numerator,
      denominator,
      score,
      weight: weights[dim],
      assessed,
      exclusionNotes,
      nullPolicySummary,
    });
  }

  const assessedList = dimensions.filter((d) => d.assessed && d.score !== null && d.weight > 0);
  const weightSum = assessedList.reduce((acc, d) => acc + d.weight, 0);
  const compositeScore =
    assessedList.length > 0 && weightSum > 0
      ? assessedList.reduce((acc, d) => acc + d.score! * d.weight, 0) / weightSum
      : null;

  const missingDimensions = dimensions.filter((d) => !d.assessed).map((d) => d.dimension);

  const failedSeverityCounts: SeverityCounts = {
    info: 0,
    warning: 0,
    error: 0,
    critical: 0,
  };

  for (const r of results) {
    if (r.status === 'FAIL' || r.status === 'ERROR') {
      failedSeverityCounts[r.severity]++;
    }
  }

  const releaseBlocked = failedSeverityCounts.critical > 0;

  return {
    formulaVersion: SCORE_FORMULA_VERSION,
    dimensions,
    compositeScore,
    assessedDimensions: assessedList.length,
    totalDimensions: ALL_DIMENSIONS.length,
    coverageRatio: Number((assessedList.length / ALL_DIMENSIONS.length).toFixed(4)),
    missingDimensions,
    failedSeverityCounts,
    releaseBlocked,
    methodologyNote:
      'Default equal weights are a proposed heuristic, not a compliance standard. Composite score renormalizes only over assessed dimensions.',
  };
}

export function getDimensionFailedCount(dimension: Pick<DimensionScore, 'assessed' | 'numerator' | 'denominator'>): number {
  if (!dimension.assessed) return 0;
  return Math.max(0, dimension.denominator - dimension.numerator);
}

export function getTotalFailedEvaluations(scorecard: Pick<QualityScorecard, 'dimensions'>): number {
  return scorecard.dimensions.reduce((acc, d) => acc + getDimensionFailedCount(d), 0);
}

/**
 * Formats a quality score percentage for human-readable display.
 * Reserves `100%` exclusively for scores with zero failed evaluations,
 * using adaptive decimal precision whenever rounding would imply 100%.
 */
export function formatQualityScore(score: number | null, failedCount?: number): string {
  if (score === null || Number.isNaN(score)) return 'N/A';
  if (score <= 0) return '0%';

  const hasFailures = failedCount !== undefined && failedCount > 0;
  if (score >= 100) {
    return hasFailures ? '<100%' : '100%';
  }

  for (let decimals = 2; decimals <= 6; decimals++) {
    const candidate = score.toFixed(decimals);
    const num = Number(candidate);
    if (num < 100 && num > 0) {
      return `${num}%`;
    }
  }

  if (score < 1) {
    return '>0%';
  }
  const floored = Math.floor(score * 1_000_000) / 1_000_000;
  if (floored < 100 && floored > 0) {
    return `${floored}%`;
  }
  return '<100%';
}

/**
 * Formats execution throughput from row count and unrounded durationMs.
 * Returns `N/A` for zero or sub-millisecond durations where timer resolution is insufficient,
 * and marks <10 ms estimates as unstable.
 */
export function formatThroughput(rowCount: number, durationMs: number): string {
  if (!Number.isFinite(rowCount) || !Number.isFinite(durationMs) || rowCount <= 0 || durationMs <= 0) {
    return 'N/A';
  }
  if (durationMs < 1) {
    return 'N/A (<1 ms; timer resolution insufficient)';
  }
  const rowsPerSec = Math.round(rowCount / (durationMs / 1000));
  if (durationMs < 10) {
    return `~${rowsPerSec.toLocaleString('en-US')} rows/s (unstable <10 ms)`;
  }
  return `${rowsPerSec.toLocaleString('en-US')} rows/s`;
}

/**
 * Computes non-null & non-blank cell completeness percentage, preserving raw numeric precision.
 */
export function computeNonBlankCompleteness(
  profile: Pick<Profile, 'rowCount' | 'columnCount' | 'totalNullCells' | 'totalBlankCells'>,
): number | null {
  const totalCells = profile.rowCount * profile.columnCount;
  if (totalCells <= 0) return null;
  const missingAndBlank = profile.totalNullCells + (profile.totalBlankCells ?? 0);
  return (Math.max(0, totalCells - missingAndBlank) / totalCells) * 100;
}
