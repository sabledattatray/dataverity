import { z } from 'zod';
import { QualityDimensionNameSchema } from './rules.js';

export const SCORE_FORMULA_VERSION = '1.0.0' as const;

export const DimensionScoreSchema = z.object({
  dimension: QualityDimensionNameSchema,
  numerator: z.number().nonnegative(),
  denominator: z.number().nonnegative(),
  score: z.number().min(0).max(100).nullable(), // null => N/A when denominator is 0
  weight: z.number().min(0),
  assessed: z.boolean(),
  exclusionNotes: z.string(),
  nullPolicySummary: z.string(),
});
export type DimensionScore = z.infer<typeof DimensionScoreSchema>;

export const SeverityCountsSchema = z.object({
  info: z.number().int().nonnegative(),
  warning: z.number().int().nonnegative(),
  error: z.number().int().nonnegative(),
  critical: z.number().int().nonnegative(),
});
export type SeverityCounts = z.infer<typeof SeverityCountsSchema>;

export const QualityScorecardSchema = z.object({
  formulaVersion: z.literal(SCORE_FORMULA_VERSION),
  dimensions: z.array(DimensionScoreSchema),
  compositeScore: z.number().min(0).max(100).nullable(),
  assessedDimensions: z.number().int().nonnegative(),
  totalDimensions: z.number().int().positive(),
  coverageRatio: z.number().min(0).max(1),
  missingDimensions: z.array(QualityDimensionNameSchema),
  failedSeverityCounts: SeverityCountsSchema,
  releaseBlocked: z.boolean(),
  methodologyNote: z.string(),
});
export type QualityScorecard = z.infer<typeof QualityScorecardSchema>;
