import { z } from 'zod';

export const ManyToManyPolicySchema = z.enum(['block', 'aggregate_sum', 'first_occurrence']);
export type ManyToManyPolicy = z.infer<typeof ManyToManyPolicySchema>;

export const KeyNormalizationSchema = z.object({
  trim: z.boolean().default(true),
  caseInsensitive: z.boolean().default(false),
  stripLeadingZeros: z.boolean().default(false),
});
export type KeyNormalization = z.infer<typeof KeyNormalizationSchema>;

export const DecimalToleranceSchema = z.object({
  absolute: z.string().default('0'),
  relative: z.string().default('0'), // e.g. "0.01" for 1%
});
export type DecimalTolerance = z.infer<typeof DecimalToleranceSchema>;

export const ColumnMappingSchema = z.object({
  sourceColumn: z.string().min(1),
  targetColumn: z.string().min(1),
  isNumericFinancial: z.boolean().default(false),
});
export type ColumnMapping = z.infer<typeof ColumnMappingSchema>;

export const ReconcileConfigSchema = z.object({
  sourceKeys: z.array(z.string().min(1)).min(1),
  targetKeys: z.array(z.string().min(1)).min(1),
  valueMappings: z.array(ColumnMappingSchema).default([]),
  normalization: KeyNormalizationSchema.default({
    trim: true,
    caseInsensitive: false,
    stripLeadingZeros: false,
  }),
  manyToManyPolicy: ManyToManyPolicySchema.default('block'),
  tolerance: DecimalToleranceSchema.default({ absolute: '0', relative: '0' }),
  maxDiffExamples: z.number().int().positive().default(50),
});
export type ReconcileConfig = z.infer<typeof ReconcileConfigSchema>;

export const ReconcileDiffExampleSchema = z.object({
  category: z.enum([
    'matched_different',
    'source_only',
    'target_only',
    'ambiguous',
    'invalid_key',
  ]),
  key: z.string(),
  sourceRowNumber: z.number().int().positive().optional(),
  targetRowNumber: z.number().int().positive().optional(),
  column: z.string().optional(),
  sourceRaw: z.string().optional(),
  targetRaw: z.string().optional(),
  reason: z.string(),
});
export type ReconcileDiffExample = z.infer<typeof ReconcileDiffExampleSchema>;

export const AggregateDiffSchema = z.object({
  sourceColumn: z.string(),
  targetColumn: z.string(),
  sourceSum: z.string(),
  targetSum: z.string(),
  difference: z.string(),
});
export type AggregateDiff = z.infer<typeof AggregateDiffSchema>;

export const ReconcileResultSchema = z.object({
  status: z.enum(['COMPLETED', 'BLOCKED_AMBIGUOUS_KEYS']),
  sourceFingerprint: z.string(),
  targetFingerprint: z.string(),
  sourceTotalRows: z.number().int().nonnegative(),
  targetTotalRows: z.number().int().nonnegative(),
  sourceDuplicateKeyCount: z.number().int().nonnegative(),
  targetDuplicateKeyCount: z.number().int().nonnegative(),
  matchedEqualCount: z.number().int().nonnegative(),
  matchedDifferentCount: z.number().int().nonnegative(),
  sourceOnlyCount: z.number().int().nonnegative(),
  targetOnlyCount: z.number().int().nonnegative(),
  sourceAmbiguousCount: z.number().int().nonnegative(),
  targetAmbiguousCount: z.number().int().nonnegative(),
  sourceInvalidKeyCount: z.number().int().nonnegative(),
  targetInvalidKeyCount: z.number().int().nonnegative(),
  aggregateDiffs: z.array(AggregateDiffSchema),
  examples: z.array(ReconcileDiffExampleSchema),
  warnings: z.array(z.string()),
  durationMs: z.number().nonnegative(),
});
export type ReconcileResult = z.infer<typeof ReconcileResultSchema>;
