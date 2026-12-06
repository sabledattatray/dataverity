import { describe, expect, it } from 'vitest';
import type { Column, Rule, RulePack } from '@dataverity/contracts';
import { INDUSTRY_PACK_BY_ID } from '@dataverity/fixtures';
import {
  compareRuleEquivalence,
  computeQualityScorecard,
  deduplicateCanonicalRules,
  discoverRuleRecommendations,
  evaluatePackCompatibility,
  executeRulePack,
  formatCrossColumnComparison,
  getCanonicalRuleSignature,
  materializeIndustryRules,
  profileDataset,
  reconcileDatasets,
  suggestColumnMappings,
} from '../index.js';

function col(name: string, logicalType: Column['logicalType']): Column {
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

describe('DataVerity v0.2.0-alpha.3 UAT Stabilization & Regression Suite', () => {
  it('DV-UAT-004 & DV-UAT-003: prevents canonical duplicates across discovery, industry mapping, and directional flips, and formats comparison', () => {
    const discoveryRule: Rule = {
      id: 'rec-due-disb',
      name: 'Due_Date >= Disbursement_Date',
      description: 'Check that Due_Date is on or after Disbursement_Date.',
      dimension: 'consistency',
      columns: ['Due_Date', 'Disbursement_Date'],
      operator: 'cross_column_comparison',
      params: { comparisonOp: 'gte', otherColumn: 'Disbursement_Date' },
      severity: 'error',
      nullPolicy: 'ignore_null',
      enabled: true,
      threshold: { maxFailureCount: 0 },
      version: '1.0.0',
    };

    const industryRule: Rule = {
      ...discoveryRule,
      id: 'ind-due-disb',
      columns: ['Due_Date'],
      params: { comparisonOp: 'gte', otherColumn: 'Disbursement_Date' },
    };

    const flippedRule: Rule = {
      ...discoveryRule,
      id: 'flipped-disb-due',
      columns: ['Disbursement_Date'],
      params: { comparisonOp: 'lte', otherColumn: 'Due_Date' },
    };

    expect(getCanonicalRuleSignature(discoveryRule)).toBe(getCanonicalRuleSignature(industryRule));
    expect(getCanonicalRuleSignature(discoveryRule)).toBe(getCanonicalRuleSignature(flippedRule));
    expect(compareRuleEquivalence(industryRule, [discoveryRule]).state).toBe('exact_equivalent');
    expect(compareRuleEquivalence(flippedRule, [discoveryRule]).state).toBe('exact_equivalent');
    expect(formatCrossColumnComparison(industryRule)).toBe('Due_Date >= Disbursement_Date');

    // Industry compatibility must mark bnk-due-after-disbursement as already_configured
    const banking = INDUSTRY_PACK_BY_ID['banking_nbfc'];
    const schema = [
      col('Loan_ID', 'string'),
      col('Customer_ID', 'string'),
      col('Disbursement_Date', 'date'),
      col('Due_Date', 'date'),
    ];
    const mappings = suggestColumnMappings({ fields: banking.fields, schema }).map((m) => ({
      ...m,
      confirmed: true,
    }));
    const evaluated = evaluatePackCompatibility({
      pack: banking,
      mappings,
      confirmedGrain: 'one_row_per_loan',
      grainConfirmed: true,
      existingRules: [discoveryRule],
      schema,
    });
    const dueTpl = evaluated.find((e) => e.template.templateId === 'bnk-due-after-disbursement');
    expect(dueTpl?.status).toBe('already_configured');

    // Even if forced ready, materializeIndustryRules must skip the canonical duplicate
    const applied = materializeIndustryRules({
      existingRules: [discoveryRule],
      evaluatedTemplates: [{ ...dueTpl!, status: 'ready' }],
      approvedTemplateIds: new Set(['bnk-due-after-disbursement']),
      mode: 'append',
    });
    expect(applied.addedCount).toBe(0);
    expect(applied.skippedDuplicates).toBe(1);
  });

  it('DV-UAT-005: distinguishes exact_equivalent, different_parameters, conflicting_constraint, and new', () => {
    const existing: Rule[] = [
      {
        id: 'r-risk',
        name: 'Risk_Rating Range ([1, 5])',
        description: '',
        columns: ['Risk_Rating'],
        operator: 'numeric_range',
        params: { min: 1, max: 5 },
        severity: 'warning',
        nullPolicy: 'ignore_null',
        enabled: true,
        threshold: { maxFailureCount: 0 },
        version: '1.0.0',
      },
    ];

    expect(
      compareRuleEquivalence(
        { operator: 'numeric_range', columns: ['Risk_Rating'], params: { min: 1, max: 5 } },
        existing
      ).state
    ).toBe('exact_equivalent');

    expect(
      compareRuleEquivalence(
        { operator: 'numeric_range', columns: ['Risk_Rating'], params: { min: 1, max: 10 } },
        existing
      ).state
    ).toBe('different_parameters');

    expect(
      compareRuleEquivalence(
        { operator: 'numeric_range', columns: ['Risk_Rating'], params: { min: 6, max: 10 } },
        existing
      ).state
    ).toBe('conflicting_constraint');

    expect(
      compareRuleEquivalence(
        { operator: 'not_null', columns: ['Risk_Rating'], params: {} },
        existing
      ).state
    ).toBe('new');

    // Differences in severity, nullPolicy, and threshold must remain distinguishable
    const diffSeverity: Rule = { ...existing[0]!, id: 'r-risk-err', severity: 'error' };
    const diffNullPolicy: Rule = { ...existing[0]!, id: 'r-risk-null', nullPolicy: 'fail_on_null' };
    const diffThreshold: Rule = {
      ...existing[0]!,
      id: 'r-risk-thresh',
      threshold: { maxFailureCount: 5 },
    };
    const exactDup: Rule = { ...existing[0]!, id: 'r-risk-dup' };

    expect(compareRuleEquivalence(diffSeverity, existing).state).toBe('different_parameters');
    expect(compareRuleEquivalence(diffNullPolicy, existing).state).toBe('different_parameters');
    expect(compareRuleEquivalence(diffThreshold, existing).state).toBe('different_parameters');
    expect(compareRuleEquivalence(exactDup, existing).state).toBe('exact_equivalent');

    const deduped = deduplicateCanonicalRules([
      existing[0]!,
      exactDup,
      diffSeverity,
      diffNullPolicy,
      diffThreshold,
    ]);
    expect(deduped.removedCount).toBe(1);
    expect(deduped.rules).toHaveLength(4);

    // Policy-aware recommendation matching: differing severity/nullPolicy/threshold must NOT
    // be marked 'already_configured' in discoverRuleRecommendations or evaluatePackCompatibility
    const policySchema = [col('Loan_ID', 'string'), col('Disbursement_Date', 'date'), col('Due_Date', 'date')];
    const policyRows = [
      ['LN-1', '2026-01-01', '2026-12-01'],
      ['LN-2', '2026-02-01', '2026-12-01'],
      ['LN-3', '2026-03-01', '2026-12-01'],
    ];
    const policyProfile = profileDataset({
      datasetId: 'ds-policy',
      schema: policySchema,
      rows: policyRows,
      acceptedCount: policyRows.length,
      rejectedCount: 0,
    });
    const criticalDateRule: Rule = {
      id: 'r-due-critical',
      name: 'Due_Date >= Disbursement_Date (Critical)',
      description: 'Critical policy variant',
      dimension: 'consistency',
      columns: ['Due_Date'],
      operator: 'cross_column_comparison',
      params: { comparisonOp: 'gte', otherColumn: 'Disbursement_Date' },
      severity: 'critical',
      nullPolicy: 'ignore_null',
      enabled: true,
      threshold: { maxFailureCount: 0 },
      version: '1.0.0',
    };
    const recWithDiffPolicy = discoverRuleRecommendations({
      datasetId: 'ds-policy',
      datasetFingerprint: 'fp-policy',
      schema: policySchema,
      profile: policyProfile,
      rows: policyRows,
      existingRules: [criticalDateRule],
    });
    const dateRec = recWithDiffPolicy.recommendations.find(
      (r) => r.operator === 'cross_column_comparison'
    );
    expect(dateRec?.status).toBe('pending');
    expect(dateRec?.matchingState).toBe('different_parameters');
  });

  it('DV-UAT-006: handles constant distributions, dominant+rare-outlier distributions, and legitimate wide distributions', () => {
    // 1. Constant distribution: all 3s
    const schema = [col('Loan_ID', 'string'), col('Risk_Rating', 'integer')];
    const constRows = [
      ['LN-1', '3'],
      ['LN-2', '3'],
      ['LN-3', '3'],
      ['LN-4', '3'],
    ];
    const constProfile = profileDataset({
      datasetId: 'ds-const',
      schema,
      rows: constRows,
      acceptedCount: constRows.length,
      rejectedCount: 0,
    });
    const constResult = discoverRuleRecommendations({
      datasetId: 'ds-const',
      datasetFingerprint: 'fp-const',
      schema,
      profile: constProfile,
      rows: constRows,
    });
    expect(
      constResult.recommendations.find(
        (r) => r.operator === 'numeric_range' && r.targetColumns.includes('Risk_Rating')
      )
    ).toBeUndefined();

    // 2. Dominant value (3) with rare outlier (9): must NOT emit [3, 9] and must NOT infer [1, 5]
    const outlierRows = [
      ...Array.from({ length: 18 }, (_, i) => [`LN-${i + 1}`, '3']),
      ['LN-19', '9'],
      ['LN-20', '9'],
    ];
    const outlierProfile = profileDataset({
      datasetId: 'ds-outlier',
      schema,
      rows: outlierRows,
      acceptedCount: outlierRows.length,
      rejectedCount: 0,
    });
    const outlierResult = discoverRuleRecommendations({
      datasetId: 'ds-outlier',
      datasetFingerprint: 'fp-outlier',
      schema,
      profile: outlierProfile,
      rows: outlierRows,
    });
    expect(
      outlierResult.recommendations.find(
        (r) => r.operator === 'numeric_range' && r.targetColumns.includes('Risk_Rating')
      )
    ).toBeUndefined();

    // 3. Legitimate wide distribution: emits candidate range with distribution evidence & confirmation required
    const wideSchema = [col('Loan_ID', 'string'), col('Tenure_Months', 'integer')];
    const wideRows = [
      ['LN-1', '12'],
      ['LN-2', '24'],
      ['LN-3', '36'],
      ['LN-4', '48'],
      ['LN-5', '60'],
      ['LN-6', '72'],
      ['LN-7', '84'],
      ['LN-8', '96'],
    ];
    const wideProfile = profileDataset({
      datasetId: 'ds-wide',
      schema: wideSchema,
      rows: wideRows,
      acceptedCount: wideRows.length,
      rejectedCount: 0,
    });
    const wideResult = discoverRuleRecommendations({
      datasetId: 'ds-wide',
      datasetFingerprint: 'fp-wide',
      schema: wideSchema,
      profile: wideProfile,
      rows: wideRows,
    });
    const wideRec = wideResult.recommendations.find(
      (r) => r.operator === 'numeric_range' && r.targetColumns.includes('Tenure_Months')
    );
    expect(wideRec).toBeDefined();
    expect(wideRec?.params).toEqual({ min: 12, max: 96 });
    expect(wideRec?.requiresBusinessConfirmation).toBe(true);
    const joinedEvidence = wideRec?.evidence.join(' ') ?? '';
    expect(joinedEvidence).toContain('Observed range: [12, 96]');
    expect(joinedEvidence).toContain('Value frequency distribution');
    expect(joinedEvidence).toContain('Dominant value:');
    expect(joinedEvidence).toContain('IQR fence');
    expect(joinedEvidence).toContain('NOT a business-approved constraint');
  });

  it('DV-UAT-002: Banking Risk_Rating supports both integer scale (1-5) and categorical scale', () => {
    const banking = INDUSTRY_PACK_BY_ID['banking_nbfc'];

    // Integer Risk_Rating schema
    const intSchema = [
      col('Loan_ID', 'string'),
      col('Customer_ID', 'string'),
      col('Risk_Rating', 'integer'),
    ];
    const intMappings = suggestColumnMappings({ fields: banking.fields, schema: intSchema }).map((m) => ({
      ...m,
      confirmed: true,
    }));
    const intEval = evaluatePackCompatibility({
      pack: banking,
      mappings: intMappings,
      confirmedGrain: 'one_row_per_loan',
      grainConfirmed: true,
      schema: intSchema,
    });
    const intNumeric = intEval.find((t) => t.template.templateId === 'bnk-risk-rating-numeric-range');
    const intAccepted = intEval.find((t) => t.template.templateId === 'bnk-risk-rating-values');
    expect(intNumeric?.status).toBe('ready');
    expect(intNumeric?.template.confirmationRequired).toBe(true);
    expect(intNumeric?.template.description.toLowerCase()).toContain('configurable starter policy');
    expect(intAccepted?.status).toBe('requires_business_configuration');

    // String Risk_Rating schema
    const strSchema = [
      col('Loan_ID', 'string'),
      col('Customer_ID', 'string'),
      col('Risk_Rating', 'string'),
    ];
    const strMappings = suggestColumnMappings({ fields: banking.fields, schema: strSchema }).map((m) => ({
      ...m,
      confirmed: true,
    }));
    const strEval = evaluatePackCompatibility({
      pack: banking,
      mappings: strMappings,
      confirmedGrain: 'one_row_per_loan',
      grainConfirmed: true,
      schema: strSchema,
    });
    const strNumeric = strEval.find((t) => t.template.templateId === 'bnk-risk-rating-numeric-range');
    const strAccepted = strEval.find((t) => t.template.templateId === 'bnk-risk-rating-values');
    expect(strNumeric?.status).toBe('type_incompatible');
    expect(strAccepted?.status).toBe('ready');
  });

  it('DV-UAT-007: preserves sourceRaw/targetRaw in orphan examples and enforces exact decimal tolerance boundaries', () => {
    const schema = [col('Loan_ID', 'string'), col('Amount', 'decimal')];
    const sourceRows = [
      ['LN-1', '1001.00'],
      ['LN-2', '100.00'],
      ['LN-SRC-ONLY', '500.25'],
    ];
    const targetRows = [
      ['LN-1', '660.65'],
      ['LN-2', '109.50'],
      ['LN-TGT-ONLY', '250.75'],
    ];

    const runWithTol = (tol: string) =>
      reconcileDatasets({
        sourceFingerprint: 's-fp',
        targetFingerprint: 't-fp',
        sourceSchema: schema,
        targetSchema: schema,
        sourceRows,
        targetRows,
        config: {
          sourceKeys: ['Loan_ID'],
          targetKeys: ['Loan_ID'],
          valueMappings: [{ sourceColumn: 'Amount', targetColumn: 'Amount', isNumericFinancial: true }],
          normalization: { trim: true, caseInsensitive: false, stripLeadingZeros: false },
          manyToManyPolicy: 'block',
          tolerance: { absolute: tol, relative: '0' },
          maxDiffExamples: 25,
        },
      });

    // 1. Tolerance = 0: LN-1 diff=340.35 (fail), LN-2 diff=9.50 (fail)
    const r0 = runWithTol('0');
    expect(r0.matchedEqualCount).toBe(0);
    expect(r0.matchedDifferentCount).toBe(2);
    expect(r0.sourceOnlyCount).toBe(1);
    expect(r0.targetOnlyCount).toBe(1);
    const srcEx = r0.examples.find((e) => e.category === 'source_only');
    const tgtEx = r0.examples.find((e) => e.category === 'target_only');
    expect(srcEx?.sourceRaw).toBe('500.25');
    expect(tgtEx?.targetRaw).toBe('250.75');

    // 2. Tolerance = 10: LN-1 diff=340.35 (fail), LN-2 diff=9.50 (within tolerance)
    const r10 = runWithTol('10');
    expect(r10.matchedEqualCount).toBe(1);
    expect(r10.matchedDifferentCount).toBe(1);

    // 3. Tolerance = 9.99 against diff=10.00 must NOT match as equal
    const rBoundary = reconcileDatasets({
      sourceFingerprint: 's-fp',
      targetFingerprint: 't-fp',
      sourceSchema: schema,
      targetSchema: schema,
      sourceRows: [['LN-B', '100.00']],
      targetRows: [['LN-B', '110.00']],
      config: {
        sourceKeys: ['Loan_ID'],
        targetKeys: ['Loan_ID'],
        valueMappings: [{ sourceColumn: 'Amount', targetColumn: 'Amount', isNumericFinancial: true }],
        normalization: { trim: true, caseInsensitive: false, stripLeadingZeros: false },
        manyToManyPolicy: 'block',
        tolerance: { absolute: '9.99', relative: '0' },
        maxDiffExamples: 25,
      },
    });
    expect(rBoundary.matchedEqualCount).toBe(0);
    expect(rBoundary.matchedDifferentCount).toBe(1);
  });

  it('Equivalent 17-rule banking regression: clean vs corrupted synthetic loan portfolio', () => {
    const schema: Column[] = [
      col('Loan_ID', 'string'),
      col('Customer_ID', 'string'),
      col('Branch_ID', 'string'),
      col('Branch_Name', 'string'),
      col('Loan_Amount', 'decimal'),
      col('Paid_Amount', 'decimal'),
      col('Outstanding', 'decimal'),
      col('Disbursement_Date', 'date'),
      col('Due_Date', 'date'),
      col('Loan_Status', 'string'),
      col('Risk_Rating', 'integer'),
      col('Customer_Age', 'integer'),
      col('Interest_Rate', 'decimal'),
      col('Currency', 'string'),
    ];

    const cleanRows = [
      ['LN-0001', 'CIF-101', 'BR-1', 'Mumbai Main', '10000.00', '2500.00', '7500.00', '2026-01-10', '2027-01-10', 'ACTIVE', '2', '34', '11.50', 'INR'],
      ['LN-0002', 'CIF-102', 'BR-2', 'Pune West', '20000.00', '20000.00', '0.00', '2026-02-01', '2027-02-01', 'CLOSED', '1', '45', '10.25', 'INR'],
      ['LN-0003', 'CIF-103', 'BR-1', 'Mumbai Main', '15000.00', '5000.00', '10000.00', '2026-03-05', '2027-03-05', 'ACTIVE', '3', '29', '12.00', 'INR'],
    ];

    const corruptedRows = [
      ...cleanRows,
      ['LN-0001', 'CIF-104', 'BR-1', 'Mumbai Main', '10000.00', '3000.00', '8000.00', '2026-05-10', '2026-04-01', 'UNKNOWN', '9', '17', '15.00', 'INR'],
    ];

    const mkRule = (
      id: string,
      operator: Rule['operator'],
      columns: string[],
      params: Rule['params'] = {},
      dimension: Rule['dimension'] = 'validity',
      severity: Rule['severity'] = 'error'
    ): Rule => ({
      id,
      name: id,
      description: id,
      dimension,
      columns,
      operator,
      params,
      severity,
      nullPolicy: 'fail_on_null',
      enabled: true,
      threshold: { maxFailureCount: 0 },
      version: '1.0.0',
    });

    const bankingPack: RulePack = {
      schemaVersion: '1.0.0',
      id: 'banking-17-regression',
      name: 'Banking 17-Rule Regression Pack',
      description: 'Synthetic 17-rule banking regression pack',
      version: '1.0.0',
      isSyntheticStarter: true,
      rules: [
        mkRule('r1', 'not_blank', ['Loan_ID'], {}, 'completeness'),
        mkRule('r2', 'unique_key', ['Loan_ID'], {}, 'uniqueness'),
        mkRule('r3', 'not_blank', ['Customer_ID'], {}, 'completeness'),
        mkRule('r4', 'regex', ['Customer_ID'], { pattern: '^CIF-[0-9]{3,}$' }, 'validity'),
        mkRule('r5', 'not_blank', ['Branch_ID'], {}, 'completeness'),
        mkRule('r6', 'functional_dependency', ['Branch_ID', 'Branch_Name'], { determinantColumns: ['Branch_ID'], dependentColumn: 'Branch_Name' }, 'consistency'),
        mkRule('r7', 'numeric_range', ['Loan_Amount'], { min: 1000, max: 10000000 }, 'validity'),
        mkRule('r8', 'numeric_range', ['Paid_Amount'], { min: 0 }, 'validity'),
        mkRule('r9', 'numeric_range', ['Outstanding'], { min: 0 }, 'validity'),
        mkRule('r10', 'cross_column_expression', ['Loan_Amount', 'Paid_Amount', 'Outstanding'], { expression: 'Loan_Amount - Paid_Amount == Outstanding', tolerance: '0.01' }, 'consistency', 'critical'),
        mkRule('r11', 'type_check', ['Disbursement_Date'], { targetType: 'date' }, 'validity'),
        mkRule('r12', 'type_check', ['Due_Date'], { targetType: 'date' }, 'validity'),
        mkRule('r13', 'cross_column_comparison', ['Due_Date'], { comparisonOp: 'gte', otherColumn: 'Disbursement_Date' }, 'consistency'),
        mkRule('r14', 'accepted_values', ['Loan_Status'], { values: ['ACTIVE', 'CLOSED', 'NPA'] }, 'validity'),
        mkRule('r15', 'numeric_range', ['Risk_Rating'], { min: 1, max: 5 }, 'validity'),
        mkRule('r16', 'numeric_range', ['Customer_Age'], { min: 18, max: 100 }, 'validity'),
        mkRule('r17', 'accepted_values', ['Currency'], { values: ['INR', 'USD'] }, 'validity'),
      ],
    };

    const cleanProfile = profileDataset({
      datasetId: 'clean-bank',
      schema,
      rows: cleanRows,
      acceptedCount: cleanRows.length,
      rejectedCount: 0,
    });
    const cleanRun = executeRulePack({
      runId: 'run-clean-bank',
      datasetId: 'clean-bank',
      datasetFingerprint: 'fp-clean-bank',
      schema,
      rows: cleanRows,
      rulePack: bankingPack,
    });
    const cleanScore = computeQualityScorecard({ profile: cleanProfile, run: cleanRun });
    expect(cleanScore.compositeScore).toBe(100);
    expect(cleanScore.releaseBlocked).toBe(false);

    const corruptProfile = profileDataset({
      datasetId: 'corrupt-bank',
      schema,
      rows: corruptedRows,
      acceptedCount: corruptedRows.length,
      rejectedCount: 0,
    });
    const corruptRun = executeRulePack({
      runId: 'run-corrupt-bank',
      datasetId: 'corrupt-bank',
      datasetFingerprint: 'fp-corrupt-bank',
      schema,
      rows: corruptedRows,
      rulePack: bankingPack,
    });
    const corruptScore = computeQualityScorecard({ profile: corruptProfile, run: corruptRun });
    expect(corruptScore.compositeScore).toBeLessThan(100);
    expect(corruptScore.releaseBlocked).toBe(true);
    expect(corruptRun.results.find((r) => r.ruleId === 'r2')?.failedCount).toBe(1);
    expect(corruptRun.results.find((r) => r.ruleId === 'r10')?.failedCount).toBe(1);
    expect(corruptRun.results.find((r) => r.ruleId === 'r13')?.failedCount).toBe(1);
    expect(corruptRun.results.find((r) => r.ruleId === 'r14')?.failedCount).toBe(1);
    expect(corruptRun.results.find((r) => r.ruleId === 'r15')?.failedCount).toBe(1);
    expect(corruptRun.results.find((r) => r.ruleId === 'r16')?.failedCount).toBe(1);
  });
});
