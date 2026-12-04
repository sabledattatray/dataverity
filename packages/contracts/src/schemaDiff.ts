import { z } from 'zod';
import { ColumnSchema, LogicalTypeSchema } from './dataset.js';

export const SchemaBaselineSchema = z.object({
  id: z.string().min(1),
  datasetName: z.string().min(1),
  version: z.string().default('1.0.0'),
  createdAt: z.string().datetime(),
  columns: z.array(ColumnSchema),
});
export type SchemaBaseline = z.infer<typeof SchemaBaselineSchema>;

export const SchemaChangeKindSchema = z.enum([
  'added',
  'removed',
  'type_changed',
  'nullability_changed',
  'reordered',
  'rename_suggestion',
]);
export type SchemaChangeKind = z.infer<typeof SchemaChangeKindSchema>;

export const SchemaChangeSchema = z.object({
  kind: SchemaChangeKindSchema,
  columnName: z.string().min(1),
  suggestedFromColumn: z.string().optional(),
  beforeType: LogicalTypeSchema.optional(),
  afterType: LogicalTypeSchema.optional(),
  beforeNullable: z.boolean().optional(),
  afterNullable: z.boolean().optional(),
  compatibility: z.enum(['breaking', 'widening', 'narrowing', 'non_breaking', 'advisory']),
  impactedRuleIds: z.array(z.string()),
  recommendedAction: z.string(),
});
export type SchemaChange = z.infer<typeof SchemaChangeSchema>;

export const SchemaDiffResultSchema = z.object({
  baselineId: z.string(),
  breakingCount: z.number().int().nonnegative(),
  nonBreakingCount: z.number().int().nonnegative(),
  changes: z.array(SchemaChangeSchema),
  hasDrift: z.boolean(),
});
export type SchemaDiffResult = z.infer<typeof SchemaDiffResultSchema>;
