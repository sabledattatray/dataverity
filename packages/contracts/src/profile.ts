import { z } from 'zod';
import { LogicalTypeSchema } from './dataset.js';

export const ExactnessSchema = z.enum(['EXACT', 'SAMPLED']);
export type Exactness = z.infer<typeof ExactnessSchema>;

export const SamplingInfoSchema = z.object({
  exactness: ExactnessSchema,
  totalRows: z.number().int().nonnegative(),
  sampleSize: z.number().int().nonnegative(),
  seed: z.number().int().optional(),
  method: z.enum(['full_scan', 'reservoir_seeded']),
  estimator: z.string().min(1),
  limitations: z.string().min(1),
});

export type SamplingInfo = z.infer<typeof SamplingInfoSchema>;

export const TopValueSchema = z.object({
  value: z.string(),
  count: z.number().int().nonnegative(),
  ratio: z.number().min(0).max(1),
});

export type TopValue = z.infer<typeof TopValueSchema>;

export const HistogramBinSchema = z.object({
  label: z.string(),
  min: z.number(),
  max: z.number(),
  count: z.number().int().nonnegative(),
});

export type HistogramBin = z.infer<typeof HistogramBinSchema>;

export const BooleanSummarySchema = z.object({
  trueCount: z.number().int().nonnegative(),
  falseCount: z.number().int().nonnegative(),
  invalidCount: z.number().int().nonnegative(),
});
export type BooleanSummary = z.infer<typeof BooleanSummarySchema>;

export const CardinalityClassSchema = z.enum([
  'constant',
  'low',
  'medium',
  'high',
  'unique_identifier',
]);
export type CardinalityClass = z.infer<typeof CardinalityClassSchema>;

export const ColumnProfileSchema = z.object({
  columnId: z.string().min(1),
  columnName: z.string().min(1),
  logicalType: LogicalTypeSchema,
  rowCount: z.number().int().nonnegative(),
  nullCount: z.number().int().nonnegative(),
  blankCount: z.number().int().nonnegative(),
  nonNullCount: z.number().int().nonnegative(),
  distinctCount: z.number().int().nonnegative(),
  uniquenessRatio: z.number().min(0).max(1).nullable(),
  topValues: z.array(TopValueSchema),
  min: z.string().nullable(),
  max: z.string().nullable(),
  mean: z.number().nullable(),
  median: z.number().nullable(),
  stddevSample: z.number().nullable(),
  stddevPopulation: z.number().nullable(),
  p25: z.number().nullable(),
  p75: z.number().nullable(),
  histogram: z.array(HistogramBinSchema),
  minLength: z.number().int().nonnegative().nullable(),
  maxLength: z.number().int().nonnegative().nullable(),
  invalidConversionCount: z.number().int().nonnegative(),
  booleanSummary: BooleanSummarySchema.optional(),
  cardinalityClass: CardinalityClassSchema.optional(),
  isCandidateKey: z.boolean().optional(),
  candidateKeyNote: z.string().optional(),
  warnings: z.array(z.string()),
});

export type ColumnProfile = z.infer<typeof ColumnProfileSchema>;

export const ProfilingModeSchema = z.enum(['auto', 'exact', 'sampled', 'targeted']);
export type ProfilingMode = z.infer<typeof ProfilingModeSchema>;

export const ProfileSchema = z.object({
  datasetId: z.string().min(1),
  engineVersion: z.string().min(1),
  sampling: SamplingInfoSchema,
  profilingMode: ProfilingModeSchema.optional(),
  requestedMode: ProfilingModeSchema.optional(),
  requestedSampleLimit: z.number().int().positive().nullable().optional(),
  coverageRatio: z.number().min(0).max(1).optional(),
  effectiveRowsPerSec: z.number().nonnegative().optional(),
  effectiveCellsPerSec: z.number().nonnegative().optional(),
  rowCount: z.number().int().nonnegative(),
  columnCount: z.number().int().nonnegative(),
  acceptedCount: z.number().int().nonnegative(),
  rejectedCount: z.number().int().nonnegative(),
  totalNullCells: z.number().int().nonnegative(),
  totalBlankCells: z.number().int().nonnegative().optional(),
  totalInvalidCells: z.number().int().nonnegative().optional(),
  candidateKeyCount: z.number().int().nonnegative().optional(),
  constantColumnCount: z.number().int().nonnegative().optional(),
  completenessPercent: z.number().min(0).max(100).nullable().optional(),
  duplicateRowGroups: z.number().int().nonnegative(),
  excessDuplicateRows: z.number().int().nonnegative(),
  durationMs: z.number().nonnegative(),
  columns: z.array(ColumnProfileSchema),
  warnings: z.array(z.string()),
  createdAt: z.string().datetime(),
});

export type Profile = z.infer<typeof ProfileSchema>;
