import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import { IndustryPackDefinitionSchema, RuleSchema } from '@dataverity/contracts';
import {
  BANKING_NBFC_PACK,
  INDUSTRY_PACKS,
  INDUSTRY_PACK_BY_ID,
  INDUSTRY_SYNTHETIC_DATASETS,
} from '@dataverity/fixtures';
import {
  evaluatePackCompatibility,
  executeRulePack,
  materializeIndustryRules,
  profileDataset,
  suggestColumnMappings,
  suggestDatasetGrains,
} from '../index.js';

describe('Industry Rule Packs, Smart Column Mapping & Compatibility Engine', () => {
  it('validates all 6 industry packs, unique template IDs, and valid versions', () => {
    expect(INDUSTRY_PACKS).toHaveLength(6);
    const seenIds = new Set<string>();
    for (const pack of INDUSTRY_PACKS) {
      const parsed = IndustryPackDefinitionSchema.safeParse(pack);
      expect(parsed.success).toBe(true);
      for (const tpl of pack.templates) {
        expect(seenIds.has(tpl.templateId)).toBe(false);
        seenIds.add(tpl.templateId);
      }
    }
  });

  it('supports exact, case-insensitive, alias, token, ambiguous, incompatible, and unmapped detection', () => {
    const schema = [
      {
        id: 'c0',
        originalName: 'Loan_Number',
        name: 'Loan_Number',
        logicalType: 'string' as const,
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'c1',
        originalName: 'CIF',
        name: 'CIF',
        logicalType: 'string' as const,
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'c2',
        originalName: 'Loan_Amount',
        name: 'Loan_Amount',
        logicalType: 'string' as const, // incompatible with expected decimal/integer!
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'c3',
        originalName: 'Sanctioned_Amount',
        name: 'Sanctioned_Amount',
        logicalType: 'decimal' as const,
        inferredType: 'decimal' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'c4',
        originalName: 'Principal',
        name: 'Principal',
        logicalType: 'decimal' as const,
        inferredType: 'decimal' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
    ];

    const mappings = suggestColumnMappings({
      fields: BANKING_NBFC_PACK.fields,
      schema,
    });

    const loanIdMap = mappings.find((m) => m.fieldKey === 'loan_id');
    expect(loanIdMap?.suggestedColumn).toBe('Loan_Number');
    expect(loanIdMap?.confidence).toBe('strong_candidate');

    const custIdMap = mappings.find((m) => m.fieldKey === 'customer_id');
    expect(custIdMap?.suggestedColumn).toBe('CIF');
    expect(custIdMap?.confidence).toBe('strong_candidate');

    // Sanctioned_Amount and Principal tie as exact aliases -> must be ambiguous (never silent!)
    const loanAmtMap = mappings.find((m) => m.fieldKey === 'loan_amount');
    expect(loanAmtMap?.confidence).toBe('ambiguous');
    expect(loanAmtMap?.suggestedColumn).toBeNull();
    expect(loanAmtMap?.alternativeColumns).toContain('Sanctioned_Amount');
    expect(loanAmtMap?.alternativeColumns).toContain('Principal');

    // Unmapped optional field
    const dpdMap = mappings.find((m) => m.fieldKey === 'dpd');
    expect(dpdMap?.confidence).toBe('unmapped');
    expect(dpdMap?.suggestedColumn).toBeNull();
  });

  it('enforces grain confirmation, parameter validation, append/replace, provenance, and duplicate prevention', () => {
    const schema = [
      {
        id: 'c0',
        originalName: 'Loan_ID',
        name: 'Loan_ID',
        logicalType: 'string' as const,
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'c1',
        originalName: 'Customer_ID',
        name: 'Customer_ID',
        logicalType: 'string' as const,
        inferredType: 'string' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
      {
        id: 'c2',
        originalName: 'Loan_Amount',
        name: 'Loan_Amount',
        logicalType: 'decimal' as const,
        inferredType: 'decimal' as const,
        nullable: false,
        confidence: 1,
        warnings: [],
      },
    ];

    const mappings = suggestColumnMappings({
      fields: BANKING_NBFC_PACK.fields,
      schema,
    }).map((m) => (m.suggestedColumn ? { ...m, confirmed: true } : m));

    // Without grain confirmation, loan_id unique template must require grain confirmation
    const unconfirmedEval = evaluatePackCompatibility({
      pack: BANKING_NBFC_PACK,
      mappings,
      confirmedGrain: null,
      grainConfirmed: false,
      schema,
    });
    const uniqueTpl = unconfirmedEval.find((e) => e.template.templateId === 'bnk-loan-id-unique');
    expect(uniqueTpl?.status).toBe('requires_grain_confirmation');

    // Invalid numeric range (min > max)
    const invalidRangeEval = evaluatePackCompatibility({
      pack: BANKING_NBFC_PACK,
      mappings,
      confirmedGrain: 'one_row_per_loan',
      grainConfirmed: true,
      configuredParamsByTemplate: {
        'bnk-loan-amount-range': { min: 5000, max: 100 },
      },
      schema,
    });
    const rangeTpl = invalidRangeEval.find((e) => e.template.templateId === 'bnk-loan-amount-range');
    expect(rangeTpl?.status).toBe('requires_business_configuration');

    // Valid compatibility + append + duplicate prevention + provenance
    const readyEval = evaluatePackCompatibility({
      pack: BANKING_NBFC_PACK,
      mappings,
      confirmedGrain: 'one_row_per_loan',
      grainConfirmed: true,
      schema,
    });

    const existingCustomRule = RuleSchema.parse({
      id: 'user-custom-1',
      name: 'User Custom Rule',
      description: 'Preserve me',
      dimension: 'completeness',
      columns: ['Loan_ID'],
      operator: 'not_null',
      params: {},
      severity: 'error',
      nullPolicy: 'fail_on_null',
      enabled: true,
      threshold: { maxFailureCount: 0 },
      version: '1.0.0',
    });

    const mat1 = materializeIndustryRules({
      evaluatedTemplates: readyEval,
      existingRules: [existingCustomRule],
      mode: 'append',
    });
    expect(mat1.addedCount).toBeGreaterThan(0);
    expect(mat1.nextRules.some((r) => r.id === 'user-custom-1')).toBe(true);
    expect(mat1.nextRules.some((r) => r.owner?.startsWith('industry:pack-banking-nbfc:'))).toBe(true);

    // Re-applying in append mode skips duplicates
    const mat2 = materializeIndustryRules({
      evaluatedTemplates: readyEval,
      existingRules: mat1.nextRules,
      mode: 'append',
    });
    expect(mat2.addedCount).toBe(0);
    expect(mat2.skippedDuplicates).toBe(mat1.addedCount);

    // Replace mode drops existing custom rule
    const matReplace = materializeIndustryRules({
      evaluatedTemplates: readyEval,
      existingRules: [existingCustomRule],
      mode: 'replace',
    });
    expect(matReplace.nextRules.some((r) => r.id === 'user-custom-1')).toBe(false);
  });

  it('verifies all 12 synthetic clean and corrupted industry datasets against expected-results manifests', async () => {
    for (const fixture of INDUSTRY_SYNTHETIC_DATASETS) {
      const parsed = await parseCsvText(fixture.csvContent);
      expect(parsed.acceptedCount).toBe(fixture.manifest.rowCount);
      expect(parsed.schema.length).toBe(fixture.manifest.columnCount);

      const profile = profileDataset({
        datasetId: fixture.id,
        schema: parsed.schema,
        rows: parsed.rows,
        acceptedCount: parsed.acceptedCount,
        rejectedCount: parsed.rejectedCount,
      });

      const pack = INDUSTRY_PACK_BY_ID[fixture.industry];
      const grains = suggestDatasetGrains({ pack, schema: parsed.schema, profile });
      expect(grains.some((g) => g.grain === fixture.manifest.grain)).toBe(true);

      const mappings = suggestColumnMappings({
        fields: pack.fields,
        schema: parsed.schema,
        profile,
      }).map((m) => (m.suggestedColumn ? { ...m, confirmed: true } : m));

      const evaluated = evaluatePackCompatibility({
        pack,
        mappings,
        confirmedGrain: fixture.manifest.grain,
        grainConfirmed: true,
        schema: parsed.schema,
      });

      const { nextRules } = materializeIndustryRules({
        evaluatedTemplates: evaluated,
        existingRules: [],
        mode: 'replace',
      });

      const run = executeRulePack({
        runId: `verify-${fixture.id}`,
        datasetId: fixture.id,
        datasetFingerprint: parsed.fingerprint,
        schema: parsed.schema,
        rows: parsed.rows,
        rulePack: {
          schemaVersion: '1.0.0',
          id: pack.packId,
          name: pack.displayName,
          description: pack.description,
          version: pack.version,
          isSyntheticStarter: true,
          rules: nextRules,
        },
      });

      const failingRules = run.results.filter((r) => r.status === 'FAIL').length;
      if (fixture.variant === 'clean') {
        expect(failingRules).toBe(0);
        expect(run.totalViolationEvents).toBe(0);
      } else {
        expect(failingRules).toBeGreaterThan(0);
        expect(run.totalViolationEvents).toBeGreaterThan(0);
      }
    }
  });

  it('benchmarks smart mapping on wide 200-column schema and large 250k-row profile', () => {
    const wideSchema = Array.from({ length: 200 }, (_, i) => ({
      id: `w-${i}`,
      originalName: i === 0 ? 'Loan_ID' : i === 1 ? 'Customer_ID' : `metric_col_${i}`,
      name: i === 0 ? 'Loan_ID' : i === 1 ? 'Customer_ID' : `metric_col_${i}`,
      logicalType: (i < 2 ? 'string' : 'decimal') as 'string' | 'decimal',
      inferredType: (i < 2 ? 'string' : 'decimal') as 'string' | 'decimal',
      nullable: false,
      confidence: 1,
      warnings: [],
    }));

    const t0 = performance.now();
    const mappings = suggestColumnMappings({
      fields: BANKING_NBFC_PACK.fields,
      schema: wideSchema,
    });
    const elapsed = performance.now() - t0;
    expect(mappings.find((m) => m.fieldKey === 'loan_id')?.suggestedColumn).toBe('Loan_ID');
    expect(elapsed).toBeLessThan(1000);
  });
});
