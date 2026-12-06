import {
  RuleSchema,
  type Column,
  type DatasetGrain,
  type EvaluatedIndustryTemplate,
  type FieldMappingSuggestion,
  type IndustryPackDefinition,
  type IndustryRuleTemplate,
  type Rule,
  type RuleParams,
  type TemplateCompatibilityStatus,
} from '@dataverity/contracts';
import { RE2JS } from 're2js';
import { compareRuleEquivalence } from '../rules/canonical.js';
import { parseExpression } from '../rules/expression.js';

export interface EvaluatePackCompatibilityInput {
  pack: IndustryPackDefinition;
  mappings: FieldMappingSuggestion[];
  confirmedGrain: DatasetGrain | null;
  grainConfirmed: boolean;
  configuredParamsByTemplate?: Record<string, RuleParams>;
  disabledTemplateIds?: Set<string>;
  existingRules?: Rule[];
  schema: Column[];
}

function interpolateExpression(
  exprTemplate: string,
  mappingByKey: Map<string, FieldMappingSuggestion>
): string | null {
  let resolved = exprTemplate;
  const placeholders = exprTemplate.match(/\{([a-zA-Z0-9_]+)\}/g) ?? [];
  for (const ph of placeholders) {
    const key = ph.slice(1, -1);
    const col = mappingByKey.get(key)?.suggestedColumn;
    if (!col) return null;
    resolved = resolved.replaceAll(ph, col);
  }
  return resolved;
}

function resolveTemplateParams(
  template: IndustryRuleTemplate,
  mappingByKey: Map<string, FieldMappingSuggestion>,
  overrides: RuleParams | undefined
): { params: RuleParams; missingParamReason: string | null } {
  const params: RuleParams = { ...template.defaultParams, ...(overrides ?? {}) };

  if (template.operator === 'cross_column_expression' && template.expressionTemplate) {
    const expr = interpolateExpression(template.expressionTemplate, mappingByKey);
    if (!expr) {
      return { params, missingParamReason: 'Required expression fields are not mapped.' };
    }
    params.expression = expr;
  }

  if (template.operator === 'cross_column_comparison' && template.requiredFields.length >= 2) {
    const rightCol = mappingByKey.get(template.requiredFields[1]!)?.suggestedColumn;
    if (rightCol) params.otherColumn = rightCol;
  }

  if (template.operator === 'functional_dependency' && template.requiredFields.length >= 2) {
    const detCol = mappingByKey.get(template.requiredFields[0]!)?.suggestedColumn;
    const depCol = mappingByKey.get(template.requiredFields[1]!)?.suggestedColumn;
    if (detCol) params.determinantColumns = [detCol];
    if (depCol) params.dependentColumn = depCol;
  }

  if (template.operator === 'numeric_range') {
    if (params.min !== undefined && params.max !== undefined && params.min > params.max) {
      return { params, missingParamReason: `Invalid numeric range: min (${params.min}) > max (${params.max}).` };
    }
  }

  if (template.operator === 'accepted_values') {
    if (!params.values || params.values.length === 0) {
      return { params, missingParamReason: 'Accepted values list cannot be empty.' };
    }
  }

  for (const pd of template.paramDefs) {
    if (!pd.required) continue;
    const val = (params as Record<string, unknown>)[pd.key];
    if (val === undefined || val === '' || (Array.isArray(val) && val.length === 0)) {
      return { params, missingParamReason: `Required business parameter "${pd.label}" must be configured.` };
    }
  }

  return { params, missingParamReason: null };
}

export function evaluatePackCompatibility(
  input: EvaluatePackCompatibilityInput
): EvaluatedIndustryTemplate[] {
  const mappingByKey = new Map(input.mappings.map((m) => [m.fieldKey, m]));
  const schemaByName = new Map(input.schema.map((c) => [c.name, c]));
  const fieldDefByKey = new Map(input.pack.fields.map((f) => [f.key, f]));
  const disabled = input.disabledTemplateIds ?? new Set<string>();
  const existingRules = input.existingRules ?? [];

  return input.pack.templates.map((template) => {
    const overrides = input.configuredParamsByTemplate?.[template.templateId];

    if (disabled.has(template.templateId)) {
      return {
        template,
        status: 'disabled_by_user' as TemplateCompatibilityStatus,
        reason: 'Disabled by user.',
        resolvedColumns: [],
        resolvedParams: { ...template.defaultParams, ...(overrides ?? {}) },
      };
    }

    if (template.templateKind !== 'executable_rule') {
      return {
        template,
        status: 'unsupported' as TemplateCompatibilityStatus,
        reason: `Workflow template (${template.templateKind}) is handled in Reconciliation, Schema Contract, or Profiler rather than single-dataset row rules.`,
        resolvedColumns: [],
        resolvedParams: template.defaultParams,
      };
    }

    if (template.requiresGrainConfirmation) {
      if (!input.grainConfirmed || !input.confirmedGrain) {
        return {
          template,
          status: 'requires_grain_confirmation' as TemplateCompatibilityStatus,
          reason: 'Dataset grain confirmation is required before enabling this grain-dependent template.',
          resolvedColumns: [],
          resolvedParams: template.defaultParams,
        };
      }
      if (!template.supportedGrains.includes(input.confirmedGrain)) {
        return {
          template,
          status: 'requires_grain_confirmation' as TemplateCompatibilityStatus,
          reason: `Not compatible with confirmed grain "${input.confirmedGrain}". Supported: ${template.supportedGrains.join(', ')}.`,
          resolvedColumns: [],
          resolvedParams: template.defaultParams,
        };
      }
    }

    const resolvedColumns: string[] = [];
    for (const fKey of template.requiredFields) {
      const m = mappingByKey.get(fKey);
      if (!m || !m.suggestedColumn || m.confidence === 'unmapped' || m.confidence === 'ambiguous') {
        return {
          template,
          status: 'requires_mapping' as TemplateCompatibilityStatus,
          reason: `Required field "${fKey}" is ${m?.confidence === 'ambiguous' ? 'ambiguous' : 'unmapped'}.`,
          resolvedColumns: [],
          resolvedParams: template.defaultParams,
        };
      }
      if (m.confidence === 'incompatible') {
        return {
          template,
          status: 'type_incompatible' as TemplateCompatibilityStatus,
          reason: `Mapped column "${m.suggestedColumn}" for "${fKey}" has incompatible type "${m.observedType ?? 'unknown'}".`,
          resolvedColumns: [],
          resolvedParams: template.defaultParams,
        };
      }
      const col = schemaByName.get(m.suggestedColumn);
      const fDef = fieldDefByKey.get(fKey);
      if (!col) {
        return {
          template,
          status: 'requires_mapping' as TemplateCompatibilityStatus,
          reason: `Mapped column "${m.suggestedColumn}" does not exist in current dataset.`,
          resolvedColumns: [],
          resolvedParams: template.defaultParams,
        };
      }
      if (
        fDef &&
        !fDef.expectedTypes.includes(col.logicalType) &&
        !(fDef.expectedTypes.includes('decimal') && col.logicalType === 'integer')
      ) {
        return {
          template,
          status: 'type_incompatible' as TemplateCompatibilityStatus,
          reason: `Column "${col.name}" (${col.logicalType}) is incompatible with expected [${fDef.expectedTypes.join(', ')}].`,
          resolvedColumns: [],
          resolvedParams: template.defaultParams,
        };
      }
      if (m.requiresConfirmation && !m.confirmed) {
        return {
          template,
          status: 'requires_mapping' as TemplateCompatibilityStatus,
          reason: `Mapping "${fKey}" -> "${m.suggestedColumn}" requires user confirmation.`,
          resolvedColumns: [],
          resolvedParams: template.defaultParams,
        };
      }
      if (!resolvedColumns.includes(col.name)) {
        resolvedColumns.push(col.name);
      }
    }

    const { params, missingParamReason } = resolveTemplateParams(template, mappingByKey, overrides);
    if (missingParamReason) {
      return {
        template,
        status: 'requires_business_configuration' as TemplateCompatibilityStatus,
        reason: missingParamReason,
        resolvedColumns,
        resolvedParams: params,
      };
    }

    if (template.operator === 'regex' && params.pattern) {
      try {
        RE2JS.compile(params.pattern);
      } catch {
        return {
          template,
          status: 'requires_business_configuration' as TemplateCompatibilityStatus,
          reason: 'Invalid or RE2-unsafe regular expression pattern.',
          resolvedColumns,
          resolvedParams: params,
        };
      }
    }

    if (template.operator === 'cross_column_expression' && params.expression) {
      try {
        parseExpression(params.expression);
      } catch (err) {
        return {
          template,
          status: 'requires_business_configuration' as TemplateCompatibilityStatus,
          reason: err instanceof Error ? err.message : 'Invalid cross-column expression.',
          resolvedColumns,
          resolvedParams: params,
        };
      }
    }

    if (template.operator === 'numeric_range') {
      const nonNumericCol = resolvedColumns
        .map((name) => schemaByName.get(name))
        .find((col) => col && col.logicalType !== 'integer' && col.logicalType !== 'decimal');
      if (nonNumericCol) {
        return {
          template,
          status: 'type_incompatible' as TemplateCompatibilityStatus,
          reason: `Numeric range requires an integer or decimal column, but "${nonNumericCol.name}" is ${nonNumericCol.logicalType}.`,
          resolvedColumns: [],
          resolvedParams: params,
        };
      }
    }

    if (
      template.templateId === 'bnk-risk-rating-values' &&
      !overrides?.values
    ) {
      const intCol = resolvedColumns
        .map((name) => schemaByName.get(name))
        .find((col) => col && col.logicalType === 'integer');
      if (intCol) {
        return {
          template,
          status: 'requires_business_configuration' as TemplateCompatibilityStatus,
          reason: `Column "${intCol.name}" is integer; configure numeric accepted codes or use the numeric range template instead.`,
          resolvedColumns,
          resolvedParams: params,
        };
      }
    }

    const ruleTargetCols =
      template.operator === 'cross_column_comparison' ? [resolvedColumns[0]!] : resolvedColumns;

    const eq = compareRuleEquivalence(
      {
        operator: template.operator,
        columns: ruleTargetCols,
        params,
        severity: template.suggestedSeverity,
        nullPolicy: template.suggestedNullPolicy,
        threshold: { maxFailureCount: 0 },
      },
      existingRules,
      { includePolicy: true }
    );

    if (eq.state === 'exact_equivalent') {
      return {
        template,
        status: 'already_configured' as TemplateCompatibilityStatus,
        reason: eq.reason ?? 'An equivalent rule is already present in the active rule pack.',
        resolvedColumns: ruleTargetCols,
        resolvedParams: params,
      };
    }

    if (eq.state === 'conflicting_constraint') {
      return {
        template,
        status: 'requires_business_configuration' as TemplateCompatibilityStatus,
        reason: eq.reason ?? 'Conflicts with an existing rule targeting the same column(s).',
        resolvedColumns: ruleTargetCols,
        resolvedParams: params,
      };
    }

    return {
      template,
      status: 'ready' as TemplateCompatibilityStatus,
      reason: 'Mapped, validated, and ready to apply.',
      resolvedColumns: ruleTargetCols,
      resolvedParams: params,
    };
  });
}

let indRuleCounter = 0;
function nextIndustryRuleId(templateId: string): string {
  indRuleCounter += 1;
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `ind-${templateId}-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  return `ind-${templateId}-${Date.now()}-${indRuleCounter}`;
}

export function materializeIndustryRules(input: {
  evaluatedTemplates: EvaluatedIndustryTemplate[];
  approvedTemplateIds?: Set<string>;
  existingRules: Rule[];
  mode: 'append' | 'replace';
  severityOverrides?: Record<string, Rule['severity']>;
  nullPolicyOverrides?: Record<string, Rule['nullPolicy']>;
}): { nextRules: Rule[]; addedCount: number; skippedDuplicates: number } {
  const baseRules = input.mode === 'replace' ? [] : [...input.existingRules];
  const added: Rule[] = [];
  let skippedDuplicates = 0;

  for (const item of input.evaluatedTemplates) {
    if (item.status !== 'ready') continue;
    if (input.approvedTemplateIds && !input.approvedTemplateIds.has(item.template.templateId)) {
      continue;
    }

    const severity = input.severityOverrides?.[item.template.templateId] ?? item.template.suggestedSeverity;
    const nullPolicy =
      input.nullPolicyOverrides?.[item.template.templateId] ?? item.template.suggestedNullPolicy;

    const candidate = {
      id: nextIndustryRuleId(item.template.templateId),
      name: item.template.displayName,
      description: item.template.description,
      dimension: item.template.dimension,
      columns: item.resolvedColumns,
      operator: item.template.operator,
      params: item.resolvedParams,
      severity,
      nullPolicy,
      enabled: true,
      threshold: { maxFailureCount: 0 },
      owner: `industry:${item.template.packId}:${item.template.templateId}@${item.template.version}`,
      version: item.template.version,
    };

    const parsed = RuleSchema.safeParse(candidate);
    if (!parsed.success) continue;

    const eq = compareRuleEquivalence(parsed.data, [...baseRules, ...added]);
    if (eq.state === 'exact_equivalent') {
      skippedDuplicates += 1;
      continue;
    }

    added.push(parsed.data);
  }

  return {
    nextRules: [...baseRules, ...added],
    addedCount: added.length,
    skippedDuplicates,
  };
}
