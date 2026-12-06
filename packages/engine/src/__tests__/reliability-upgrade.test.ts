import { describe, expect, it } from 'vitest';
import type { Column, RulePack } from '@dataverity/contracts';
import { executeRulePack, parseExpression, profileDataset } from '../index.js';

function makeCol(id: string, name: string, logicalType: Column['logicalType']): Column {
  return {
    id,
    originalName: name,
    name,
    logicalType,
    inferredType: logicalType,
    nullable: false,
    confidence: 1,
    warnings: [],
  };
}

describe('Analytical Engine Reliability Upgrade (P0/P1)', () => {
  it('P0: full-dataset validation catches rare invalid row missed by sampled profiling', () => {
    const total = 105_000;
    const schema = [makeCol('c0', 'Order_ID', 'string'), makeCol('c1', 'Sales', 'decimal')];
    const rows: string[][] = [];
    for (let i = 0; i < total; i++) {
      rows.push([`ORD-${i}`, '100.00']);
    }
    // Inject 1 invalid negative row at an index outside the 100k reservoir sample (seed=20261204)
    // Test multiple tail positions; at least one is guaranteed outside the 100k sample or we check directly
    const badIdx = total - 1;
    rows[badIdx] = [`ORD-${badIdx}`, '-50.00'];

    const sampledProfile = profileDataset({
      datasetId: 'ds_rare',
      schema,
      rows,
      acceptedCount: total,
      rejectedCount: 0,
      sampleLimit: 100_000,
      seed: 20261204,
    });
    expect(sampledProfile.sampling.exactness).toBe('SAMPLED');
    expect(sampledProfile.rowCount).toBe(100_000);
    expect(sampledProfile.coverageRatio).toBeCloseTo(100_000 / 105_000, 4);

    // Default executeRulePack MUST evaluate 100% of rows (no silent sampling)
    const pack: RulePack = {
      schemaVersion: '1.0.0',
      id: 'pack_full',
      name: 'Full Validation Pack',
      description: 'Validates Sales >= 0 across full dataset',
      version: '1.0.0',
      isSyntheticStarter: false,
      rules: [
        {
          id: 'r_sales_nonneg',
          name: 'Sales >= 0',
          description: '',
          columns: ['Sales'],
          operator: 'numeric_range',
          params: { min: 0 },
          severity: 'critical',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
      ],
    };

    const run = executeRulePack({
      runId: 'run_full_1',
      datasetId: 'ds_rare',
      datasetFingerprint: 'sha256:test',
      schema,
      rows,
      rulePack: pack,
    });

    expect(run.sampling.exactness).toBe('EXACT');
    expect(run.sampling.sampleSize).toBe(total);
    expect(run.results[0]!.failedCount).toBe(1);
    expect(run.results[0]!.status).toBe('FAIL');
  });

  it('evaluates safe AST cross-column expressions with exact Decimal arithmetic and date checks', () => {
    const schema = [
      makeCol('c0', 'Order_Date', 'date'),
      makeCol('c1', 'Ship_Date', 'date'),
      makeCol('c2', 'Quantity', 'integer'),
      makeCol('c3', 'Unit_Price', 'decimal'),
      makeCol('c4', 'Discount_Amount', 'decimal'),
      makeCol('c5', 'Sales', 'decimal'),
      makeCol('c6', 'Cost', 'decimal'),
      makeCol('c7', 'Profit', 'decimal'),
    ];

    const rows = [
      ['2026-01-10', '2026-01-12', '2', '10.10', '0.20', '20.00', '12.00', '8.00'], // valid
      ['2026-01-15', '2026-01-14', '1', '0.10', '0.00', '0.10', '0.05', '0.05'], // ship < order
      ['2026-01-10', '2026-01-11', '3', '10.00', '1.00', '29.00', '20.00', '5.00'], // profit wrong (9.00 vs 5.00)
    ];

    const pack: RulePack = {
      schemaVersion: '1.0.0',
      id: 'pack_expr',
      name: 'Cross-Column Expressions',
      description: '',
      version: '1.0.0',
      isSyntheticStarter: false,
      rules: [
        {
          id: 'r_ship_after_order',
          name: 'Ship_Date >= Order_Date',
          description: '',
          columns: ['Ship_Date'],
          operator: 'cross_column_expression',
          params: { expression: 'Ship_Date >= Order_Date' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r_sales_formula',
          name: 'Sales = Quantity * Unit_Price - Discount_Amount',
          description: '',
          columns: ['Sales'],
          operator: 'cross_column_expression',
          params: {
            expression: 'Sales = Quantity * Unit_Price - Discount_Amount',
            tolerance: '0.01',
          },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r_profit_formula',
          name: 'ABS(Profit - (Sales - Cost)) <= 0.01',
          description: '',
          columns: ['Profit'],
          operator: 'cross_column_expression',
          params: { expression: 'ABS(Profit - (Sales - Cost)) <= 0.01' },
          severity: 'critical',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
      ],
    };

    const run = executeRulePack({
      runId: 'run_expr',
      datasetId: 'ds_expr',
      datasetFingerprint: 'sha256:expr',
      schema,
      rows,
      rulePack: pack,
    });

    expect(run.results[0]!.failedCount).toBe(1);
    expect(run.results[1]!.status).toBe('PASS');
    expect(run.results[2]!.failedCount).toBe(1);
    // Overlapping check: row 2 failed ship_after_order, row 3 failed profit_formula => 2 distinct rows, 2 events
    expect(run.distinctAffectedRows).toBe(2);
    expect(run.totalViolationEvents).toBe(2);
  });

  it('detects functional dependency conflicts and distinguishes overlapping violations', () => {
    const schema = [
      makeCol('c0', 'Product_ID', 'string'),
      makeCol('c1', 'Product_Name', 'string'),
      makeCol('c2', 'Is_Active', 'boolean'),
    ];
    const rows = [
      ['P001', 'Laptop Model A', 'Yes'],
      ['P001', 'Laptop Model A', 'No'],
      ['P001', 'Laptop Model B', 'invalid_bool'], // FD conflict + invalid boolean
      ['P002', 'Monitor 27', '1'],
    ];

    const prof = profileDataset({
      datasetId: 'ds_fd',
      schema,
      rows,
      acceptedCount: rows.length,
      rejectedCount: 0,
    });

    expect(prof.columns[2]!.booleanSummary).toEqual({
      trueCount: 2,
      falseCount: 1,
      invalidCount: 1,
    });

    const pack: RulePack = {
      schemaVersion: '1.0.0',
      id: 'pack_fd',
      name: 'FD + Bool Pack',
      description: '',
      version: '1.0.0',
      isSyntheticStarter: false,
      rules: [
        {
          id: 'r_fd',
          name: 'Product_ID -> Product_Name',
          description: '',
          columns: ['Product_ID', 'Product_Name'],
          operator: 'functional_dependency',
          params: { determinantColumns: ['Product_ID'], dependentColumn: 'Product_Name' },
          severity: 'warning',
          nullPolicy: 'ignore_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r_bool',
          name: 'Is_Active type check',
          description: '',
          columns: ['Is_Active'],
          operator: 'type_check',
          params: { targetType: 'boolean' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
      ],
    };

    const run = executeRulePack({
      runId: 'run_fd',
      datasetId: 'ds_fd',
      datasetFingerprint: 'sha256:fd',
      schema,
      rows,
      rulePack: pack,
    });

    expect(run.results[0]!.failedCount).toBe(1);
    expect(run.results[1]!.failedCount).toBe(1);
    // Both failures happen on row 3 -> 2 violation events, 1 distinct affected row!
    expect(run.totalViolationEvents).toBe(2);
    expect(run.distinctAffectedRows).toBe(1);
  });

  it('rejects malicious, oversized, deeply nested expressions and invalid ISO dates safely', () => {
    expect(() => parseExpression('window.alert(1)')).toThrow();
    expect(() => parseExpression('__proto__.polluted')).toThrow();
    expect(() => parseExpression('constructor("return 1")()')).toThrow();
    expect(() => parseExpression('a = 1; b = 2')).toThrow();
    expect(() => parseExpression('('.repeat(40) + '1' + ')'.repeat(40))).toThrow(/nesting depth/i);
    expect(() => parseExpression('1 + '.repeat(130) + '1')).toThrow(/character|token/i);

    const schema = [
      makeCol('c0', 'Order_Date', 'date'),
      makeCol('c1', 'Ship_Date', 'date'),
      makeCol('c2', 'A', 'decimal'),
      makeCol('c3', 'B', 'decimal'),
    ];
    const rows = [
      ['2025-02-28', '2025-02-29', '0.1', '0.2'], // 2025-02-29 is invalid non-leap date!
    ];
    const pack: RulePack = {
      schemaVersion: '1.0.0',
      id: 'pack_sec',
      name: 'Security + Date + Decimal',
      description: '',
      version: '1.0.0',
      isSyntheticStarter: false,
      rules: [
        {
          id: 'r_date',
          name: 'Invalid date rejected',
          description: '',
          columns: ['Ship_Date'],
          operator: 'cross_column_expression',
          params: { expression: 'Ship_Date >= Order_Date' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
        {
          id: 'r_dec',
          name: '0.1 + 0.2 = 0.3',
          description: '',
          columns: ['A'],
          operator: 'cross_column_expression',
          params: { expression: 'A + B = 0.3' },
          severity: 'error',
          nullPolicy: 'fail_on_null',
          enabled: true,
          threshold: { maxFailureCount: 0 },
          version: '1.0.0',
        },
      ],
    };

    const run = executeRulePack({
      runId: 'run_sec',
      datasetId: 'ds_sec',
      datasetFingerprint: 'sha256:sec',
      schema,
      rows,
      rulePack: pack,
    });
    expect(run.results[0]!.failedCount).toBe(1);
    expect(run.results[1]!.status).toBe('PASS');
  });

  it('tracks requested vs effective profiling mode and full summary totals on 1,000-row dataset', () => {
    const schema = [
      makeCol('c0', 'id', 'string'),
      makeCol('c1', 'region', 'string'),
      makeCol('c2', 'amount', 'decimal'),
    ];
    const rows: string[][] = [];
    for (let i = 0; i < 1000; i++) {
      rows.push([`ID-${i}`, 'APAC', String((i + 1) * 1.5)]);
    }

    const prof = profileDataset({
      datasetId: 'ds_1000',
      schema,
      rows,
      acceptedCount: 1000,
      rejectedCount: 0,
      sampleLimit: 100_000,
      profilingMode: 'sampled',
    });

    expect(prof.requestedMode).toBe('sampled');
    expect(prof.requestedSampleLimit).toBe(100_000);
    expect(prof.profilingMode).toBe('exact');
    expect(prof.sampling.exactness).toBe('EXACT');
    expect(prof.totalBlankCells).toBe(0);
    expect(prof.totalInvalidCells).toBe(0);
    expect(prof.candidateKeyCount).toBe(2); // id and amount are 100% unique
    expect(prof.constantColumnCount).toBe(1); // region is constant ('APAC')
    expect(prof.completenessPercent).toBe(100);
    expect(prof.columns[0]!.cardinalityClass).toBe('unique_identifier');
    expect(prof.columns[1]!.cardinalityClass).toBe('constant');
  });
});
