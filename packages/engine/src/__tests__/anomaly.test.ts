import { describe, expect, it } from 'vitest';
import { detectNumericAnomalies, evaluateFreshnessSla } from '../index.js';

describe('Anomaly & Freshness Engine (P1)', () => {
  it('detects outliers via IQR and robust z-score, and skips zero-variance / small samples', () => {
    const small = detectNumericAnomalies({
      columnName: 'x',
      values: [{ rowNumber: 1, value: 10 }],
      minSampleSize: 10,
    });
    expect(small.status).toBe('SKIPPED_MIN_SAMPLE');

    const zeroVar = detectNumericAnomalies({
      columnName: 'x',
      values: Array.from({ length: 12 }, (_, i) => ({ rowNumber: i + 1, value: 5 })),
    });
    expect(zeroVar.status).toBe('SKIPPED_ZERO_VARIANCE');

    const data = [10, 11, 10, 12, 11, 10, 12, 11, 10, 11, 500].map((v, i) => ({
      rowNumber: i + 1,
      value: v,
    }));
    const iqrRes = detectNumericAnomalies({ columnName: 'amt', values: data, method: 'iqr' });
    expect(iqrRes.status).toBe('ASSESSED');
    expect(iqrRes.candidates.map((c) => c.value)).toEqual([500]);

    const madRes = detectNumericAnomalies({
      columnName: 'amt',
      values: data,
      method: 'robust_zscore',
    });
    expect(madRes.status).toBe('ASSESSED');
    expect(madRes.candidates.map((c) => c.value)).toEqual([500]);
  });

  it('evaluates freshness SLA against explicit reference clock', () => {
    expect(
      evaluateFreshnessSla({
        timestamps: ['2026-12-04T10:00:00Z'],
        referenceTimeUtc: '2026-12-04T12:00:00Z',
      }).status
    ).toBe('NOT_ASSESSED');

    expect(
      evaluateFreshnessSla({
        timestamps: ['2026-12-04T11:30:00Z'],
        referenceTimeUtc: '2026-12-04T12:00:00Z',
        slaSeconds: 3600,
      }).status
    ).toBe('PASS');

    expect(
      evaluateFreshnessSla({
        timestamps: ['2026-12-04T09:00:00Z'],
        referenceTimeUtc: '2026-12-04T12:00:00Z',
        slaSeconds: 3600,
      }).status
    ).toBe('FAIL');
  });
});
