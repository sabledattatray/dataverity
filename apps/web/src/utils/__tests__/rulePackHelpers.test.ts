import { describe, expect, it } from 'vitest';
import type { Column } from '@dataverity/contracts';
import {
  assessRuleCompatibility,
  createUniqueRuleId,
  formatRuleParameters,
  validateRuleDraft,
} from '../rulePackHelpers.js';

const makeCol = (id: string, name: string, logicalType: Column['logicalType']): Column => ({
  id,
  originalName: name,
  name,
  logicalType,
  inferredType: logicalType,
  nullable: false,
  confidence: 1,
  inferenceScope: 'full',
  inspectedCount: 10,
  matchedCount: 10,
  warnings: [],
});

const BANKING_SCHEMA: Column[] = [
  makeCol('c1', 'Account_ID', 'string'),
  makeCol('c2', 'Principal', 'decimal'),
  makeCol('c3', 'Outstanding', 'decimal'),
  makeCol('c4', 'Branch_Code', 'string'),
  makeCol('c5', 'Branch_Name', 'string'),
];

describe('rulePackHelpers', () => {
  it('generates unique rule IDs even in tight synchronous loops', () => {
    const ids = new Set(Array.from({ length: 100 }, () => createUniqueRuleId()));
    expect(ids.size).toBe(100);
  });

  it('validates numeric_range min <= max and separates bounds', () => {
    const invalid = validateRuleDraft({
      operator: 'numeric_range',
      primaryColumn: 'Outstanding',
      schema: BANKING_SCHEMA,
      minStr: '500',
      maxStr: '100',
      paramText: '',
      dependentColumn: '',
      toleranceStr: '0.01',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.error).toContain('cannot be greater than Maximum');

    const valid = validateRuleDraft({
      operator: 'numeric_range',
      primaryColumn: 'Outstanding',
      schema: BANKING_SCHEMA,
      minStr: '0',
      maxStr: '1000000',
      paramText: '',
      dependentColumn: '',
      toleranceStr: '0.01',
    });
    expect(valid.valid).toBe(true);
    expect(valid.params).toEqual({ min: 0, max: 1000000 });
  });

  it('validates AST expression syntax and extracts referenced columns', () => {
    const bad = validateRuleDraft({
      operator: 'cross_column_expression',
      primaryColumn: 'Outstanding',
      schema: BANKING_SCHEMA,
      minStr: '',
      maxStr: '',
      paramText: 'Outstanding <= (Principal *',
      dependentColumn: '',
      toleranceStr: '0.01',
    });
    expect(bad.valid).toBe(false);

    const good = validateRuleDraft({
      operator: 'cross_column_expression',
      primaryColumn: 'Outstanding',
      schema: BANKING_SCHEMA,
      minStr: '',
      maxStr: '',
      paramText: 'Outstanding <= Principal * 1.5',
      dependentColumn: '',
      toleranceStr: '0.01',
    });
    expect(good.valid).toBe(true);
    expect(good.columns).toEqual(['Outstanding', 'Principal']);
  });

  it('rejects self-referential functional dependency and formats parameters', () => {
    const selfFd = validateRuleDraft({
      operator: 'functional_dependency',
      primaryColumn: 'Branch_Code',
      schema: BANKING_SCHEMA,
      minStr: '',
      maxStr: '',
      paramText: '',
      dependentColumn: 'Branch_Code',
      toleranceStr: '0.01',
    });
    expect(selfFd.valid).toBe(false);

    const compat = assessRuleCompatibility(
      {
        id: 'r1',
        name: 'FD',
        description: '',
        columns: ['branch_code', 'Branch_Name'],
        operator: 'functional_dependency',
        params: { determinantColumns: ['branch_code'], dependentColumn: 'Branch_Name' },
        severity: 'error',
        nullPolicy: 'fail_on_null',
        enabled: true,
        threshold: { maxFailureCount: 0 },
        version: '1.0.0',
      },
      BANKING_SCHEMA.map((c) => c.name),
    );
    expect(compat.status).toBe('Requires mapping');
    expect(
      formatRuleParameters({
        id: 'r2',
        name: 'Range',
        description: '',
        columns: ['Outstanding'],
        operator: 'numeric_range',
        params: { min: 0, max: 5000 },
        severity: 'error',
        nullPolicy: 'fail_on_null',
        enabled: true,
        threshold: { maxFailureCount: 0 },
        version: '1.0.0',
      }),
    ).toBe('min: 0, max: 5000');
    expect(
      formatRuleParameters({
        id: 'r3',
        name: 'Due Date >= Disbursement Date',
        description: '',
        columns: ['Due_Date'],
        operator: 'cross_column_comparison',
        params: { comparisonOp: 'gte', otherColumn: 'Disbursement_Date' },
        severity: 'error',
        nullPolicy: 'ignore_null',
        enabled: true,
        threshold: { maxFailureCount: 0 },
        version: '1.0.0',
      }),
    ).toBe('Due_Date >= Disbursement_Date');
  });
});
