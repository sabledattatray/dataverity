import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import type { Rule, RulePack } from '@dataverity/contracts';
import { RETAIL_ORDERS_CSV, SALES_STARTER_RULE_PACK } from '@dataverity/fixtures';
import { executeRulePack } from '../index.js';

function makePack(rules: Rule[]): RulePack {
  return {
    schemaVersion: '1.0.0',
    id: 'test-pack',
    name: 'Test Pack',
    description: '',
    version: '1.0.0',
    isSyntheticStarter: false,
    rules,
  };
}

describe('Rule Engine — All P0 Operators & Security', () => {
  it('runs SALES_STARTER_RULE_PACK against retail_orders_synthetic.csv and detects real defects', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    const run = executeRulePack({
      runId: 'run-demo-1',
      datasetId: 'demo-retail-orders',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: SALES_STARTER_RULE_PACK,
    });

    expect(run.status).toBe('FAIL');
    const byId = Object.fromEntries(run.results.map((r) => [r.ruleId, r]));
    expect(byId['rule-order-id-unique']?.status).toBe('FAIL');
    expect(byId['rule-order-id-unique']?.failedCount).toBe(1);
    expect(byId['rule-customer-name-not-blank']?.status).toBe('FAIL');
    expect(byId['rule-customer-name-not-blank']?.failedCount).toBe(2); // empty + "   "
    expect(byId['rule-order-date-valid']?.status).toBe('FAIL');
    expect(byId['rule-order-date-valid']?.failedCount).toBe(2); // "2026-02-30" + "NA"
    expect(byId['rule-quantity-positive']?.status).toBe('FAIL');
    expect(byId['rule-quantity-positive']?.failedCount).toBe(2); // -2 + "NULL"
    expect(byId['rule-currency-iso']?.status).toBe('PASS');
  });

  it('evaluates ReDoS-prone regex in linear time via re2js without hanging', async () => {
    const parsed = await parseCsvText('code\n' + 'a'.repeat(30) + '!\n');
    const t0 = performance.now();
    const run = executeRulePack({
      runId: 'run-redos',
      datasetId: 'ds-redos',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: makePack([
        {
          id: 'r-regex',
          name: 'Safe RE2',
          description: '',
          columns: ['code'],
          operator: 'regex',
          params: { pattern: '^(a+)+$' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
      ]),
    });
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(100);
    expect(run.results[0]?.status).toBe('FAIL');
  });

  it('supports composite unique_key, cross_column, conditional_required, fk, length, date_range, aggregate_reconciliation, row_count_bounds, duplicate_rows', async () => {
    const csv = [
      'org,id,start_date,end_date,min_amt,max_amt,status,reason,code',
      'A,1,2026-01-01,2026-01-10,10.00,20.00,rejected,bad_data,X1',
      'A,2,2026-01-05,2026-01-06,15.50,15.50,approved,,X2',
    ].join('\n');
    const parsed = await parseCsvText(csv);

    const run = executeRulePack({
      runId: 'run-all-ops',
      datasetId: 'ds-ops',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: makePack([
        {
          id: 'r-comp-uk',
          name: 'Composite Key',
          description: '',
          columns: ['org', 'id'],
          operator: 'unique_key',
          params: {},
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-cross',
          name: 'min <= max',
          description: '',
          columns: ['min_amt'],
          operator: 'cross_column_comparison',
          params: { comparisonOp: 'lte', otherColumn: 'max_amt' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-cond',
          name: 'Reason required when rejected',
          description: '',
          columns: ['reason'],
          operator: 'conditional_required',
          params: { whenColumn: 'status', whenEquals: 'rejected' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-fk',
          name: 'FK check',
          description: '',
          columns: ['code'],
          operator: 'foreign_key',
          params: { referenceValues: ['X1', 'X2', 'X3'] },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-len',
          name: 'Code length',
          description: '',
          columns: ['code'],
          operator: 'length_range',
          params: { minLength: 2, maxLength: 2 },
          severity: 'info',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-date',
          name: 'Date range',
          description: '',
          columns: ['start_date'],
          operator: 'date_range',
          params: { minDate: '2026-01-01', maxDate: '2026-01-31' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-agg',
          name: 'Exact sum',
          description: '',
          columns: ['min_amt'],
          operator: 'aggregate_reconciliation',
          params: { aggregateFn: 'sum', expectedAggregate: '25.50', tolerance: '0' },
          severity: 'critical',
          nullPolicy: 'ignore_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-rows',
          name: 'Row bounds',
          description: '',
          columns: [],
          operator: 'row_count_bounds',
          params: { min: 2, max: 2 },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-dups',
          name: 'No dup rows',
          description: '',
          columns: [],
          operator: 'duplicate_rows',
          params: { maxDuplicateGroups: 0 },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r-skip',
          name: 'Disabled rule',
          description: '',
          columns: ['id'],
          operator: 'not_null',
          params: {},
          severity: 'info',
          nullPolicy: 'fail_on_null',
          enabled: false,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
      ]),
    });

    expect(run.status).toBe('PASS');
    expect(run.results.find((r) => r.ruleId === 'r-skip')?.status).toBe('SKIPPED');
  });

  it('distinguishes infrastructure ERROR (missing column) from data FAIL', async () => {
    const parsed = await parseCsvText('a\n1\n');
    const run = executeRulePack({
      runId: 'run-err',
      datasetId: 'ds-err',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: makePack([
        {
          id: 'r-missing',
          name: 'Missing col',
          description: '',
          columns: ['nonexistent'],
          operator: 'not_null',
          params: {},
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
      ]),
    });
    expect(run.status).toBe('ERROR');
    expect(run.results[0]?.status).toBe('ERROR');
  });
});
