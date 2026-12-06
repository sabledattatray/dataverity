import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import { RETAIL_ORDERS_CSV, SALES_STARTER_RULE_PACK } from '@dataverity/fixtures';
import type { Profile, RunSnapshot } from '@dataverity/contracts';
import {
  computeNonBlankCompleteness,
  computeQualityScorecard,
  executeRulePack,
  formatQualityScore,
  formatThroughput,
  getDimensionFailedCount,
  getTotalFailedEvaluations,
  profileDataset,
} from '../index.js';

describe('Quality Scoring Engine', () => {
  it('returns N/A (null) for zero-denominator dimensions and never 100%', async () => {
    const parsed = await parseCsvText('a\n'); // 0 data rows
    const profile = profileDataset({
      datasetId: 'empty',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: 0,
      rejectedCount: 0,
    });

    const scorecard = computeQualityScorecard({ profile });
    expect(scorecard.compositeScore).toBeNull();
    expect(scorecard.assessedDimensions).toBe(0);
    expect(scorecard.coverageRatio).toBe(0);
    for (const d of scorecard.dimensions) {
      expect(d.score).toBeNull();
      expect(d.assessed).toBe(false);
    }
  });

  it('computes bounded dimension scores, coverage, and critical releaseBlocked flag', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    const profile = profileDataset({
      datasetId: 'demo',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });
    const run = executeRulePack({
      runId: 'run-1',
      datasetId: 'demo',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: SALES_STARTER_RULE_PACK,
    });

    const scorecard = computeQualityScorecard({ profile, run });
    expect(scorecard.releaseBlocked).toBe(true); // unique order_id is critical and failed
    expect(scorecard.failedSeverityCounts.critical).toBe(1);
    expect(scorecard.assessedDimensions).toBe(3); // completeness, validity, uniqueness
    expect(scorecard.missingDimensions).toEqual(['consistency', 'freshness', 'accuracy']);
    expect(scorecard.compositeScore).not.toBeNull();
    expect(scorecard.compositeScore!).toBeGreaterThanOrEqual(0);
    expect(scorecard.compositeScore!).toBeLessThanOrEqual(100);
  });

  it('reserves 100% exclusively for zero failures and formats near-100% scores adaptively', () => {
    expect(formatQualityScore(100, 0)).toBe('100%');
    expect(formatQualityScore(99.9952667, 71)).toBe('99.995%');
    expect(formatQualityScore(99.999999, 1)).toBe('99.999999%');
    expect(formatQualityScore(99.9999999, 1)).not.toBe('100%');
    expect(formatQualityScore(100, 1)).toBe('<100%');
    expect(formatQualityScore(0, 100)).toBe('0%');
    expect(formatQualityScore(null, 0)).toBe('N/A');
  });

  it('preserves raw numeric precision for 250k scenario (99.9952667% validity, 99.98% composite, 3 critical failures)', () => {
    const profile: Profile = {
      datasetId: 'loans-250k',
      engineVersion: '0.1.0',
      createdAt: '2026-12-06T12:00:00.000Z',
      rowCount: 250_000,
      acceptedCount: 250_000,
      rejectedCount: 0,
      columnCount: 12,
      totalNullCells: 0,
      totalBlankCells: 0,
      totalInvalidCells: 0,
      duplicateRowGroups: 0,
      excessDuplicateRows: 0,
      warnings: [],
      durationMs: 120,
      sampling: {
        exactness: 'EXACT',
        sampleSize: 250_000,
        totalRows: 250_000,
        method: 'full_scan',
        estimator: 'exact',
        limitations: 'None',
      },
      columns: [],
    };

    const run: RunSnapshot = {
      id: 'run-250k',
      datasetId: 'loans-250k',
      datasetFingerprint: 'sha256:' + 'a'.repeat(64),
      rulePackVersion: '1.0.0',
      engineVersion: '0.1.0',
      startedAt: '2026-12-06T12:00:00.000Z',
      endedAt: '2026-12-06T12:00:01.000Z',
      durationMs: 1000,
      warnings: [],
      status: 'FAIL',
      sampling: {
        exactness: 'EXACT',
        sampleSize: 250_000,
        totalRows: 250_000,
        method: 'full_scan',
        estimator: 'exact',
        limitations: 'None',
      },
      results: [
        {
          ruleId: 'r-validity',
          ruleName: 'Validity Rules',
          ruleVersion: '1.0.0',
          operator: 'numeric_range',
          dimension: 'validity',
          severity: 'critical',
          status: 'FAIL',
          evaluatedCount: 1_500_000,
          passedCount: 1_499_929,
          failedCount: 71,
          skippedCount: 0,
          failureRate: 71 / 1_500_000,
          durationMs: 10,
          reason: '71 invalid rows',
          failureSamples: [],
        },
        {
          ruleId: 'r-uniqueness',
          ruleName: 'Uniqueness Rule',
          ruleVersion: '1.0.0',
          operator: 'unique_key',
          dimension: 'uniqueness',
          severity: 'critical',
          status: 'FAIL',
          evaluatedCount: 250_000,
          passedCount: 249_860,
          failedCount: 140,
          skippedCount: 0,
          failureRate: 140 / 250_000,
          durationMs: 10,
          reason: '140 duplicates',
          failureSamples: [],
        },
        {
          ruleId: 'r-consistency',
          ruleName: 'Consistency Rule',
          ruleVersion: '1.0.0',
          operator: 'cross_column_expression',
          dimension: 'consistency',
          severity: 'critical',
          status: 'FAIL',
          evaluatedCount: 250_000,
          passedCount: 249_985,
          failedCount: 15,
          skippedCount: 0,
          failureRate: 15 / 250_000,
          durationMs: 10,
          reason: '15 conflicts',
          failureSamples: [],
        },
      ],
    };

    const scorecard = computeQualityScorecard({ profile, run });
    const validity = scorecard.dimensions.find((d) => d.dimension === 'validity')!;
    expect(validity.numerator).toBe(1_499_929);
    expect(validity.denominator).toBe(1_500_000);
    expect(getDimensionFailedCount(validity)).toBe(71);
    expect(validity.score!).toBeCloseTo(99.99526666666667, 10);
    expect(formatQualityScore(validity.score, getDimensionFailedCount(validity))).toBe('99.995%');

    // Composite score remains 99.98% and 3 critical rule failures block release
    expect(formatQualityScore(scorecard.compositeScore, getTotalFailedEvaluations(scorecard))).toBe('99.98%');
    expect(scorecard.failedSeverityCounts.critical).toBe(3);
    expect(scorecard.releaseBlocked).toBe(true);
  });

  it('computes adaptive profiling completeness precision and never displays misleading 0% or 100%', () => {
    const totalCells = 3_000_000;
    const nullCells = 100;
    const rawCompleteness = ((totalCells - nullCells) / totalCells) * 100;
    expect(rawCompleteness).toBeCloseTo(99.99666666666667, 10);
    expect(formatQualityScore(rawCompleteness, nullCells)).toBe('99.997%');
    expect(formatQualityScore(100, 0)).toBe('100%');
    expect(formatQualityScore(null, 0)).toBe('N/A');
    expect(formatQualityScore(Number.NaN, 0)).toBe('N/A');
    expect(formatQualityScore(0.001, 99999)).toBe('0.001%');
    expect(formatQualityScore(0.0000001, 99999999)).toBe('>0%');
  });

  it('reports throughput accurately without 1 ms clamp and separates non-null vs non-blank completeness', () => {
    expect(formatThroughput(12, 0)).toBe('N/A');
    expect(formatThroughput(12, 0.2)).toContain('N/A (<1 ms');
    expect(formatThroughput(12, 0.4)).toContain('N/A (<1 ms');
    expect(formatThroughput(2_000, 5)).toContain('unstable <10 ms');
    expect(formatThroughput(250_000, 1758)).toBe('142,207 rows/s');

    const nonBlank = computeNonBlankCompleteness({
      rowCount: 12,
      columnCount: 8,
      totalNullCells: 3,
      totalBlankCells: 1,
    });
    expect(nonBlank).toBeCloseTo(95.83333333333334, 10);
    expect(formatQualityScore(nonBlank, 4)).toBe('95.83%');
  });
});
