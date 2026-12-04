export interface AnomalyCandidate {
  rowNumber: number; // 1-based
  value: number;
  score: number;
  method: 'iqr' | 'robust_zscore';
  reason: string;
}

export interface NumericAnomalyResult {
  columnName: string;
  method: 'iqr' | 'robust_zscore';
  sampleSize: number;
  status: 'ASSESSED' | 'SKIPPED_MIN_SAMPLE' | 'SKIPPED_ZERO_VARIANCE';
  candidates: AnomalyCandidate[];
  note: string;
}

function medianOfSorted(sorted: number[]): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function quantileOfSorted(sorted: number[], q: number): number {
  if (sorted.length === 1) return sorted[0]!;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const low = sorted[base]!;
  const high = sorted[base + 1] ?? low;
  return low + rest * (high - low);
}

/**
 * Transparent numeric distribution anomaly detection (PRD §19).
 * Flags candidate outliers without claiming confirmed fraud.
 */
export function detectNumericAnomalies(input: {
  columnName: string;
  values: Array<{ rowNumber: number; value: number }>;
  method?: 'iqr' | 'robust_zscore';
  iqrMultiplier?: number;
  zThreshold?: number;
  minSampleSize?: number;
  maxCandidates?: number;
}): NumericAnomalyResult {
  const method = input.method ?? 'iqr';
  const minSample = input.minSampleSize ?? 10;
  const maxCandidates = input.maxCandidates ?? 50;
  const n = input.values.length;

  if (n < minSample) {
    return {
      columnName: input.columnName,
      method,
      sampleSize: n,
      status: 'SKIPPED_MIN_SAMPLE',
      candidates: [],
      note: `Sample size ${n} is below minimum ${minSample}.`,
    };
  }

  const sorted = input.values.map((v) => v.value).sort((a, b) => a - b);

  if (method === 'iqr') {
    const q1 = quantileOfSorted(sorted, 0.25);
    const q3 = quantileOfSorted(sorted, 0.75);
    const iqr = q3 - q1;
    if (iqr === 0) {
      return {
        columnName: input.columnName,
        method,
        sampleSize: n,
        status: 'SKIPPED_ZERO_VARIANCE',
        candidates: [],
        note: 'IQR is 0 (zero spread in middle 50%); anomaly detection skipped.',
      };
    }
    const mult = input.iqrMultiplier ?? 1.5;
    const lowFence = q1 - mult * iqr;
    const highFence = q3 + mult * iqr;
    const candidates: AnomalyCandidate[] = [];
    for (const item of input.values) {
      if (item.value < lowFence || item.value > highFence) {
        if (candidates.length < maxCandidates) {
          candidates.push({
            rowNumber: item.rowNumber,
            value: item.value,
            score: Number(
              (
                Math.max(lowFence - item.value, item.value - highFence) / iqr
              ).toFixed(3)
            ),
            method: 'iqr',
            reason: `${item.value} outside [${lowFence.toFixed(2)}, ${highFence.toFixed(2)}]`,
          });
        }
      }
    }
    return {
      columnName: input.columnName,
      method,
      sampleSize: n,
      status: 'ASSESSED',
      candidates,
      note: `IQR fence (${mult}x): [${lowFence.toFixed(2)}, ${highFence.toFixed(2)}]. Candidates require human review.`,
    };
  }

  // Robust z-score using MAD
  const med = medianOfSorted(sorted);
  const absDevs = sorted.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
  const mad = medianOfSorted(absDevs);
  if (mad === 0) {
    return {
      columnName: input.columnName,
      method,
      sampleSize: n,
      status: 'SKIPPED_ZERO_VARIANCE',
      candidates: [],
      note: 'MAD is 0 (zero robust variance); anomaly detection skipped.',
    };
  }

  const zThresh = input.zThreshold ?? 3.5;
  const candidates: AnomalyCandidate[] = [];
  for (const item of input.values) {
    const modZ = (0.6745 * Math.abs(item.value - med)) / mad;
    if (modZ > zThresh && candidates.length < maxCandidates) {
      candidates.push({
        rowNumber: item.rowNumber,
        value: item.value,
        score: Number(modZ.toFixed(3)),
        method: 'robust_zscore',
        reason: `Modified z-score ${modZ.toFixed(2)} > ${zThresh}`,
      });
    }
  }

  return {
    columnName: input.columnName,
    method,
    sampleSize: n,
    status: 'ASSESSED',
    candidates,
    note: `Robust MAD z-score threshold ${zThresh}. Candidates require human review.`,
  };
}

export interface FreshnessResult {
  status: 'PASS' | 'FAIL' | 'NOT_ASSESSED';
  maxTimestampUtc: string | null;
  referenceTimeUtc: string;
  ageSeconds: number | null;
  slaSeconds: number | null;
  reason: string;
}

/**
 * Evaluates dataset freshness against an explicit reference clock and SLA (PRD §14 & §19).
 */
export function evaluateFreshnessSla(input: {
  timestamps: string[];
  referenceTimeUtc: string;
  slaSeconds?: number;
}): FreshnessResult {
  if (input.slaSeconds === undefined || input.slaSeconds < 0) {
    return {
      status: 'NOT_ASSESSED',
      maxTimestampUtc: null,
      referenceTimeUtc: input.referenceTimeUtc,
      ageSeconds: null,
      slaSeconds: null,
      reason: 'No freshness SLA configured.',
    };
  }

  const refMs = Date.parse(input.referenceTimeUtc);
  if (Number.isNaN(refMs)) {
    return {
      status: 'NOT_ASSESSED',
      maxTimestampUtc: null,
      referenceTimeUtc: input.referenceTimeUtc,
      ageSeconds: null,
      slaSeconds: input.slaSeconds,
      reason: 'Invalid referenceTimeUtc.',
    };
  }

  let maxMs: number | null = null;
  for (const ts of input.timestamps) {
    const parsed = Date.parse(ts);
    if (!Number.isNaN(parsed)) {
      if (maxMs === null || parsed > maxMs) maxMs = parsed;
    }
  }

  if (maxMs === null) {
    return {
      status: 'FAIL',
      maxTimestampUtc: null,
      referenceTimeUtc: input.referenceTimeUtc,
      ageSeconds: null,
      slaSeconds: input.slaSeconds,
      reason: 'No valid timestamps found to satisfy freshness SLA.',
    };
  }

  const ageSeconds = Math.max(0, Math.round((refMs - maxMs) / 1000));
  const pass = ageSeconds <= input.slaSeconds;
  return {
    status: pass ? 'PASS' : 'FAIL',
    maxTimestampUtc: new Date(maxMs).toISOString(),
    referenceTimeUtc: input.referenceTimeUtc,
    ageSeconds,
    slaSeconds: input.slaSeconds,
    reason: pass
      ? `Data age ${ageSeconds}s is within SLA ${input.slaSeconds}s.`
      : `Data age ${ageSeconds}s exceeds SLA ${input.slaSeconds}s.`,
  };
}
