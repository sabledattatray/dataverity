import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import { RETAIL_ORDERS_CSV, SALES_STARTER_RULE_PACK } from '@dataverity/fixtures';
import { profileDataset } from '../profiler.js';
import { discoverRuleRecommendations } from '../recommendations/discover.js';
import { isRe2SafePattern } from '../recommendations/patterns.js';

describe('Intelligent Rule Recommendation Engine', () => {
  it('handles empty and single-row datasets gracefully', async () => {
    const emptyParsed = await parseCsvText('order_id,amount\n');
    const emptyProfile = profileDataset({
      datasetId: 'empty',
      schema: emptyParsed.schema,
      rows: emptyParsed.rows,
      acceptedCount: 0,
      rejectedCount: 0,
    });
    const emptyRecs = discoverRuleRecommendations({
      datasetId: 'empty',
      datasetFingerprint: emptyParsed.fingerprint,
      schema: emptyParsed.schema,
      profile: emptyProfile,
      rows: emptyParsed.rows,
    });
    expect(emptyRecs.recommendations).toEqual([]);
    expect(emptyRecs.limitations.some((l) => l.includes('0 rows'))).toBe(true);

    const singleParsed = await parseCsvText('order_id,amount\nORD-1,50.00');
    const singleProfile = profileDataset({
      datasetId: 'single',
      schema: singleParsed.schema,
      rows: singleParsed.rows,
      acceptedCount: 1,
      rejectedCount: 0,
    });
    const singleRecs = discoverRuleRecommendations({
      datasetId: 'single',
      datasetFingerprint: singleParsed.fingerprint,
      schema: singleParsed.schema,
      profile: singleProfile,
      rows: singleParsed.rows,
    });
    expect(singleRecs.limitations.some((l) => l.includes('1 row'))).toBe(true);
  });

  it('discovers completeness, candidate keys, types, patterns, ranges, accepted values, and deduplicates existing rules on RETAIL_ORDERS_CSV', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    const profile = profileDataset({
      datasetId: 'retail-demo',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });

    const result1 = discoverRuleRecommendations({
      datasetId: 'retail-demo',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      profile,
      rows: parsed.rows,
      existingRules: SALES_STARTER_RULE_PACK.rules,
    });
    const result2 = discoverRuleRecommendations({
      datasetId: 'retail-demo',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      profile,
      rows: parsed.rows,
      existingRules: SALES_STARTER_RULE_PACK.rules,
    });

    // Deterministic ordering & IDs
    expect(result1.recommendations.map((r) => r.id)).toEqual(result2.recommendations.map((r) => r.id));

    // Leading-zero customer_code preserved as string
    const customerCodeType = result1.recommendations.find(
      (r) => r.targetColumns.includes('customer_code') && r.operator === 'type_check'
    );
    expect(customerCodeType?.params.targetType).toBe('string');

    // Never auto-activates critical rules
    expect(result1.recommendations.every((r) => r.suggestedSeverity !== 'critical')).toBe(true);

    // Existing rules with matching policy are already_configured; differing policy (e.g. critical vs error) is surfaced as different_parameters
    expect(
      result1.recommendations.some(
        (r) => r.status === 'already_configured' || r.matchingState === 'different_parameters'
      )
    ).toBe(true);

    // Status & currency low-cardinality accepted values
    const currencyAccepted = result1.recommendations.find(
      (r) => r.targetColumns.includes('currency') && r.operator === 'accepted_values'
    );
    expect(currencyAccepted?.params.values).toEqual(['EUR', 'JPY', 'USD']);
    expect(currencyAccepted?.requiresBusinessConfirmation).toBe(true);
  });

  it('handles age=150 outliers without blindly setting 150 as upper bound, plus negative monetary values & emails/phones', async () => {
    const csv = [
      'customer_id,email,phone,age,amount,constant_col',
      'C-001,alice@example.com,+1 555-010-9988,35,120.50,ACTIVE',
      'C-002,bob@example.com,020-7946-0958,42,-15.00,ACTIVE',
      'C-003,invalid-email,1234567890,150,250.00,ACTIVE',
      'C-004,dana@example.org,+91 98201 12345,29,85.00,ACTIVE',
    ].join('\n');

    const parsed = await parseCsvText(csv);
    const profile = profileDataset({
      datasetId: 'outliers-test',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });

    const result = discoverRuleRecommendations({
      datasetId: 'outliers-test',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      profile,
      rows: parsed.rows,
    });

    const ageRange = result.recommendations.find(
      (r) => r.targetColumns.includes('age') && r.operator === 'numeric_range'
    );
    expect(ageRange).toBeDefined();
    expect(ageRange?.params.max).toBe(120);
    expect(ageRange?.requiresBusinessConfirmation).toBe(true);
    expect(ageRange?.evidence.some((e) => e.includes('150'))).toBe(true);

    const amountRange = result.recommendations.find(
      (r) => r.targetColumns.includes('amount') && r.operator === 'numeric_range'
    );
    expect(amountRange?.preview?.failingCount).toBe(1); // -15.00

    const emailRegex = result.recommendations.find(
      (r) => r.targetColumns.includes('email') && r.operator === 'regex'
    );
    expect(emailRegex).toBeDefined();
    expect(emailRegex?.knownLimitations.some((l) => l.toLowerCase().includes('deliverability'))).toBe(true);

    const phoneRegex = result.recommendations.find(
      (r) => r.targetColumns.includes('phone') && r.operator === 'regex'
    );
    expect(phoneRegex).toBeDefined();

    // Constant column should not generate accepted_values (needs >=2 distinct values)
    expect(
      result.recommendations.find(
        (r) => r.targetColumns.includes('constant_col') && r.operator === 'accepted_values'
      )
    ).toBeUndefined();
  });

  it('discovers date ordering, financial cross-column expressions, and non-tautological functional dependencies', async () => {
    const csv = [
      'branch_id,branch_name,disbursement_date,due_date,loan_amount,paid_amount,outstanding',
      'B01,Mumbai Main,2026-01-01,2026-06-01,1000.00,250.00,750.00',
      'B01,Mumbai Main,2026-01-10,2026-07-10,2000.00,500.00,1500.00',
      'B02,Pune West,2026-02-01,2026-08-01,1500.00,0.00,1500.00',
      'B02,Pune West,2026-02-15,2026-01-01,1200.00,200.00,900.00',
    ].join('\n');

    const parsed = await parseCsvText(csv);
    const profile = profileDataset({
      datasetId: 'finance-test',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });

    const result = discoverRuleRecommendations({
      datasetId: 'finance-test',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      profile,
      rows: parsed.rows,
    });

    const dateCheck = result.recommendations.find(
      (r) => r.operator === 'cross_column_comparison' && r.targetColumns.includes('due_date')
    );
    expect(dateCheck?.preview?.failingCount).toBe(1);

    const exprCheck = result.recommendations.find(
      (r) => r.operator === 'cross_column_expression' && r.targetColumns.includes('outstanding')
    );
    expect(exprCheck?.params.expression).toBe('ABS(outstanding - (loan_amount - paid_amount)) <= 0.01');
    expect(exprCheck?.preview?.failingCount).toBe(1); // 1200 - 200 != 900

    const fdCheck = result.recommendations.find(
      (r) =>
        r.operator === 'functional_dependency' &&
        r.params.determinantColumns?.[0] === 'branch_id' &&
        r.params.dependentColumn === 'branch_name'
    );
    expect(fdCheck).toBeDefined();
    expect(fdCheck?.preview?.failingCount).toBe(0);
    // Never tautological (determinant != dependent)
    expect(
      result.recommendations.some(
        (r) =>
          r.operator === 'functional_dependency' &&
          r.params.determinantColumns?.includes(r.params.dependentColumn ?? '')
      )
    ).toBe(false);
  });

  it('supports cancellation via AbortSignal and rejects unsafe regexes', () => {
    expect(isRe2SafePattern('')).toBe(false);
    expect(isRe2SafePattern('[unclosed')).toBe(false);
    expect(isRe2SafePattern('^[A-Z]{3}$')).toBe(true);

    const controller = new AbortController();
    controller.abort();
    const abortSchema = [
      {
        id: 'col-0',
        originalName: 'id',
        name: 'id',
        logicalType: 'string' as const,
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
    ];
    const abortProfile = profileDataset({
      datasetId: 'abort-test',
      schema: abortSchema,
      rows: [['1']],
      acceptedCount: 1,
      rejectedCount: 0,
    });
    expect(() =>
      discoverRuleRecommendations({
        datasetId: 'abort-test',
        datasetFingerprint: 'sha256:test',
        schema: abortSchema,
        profile: abortProfile,
        rows: [['1']],
        signal: controller.signal,
      })
    ).toThrow(/cancelled/i);
  });

  it('benchmarks recommendation discovery across 1k, 10k, 100k, and 250k rows with bounded sampling disclosure', () => {
    const schema = [
      {
        id: 'col-0',
        originalName: 'order_id',
        name: 'order_id',
        logicalType: 'string' as const,
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'col-1',
        originalName: 'status',
        name: 'status',
        logicalType: 'string' as const,
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'col-2',
        originalName: 'quantity',
        name: 'quantity',
        logicalType: 'integer' as const,
        inferredType: 'integer' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
    ];
    const makeRows = (n: number): string[][] =>
      Array.from({ length: n }, (_, i) => [
        `ORD-${String(i + 1).padStart(6, '0')}`,
        i % 3 === 0 ? 'completed' : i % 3 === 1 ? 'pending' : 'cancelled',
        String((i % 10) + 1),
      ]);

    for (const count of [1_000, 10_000, 100_000, 250_000]) {
      const rows = makeRows(count);
      const profile = profileDataset({
        datasetId: `bench-${count}`,
        schema,
        rows,
        acceptedCount: count,
        rejectedCount: 0,
      });
      const recRes = discoverRuleRecommendations({
        datasetId: `bench-${count}`,
        datasetFingerprint: `sha256:bench-${count}`,
        schema,
        profile,
        rows,
      });
      expect(recRes.recommendations.length).toBeGreaterThan(0);
      if (count <= 100_000) {
        expect(recRes.analysisScope.exactness).toBe('EXACT');
      } else {
        expect(recRes.analysisScope.exactness).toBe('SAMPLED');
        expect(recRes.analysisScope.sampleSize).toBe(100_000);
      }
    }
  }, 30_000);
});
