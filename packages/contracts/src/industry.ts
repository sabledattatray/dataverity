import { z } from 'zod';
import { LogicalTypeSchema } from './dataset.js';
import { SemanticColumnCategorySchema } from './recommendations.js';
import {
  NullPolicySchema,
  QualityDimensionNameSchema,
  RuleOperatorSchema,
  RuleParamsSchema,
  RuleSeveritySchema,
} from './rules.js';

export const INDUSTRY_TEMPLATE_SCHEMA_VERSION = '1.0.0' as const;
export const MAPPING_METHODOLOGY_VERSION = '1.0.0' as const;

export const IndustryIdSchema = z.enum([
  'banking_nbfc',
  'logistics_supply_chain',
  'ecommerce_retail',
  'hr_payroll',
  'finance_accounting',
  'powerbi_mis',
]);
export type IndustryId = z.infer<typeof IndustryIdSchema>;

export const DatasetGrainSchema = z.enum([
  'one_row_per_customer',
  'one_row_per_loan',
  'one_row_per_transaction',
  'one_row_per_shipment',
  'one_row_per_shipment_event',
  'one_row_per_delivery_attempt',
  'one_row_per_order',
  'one_row_per_order_line',
  'one_row_per_product',
  'one_row_per_employee',
  'one_row_per_employee_date',
  'one_row_per_invoice',
  'one_row_per_invoice_line',
  'one_row_per_dimension_member',
  'one_row_per_fact_record',
]);
export type DatasetGrain = z.infer<typeof DatasetGrainSchema>;

export const IndustryFieldDefinitionSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  required: z.boolean().default(false),
  expectedTypes: z.array(LogicalTypeSchema).min(1),
  aliases: z.array(z.string().min(1)),
  semanticHints: z.array(SemanticColumnCategorySchema).default([]),
  description: z.string().min(1),
  exampleValues: z.array(z.string()).default([]),
  sensitive: z.boolean().default(false),
});
export type IndustryFieldDefinition = z.infer<typeof IndustryFieldDefinitionSchema>;

export const IndustryTemplateParamDefSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['number', 'string', 'string_array', 'boolean']),
  required: z.boolean().default(false),
  defaultValue: z.union([z.number(), z.string(), z.boolean(), z.array(z.string())]).optional(),
  description: z.string().min(1),
});
export type IndustryTemplateParamDef = z.infer<typeof IndustryTemplateParamDefSchema>;

export const TemplateKindSchema = z.enum([
  'executable_rule',
  'reconciliation_workflow',
  'schema_check',
  'profiling_advisory',
]);
export type TemplateKind = z.infer<typeof TemplateKindSchema>;

export const IndustryRuleTemplateSchema = z.object({
  templateId: z.string().min(1),
  packId: z.string().min(1),
  industry: IndustryIdSchema,
  datasetCategory: z.string().min(1),
  displayName: z.string().min(1),
  description: z.string().min(1),
  version: z.string().default('1.0.0'),
  templateKind: TemplateKindSchema.default('executable_rule'),
  supportedGrains: z.array(DatasetGrainSchema).min(1),
  requiresGrainConfirmation: z.boolean().default(false),
  requiredFields: z.array(z.string().min(1)),
  optionalFields: z.array(z.string().min(1)).default([]),
  operator: RuleOperatorSchema,
  defaultParams: RuleParamsSchema.default({}),
  paramDefs: z.array(IndustryTemplateParamDefSchema).default([]),
  expressionTemplate: z.string().optional(),
  suggestedSeverity: RuleSeveritySchema,
  suggestedNullPolicy: NullPolicySchema,
  dimension: QualityDimensionNameSchema,
  businessAssumptions: z.array(z.string()).min(1),
  confirmationRequired: z.boolean().default(true),
  confirmationPrompt: z.string().min(1),
  exampleValues: z.array(z.string()).default([]),
  documentationRef: z.string().default('/docs'),
  knownLimitations: z.array(z.string()).default([]),
  maturity: z.enum(['alpha', 'beta', 'stable']).default('alpha'),
});
export type IndustryRuleTemplate = z.infer<typeof IndustryRuleTemplateSchema>;

export const IndustryPackDefinitionSchema = z.object({
  schemaVersion: z.literal(INDUSTRY_TEMPLATE_SCHEMA_VERSION),
  packId: z.string().min(1),
  industry: IndustryIdSchema,
  industryLabel: z.string().min(1),
  datasetCategory: z.string().min(1),
  displayName: z.string().min(1),
  description: z.string().min(1),
  version: z.string().default('1.0.0'),
  defaultGrain: DatasetGrainSchema,
  supportedGrains: z.array(DatasetGrainSchema).min(1),
  fields: z.array(IndustryFieldDefinitionSchema).min(1),
  templates: z.array(IndustryRuleTemplateSchema).min(1),
});
export type IndustryPackDefinition = z.infer<typeof IndustryPackDefinitionSchema>;

export const MappingConfidenceSchema = z.enum([
  'exact_match',
  'strong_candidate',
  'possible_candidate',
  'ambiguous',
  'unmapped',
  'incompatible',
]);
export type MappingConfidence = z.infer<typeof MappingConfidenceSchema>;

export const FieldMappingSuggestionSchema = z.object({
  fieldKey: z.string().min(1),
  fieldLabel: z.string().min(1),
  required: z.boolean(),
  expectedTypes: z.array(LogicalTypeSchema),
  suggestedColumn: z.string().nullable(),
  observedType: LogicalTypeSchema.nullable(),
  confidence: MappingConfidenceSchema,
  reason: z.string().min(1),
  alternativeColumns: z.array(z.string()),
  requiresConfirmation: z.boolean(),
  confirmed: z.boolean(),
});
export type FieldMappingSuggestion = z.infer<typeof FieldMappingSuggestionSchema>;

export const TemplateCompatibilityStatusSchema = z.enum([
  'ready',
  'requires_mapping',
  'requires_business_configuration',
  'requires_grain_confirmation',
  'type_incompatible',
  'unsupported',
  'already_configured',
  'disabled_by_user',
]);
export type TemplateCompatibilityStatus = z.infer<typeof TemplateCompatibilityStatusSchema>;

export const EvaluatedIndustryTemplateSchema = z.object({
  template: IndustryRuleTemplateSchema,
  status: TemplateCompatibilityStatusSchema,
  reason: z.string().min(1),
  resolvedColumns: z.array(z.string()),
  resolvedParams: RuleParamsSchema,
});
export type EvaluatedIndustryTemplate = z.infer<typeof EvaluatedIndustryTemplateSchema>;

export const GrainSuggestionSchema = z.object({
  grain: DatasetGrainSchema,
  label: z.string().min(1),
  reason: z.string().min(1),
  requiresConfirmation: z.literal(true),
});
export type GrainSuggestion = z.infer<typeof GrainSuggestionSchema>;
