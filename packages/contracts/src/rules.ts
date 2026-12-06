import { z } from 'zod';
import { LogicalTypeSchema } from './dataset.js';

export const RuleSeveritySchema = z.enum(['info', 'warning', 'error', 'critical']);
export type RuleSeverity = z.infer<typeof RuleSeveritySchema>;

export const NullPolicySchema = z.enum(['fail_on_null', 'ignore_null', 'pass_on_null']);
export type NullPolicy = z.infer<typeof NullPolicySchema>;

export const QualityDimensionNameSchema = z.enum([
  'completeness',
  'validity',
  'uniqueness',
  'consistency',
  'freshness',
  'accuracy',
]);
export type QualityDimensionName = z.infer<typeof QualityDimensionNameSchema>;

export const RuleThresholdSchema = z.object({
  maxFailureCount: z.number().int().nonnegative().optional(),
  maxFailureRate: z.number().min(0).max(1).optional(),
});
export type RuleThreshold = z.infer<typeof RuleThresholdSchema>;

export const RuleOperatorSchema = z.enum([
  'not_null',
  'not_blank',
  'unique_key',
  'accepted_values',
  'numeric_range',
  'date_range',
  'regex',
  'type_check',
  'length_range',
  'cross_column_comparison',
  'cross_column_expression',
  'functional_dependency',
  'conditional_required',
  'row_count_bounds',
  'duplicate_rows',
  'foreign_key',
  'aggregate_reconciliation',
]);
export type RuleOperator = z.infer<typeof RuleOperatorSchema>;

export const ComparisonOpSchema = z.enum(['eq', 'neq', 'lt', 'lte', 'gt', 'gte']);
export type ComparisonOp = z.infer<typeof ComparisonOpSchema>;

export const RuleParamsSchema = z.object({
  values: z.array(z.string()).optional(),
  caseSensitive: z.boolean().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  minDate: z.string().optional(),
  maxDate: z.string().optional(),
  pattern: z.string().optional(),
  targetType: LogicalTypeSchema.optional(),
  minLength: z.number().int().nonnegative().optional(),
  maxLength: z.number().int().nonnegative().optional(),
  comparisonOp: ComparisonOpSchema.optional(),
  otherColumn: z.string().optional(),
  whenColumn: z.string().optional(),
  whenEquals: z.string().optional(),
  maxDuplicateGroups: z.number().int().nonnegative().optional(),
  referenceValues: z.array(z.string()).optional(),
  aggregateFn: z.enum(['sum', 'count', 'avg']).optional(),
  expectedAggregate: z.string().optional(), // decimal string for exactness
  tolerance: z.string().optional(), // decimal string
  expression: z.string().optional(), // safe AST cross-column expression
  determinantColumns: z.array(z.string()).optional(),
  dependentColumn: z.string().optional(),
});
export type RuleParams = z.infer<typeof RuleParamsSchema>;

export const RuleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  dimension: QualityDimensionNameSchema.optional(),
  columns: z.array(z.string().min(1)),
  operator: RuleOperatorSchema,
  params: RuleParamsSchema.default({}),
  severity: RuleSeveritySchema.default('error'),
  nullPolicy: NullPolicySchema.default('fail_on_null'),
  enabled: z.boolean().default(true),
  threshold: RuleThresholdSchema.default({ maxFailureCount: 0 }),
  owner: z.string().optional(),
  version: z.string().default('1.0.0'),
});
export type Rule = z.infer<typeof RuleSchema>;

export const RulePackSchema = z.object({
  schemaVersion: z.literal('1.0.0'),
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  version: z.string().default('1.0.0'),
  isSyntheticStarter: z.boolean().default(false),
  rules: z.array(RuleSchema),
});
export type RulePack = z.infer<typeof RulePackSchema>;
