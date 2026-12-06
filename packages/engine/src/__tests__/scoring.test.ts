import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import { RETAIL_ORDERS_CSV, SALES_STARTER_RULE_PACK } from '@dataverity/fixtures';
import { computeQualityScorecard, executeRulePack, profileDataset } from '../index.js';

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
});
