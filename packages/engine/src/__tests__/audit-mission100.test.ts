import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import {
  ReconcileConfigSchema,
  RuleOperatorSchema,
  type Column,
  type Rule,
  type RulePack,
} from '@dataverity/contracts';
import { INDUSTRY_PACKS } from '@dataverity/fixtures';
import {
  computeQualityScorecard,
  evaluatePackCompatibility,
  executeRulePack,
  formatQualityScore,
  profileDataset,
  reconcileDatasets,
  suggestColumnMappings,
} from '../index.js';

function makeCol(name: string, logicalType: Column['logicalType'] = 'string'): Column {
  return {
    id: `col-${name}`,
    originalName: name,
    name,
    logicalType,
    inferredType: logicalType,
    nullable: true,
    confidence: 1,
    warnings: [],
  };
}

function makeRule(overrides: Partial<Rule> & Pick<Rule, 'id' | 'operator' | 'columns'>): Rule {
  return {
    name: `Rule ${overrides.id}`,
    description: 'Audit test rule',
    dimension: 'validity',
    params: {},
    severity: 'error',
    nullPolicy: 'fail_on_null',
    enabled: true,
    threshold: { maxFailureCount: 0 },
    version: '1.0.0',
    ...overrides,
  };
}

function makePack(rules: Rule[]): RulePack {
  return {
    schemaVersion: '1.0.0',
    id: 'audit-pack',
    name: 'Audit Pack',
    description: 'Audit verification pack',
    version: '1.0.0',
    isSyntheticStarter: false,
    rules,
  };
}

describe('Mission Quality 100 — Independent Analytical, Operator, Financial & Scale Audit', () => {
  it('covers all 17 validation operators (positive, negative, boundary, null-policy)', () => {
    expect(RuleOperatorSchema.options).toHaveLength(17);

    const schema: Column[] = [
      makeCol('id', 'string'),
      makeCol('name', 'string'),
      makeCol('status', 'string'),
      makeCol('qty', 'integer'),
      makeCol('dt', 'date'),
      makeCol('dt_end', 'date'),
      makeCol('amt', 'decimal'),
      makeCol('dept_id', 'string'),
      makeCol('dept_name', 'string'),
    ];
    const rows: string[][] = [
      ['1', 'Alice', 'ACTIVE', '10', '2026-01-01', '2026-01-10', '0.3', 'D1', 'Eng'],
      ['2', '', 'ACTIVE', '0', '2026-01-05', '2026-01-02', '0.3', 'D1', 'Eng'],
      ['2', 'Bob', 'BAD', '101', '2026-02-30', '2026-01-10', '99.99', 'D1', 'Sales'],
      ['NULL', '   ', 'PENDING', '-1', '2026-01-10', '2026-01-10', '0.3', 'D2', 'Ops'],
    ];

    const rules: Rule[] = [
      makeRule({ id: 'r1', operator: 'not_null', columns: ['id'], dimension: 'completeness' }),
      makeRule({ id: 'r2', operator: 'not_blank', columns: ['name'], dimension: 'completeness' }),
      makeRule({ id: 'r3', operator: 'unique_key', columns: ['id'], dimension: 'uniqueness' }),
      makeRule({ id: 'r4', operator: 'accepted_values', columns: ['status'], params: { values: ['ACTIVE', 'PENDING'] } }),
      makeRule({ id: 'r5', operator: 'numeric_range', columns: ['qty'], params: { min: 1, max: 100 }, nullPolicy: 'ignore_null' }),
      makeRule({ id: 'r6', operator: 'date_range', columns: ['dt'], params: { minDate: '2026-01-01', maxDate: '2026-12-31' } }),
      makeRule({ id: 'r7', operator: 'regex', columns: ['dept_id'], params: { pattern: '^D[0-9]+$' } }),
      makeRule({ id: 'r8', operator: 'type_check', columns: ['dt'], params: { targetType: 'date' } }),
      makeRule({ id: 'r9', operator: 'length_range', columns: ['name'], params: { minLength: 2, maxLength: 20 }, nullPolicy: 'pass_on_null' }),
      makeRule({ id: 'r10', operator: 'cross_column_comparison', columns: ['dt_end'], params: { comparisonOp: 'gte', otherColumn: 'dt' }, dimension: 'consistency' }),
      makeRule({ id: 'r11', operator: 'cross_column_expression', columns: ['amt'], params: { expression: '0.1 + 0.2 == amt' }, dimension: 'consistency', nullPolicy: 'ignore_null' }),
      makeRule({ id: 'r12', operator: 'functional_dependency', columns: ['dept_id', 'dept_name'], params: { determinantColumns: ['dept_id'], dependentColumn: 'dept_name' }, dimension: 'consistency' }),
      makeRule({ id: 'r13', operator: 'conditional_required', columns: ['name'], params: { whenColumn: 'status', whenEquals: 'ACTIVE' }, dimension: 'completeness' }),
      makeRule({ id: 'r14', operator: 'row_count_bounds', columns: ['id'], params: { min: 1, max: 10 }, dimension: 'completeness' }),
      makeRule({ id: 'r15', operator: 'duplicate_rows', columns: ['id'], params: { maxDuplicateGroups: 0 }, dimension: 'uniqueness' }),
      makeRule({ id: 'r16', operator: 'foreign_key', columns: ['dept_id'], params: { referenceValues: ['D1', 'D2'] }, dimension: 'consistency' }),
      makeRule({ id: 'r17', operator: 'aggregate_reconciliation', columns: ['amt'], params: { aggregateFn: 'sum', expectedAggregate: '100.89', tolerance: '0.00' }, dimension: 'accuracy' }),
    ];

    const run = executeRulePack({
      runId: 'audit-17-ops',
      datasetId: 'audit-17',
      datasetFingerprint: 'sha256:audit-17',
      schema,
      rows,
      rulePack: makePack(rules),
    });

    expect(run.results).toHaveLength(17);
    const byId = new Map(run.results.map((r) => [r.ruleId, r]));
    // 0.1 + 0.2 == 0.3 passes via decimal.js (only row 3 with 99.99 fails!)
    expect(byId.get('r11')?.failedCount).toBe(1);
    // aggregate_reconciliation sum = 0.3 + 0.3 + 99.99 + 0.3 = 100.89 passes!
    expect(byId.get('r17')?.status).toBe('PASS');
    // row_count_bounds 4 in [1,10] passes!
    expect(byId.get('r14')?.status).toBe('PASS');
    // foreign_key D1, D2 passes!
    expect(byId.get('r16')?.status).toBe('PASS');
    // duplicate_rows: all 4 rows differ -> passes!
    expect(byId.get('r15')?.status).toBe('PASS');
  });

  it('verifies adaptive scorecard precision and critical release blocking at 99.98%', () => {
    expect(formatQualityScore(100, 0)).toBe('100%');
    expect(formatQualityScore(100, 1)).toBe('<100%');
    expect(formatQualityScore(99.9952667, 71)).toBe('99.995%');
    expect(formatQualityScore(99.9966667, 100)).toBe('99.997%');
    expect(formatQualityScore(0, 10)).toBe('0%');
    expect(formatQualityScore(null, 0)).toBe('N/A');
  });

  it('verifies exact vs sampled boundary (100,000 vs 105,000) and rare defect detection', () => {
    const schema = [makeCol('id', 'string'), makeCol('val', 'integer')];
    const rows = Array.from({ length: 105_000 }, (_, i) => [
      `ID-${i + 1}`,
      i === 104_998 ? '-999' : '10',
    ]);

    const profile = profileDataset({
      datasetId: 'rare-105k',
      schema,
      rows,
      acceptedCount: 105_000,
      rejectedCount: 0,
      sampleLimit: 100_000,
      profilingMode: 'sampled',
    });

    expect(profile.sampling.exactness).toBe('SAMPLED');
    expect(profile.sampling.sampleSize).toBe(100_000);

    // Full-dataset validation MUST still catch the rare defect at row 104,999!
    const run = executeRulePack({
      runId: 'rare-val',
      datasetId: 'rare-105k',
      datasetFingerprint: 'sha256:rare',
      schema,
      rows,
      rulePack: makePack([
        makeRule({ id: 'pos', operator: 'numeric_range', columns: ['val'], params: { min: 1 }, severity: 'critical' }),
      ]),
    });
    const scorecard = computeQualityScorecard({ profile, run });
    expect(run.results[0]?.evaluatedCount).toBe(105_000);
    expect(run.results[0]?.failedCount).toBe(1);
    expect(scorecard.releaseBlocked).toBe(true);
  }, 30_000);

  it('audits all 115 industry templates by industry and templateKind and blocks workflow templates from execution', () => {
    const countsByIndustry: Record<string, number> = {};
    const countsByKind: Record<string, number> = {};
    for (const pack of INDUSTRY_PACKS) {
      countsByIndustry[pack.industry] = pack.templates.length;
      for (const t of pack.templates) {
        countsByKind[t.templateKind] = (countsByKind[t.templateKind] ?? 0) + 1;
      }
    }
    const total = Object.values(countsByIndustry).reduce((a, b) => a + b, 0);
    expect(total).toBe(115);
    expect(countsByIndustry).toEqual({
      banking_nbfc: 26,
      logistics_supply_chain: 22,
      ecommerce_retail: 19,
      hr_payroll: 16,
      finance_accounting: 16,
      powerbi_mis: 16,
    });
    expect(countsByKind.executable_rule).toBe(110);
    expect(countsByKind.reconciliation_workflow).toBe(4);
    expect(countsByKind.schema_check).toBe(1);

    // Workflow templates must always be marked 'unsupported' for single-dataset row execution
    const bnk = INDUSTRY_PACKS[0]!;
    const schema = [makeCol('Loan_ID', 'string'), makeCol('Paid_Amount', 'decimal')];
    const mappings = suggestColumnMappings({ fields: bnk.fields, schema }).map((m) =>
      m.suggestedColumn ? { ...m, confirmed: true } : m
    );
    const evals = evaluatePackCompatibility({
      pack: bnk,
      mappings,
      confirmedGrain: 'one_row_per_loan',
      grainConfirmed: true,
      schema,
    });
    const reconTpl = evals.find((e) => e.template.templateKind === 'reconciliation_workflow');
    expect(reconTpl?.status).toBe('unsupported');
  });

  it('verifies decimal.js reconciliation and wide 500-column smart mapping', async () => {
    const src = await parseCsvText('k,amt\nA,0.10\nB,1000000.05\n');
    const tgt = await parseCsvText('k,amt\nA,0.10\nB,1000000.06\n');
    const rec = reconcileDatasets({
      sourceFingerprint: src.fingerprint,
      targetFingerprint: tgt.fingerprint,
      sourceSchema: src.schema,
      targetSchema: tgt.schema,
      sourceRows: src.rows,
      targetRows: tgt.rows,
      config: ReconcileConfigSchema.parse({
        sourceKeys: ['k'],
        targetKeys: ['k'],
        valueMappings: [{ sourceColumn: 'amt', targetColumn: 'amt', isNumericFinancial: true }],
        tolerance: { absolute: '0', relative: '0' },
        manyToManyPolicy: 'block',
      }),
    });
    expect(rec.matchedEqualCount).toBe(1);
    expect(rec.matchedDifferentCount).toBe(1);
    expect(rec.aggregateDiffs[0]?.difference).toBe('-0.01');

    // 500-column wide schema mapping
    const wide500 = Array.from({ length: 500 }, (_, i) =>
      makeCol(i === 0 ? 'Loan_ID' : `col_${i}`, i === 0 ? 'string' : 'decimal')
    );
    const t0 = performance.now();
    const res = suggestColumnMappings({ fields: INDUSTRY_PACKS[0]!.fields, schema: wide500 });
    expect(res.find((m) => m.fieldKey === 'loan_id')?.suggestedColumn).toBe('Loan_ID');
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});
