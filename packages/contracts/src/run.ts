import { z } from 'zod';
import { SamplingInfoSchema } from './profile.js';
import { QualityDimensionNameSchema, RuleOperatorSchema, RuleSeveritySchema } from './rules.js';

export const RunStatusSchema = z.enum(['PASS', 'FAIL', 'SKIPPED', 'ERROR', 'CANCELLED']);
export type RunStatus = z.infer<typeof RunStatusSchema>;

export const FailureSampleSchema = z.object({
  rowNumber: z.number().int().positive(), // 1-based data row index
  values: z.record(z.string(), z.string()),
  reason: z.string(),
});
export type FailureSample = z.infer<typeof FailureSampleSchema>;

export const RuleResultSchema = z.object({
  ruleId: z.string().min(1),
  ruleName: z.string().min(1),
  ruleVersion: z.string().min(1),
  operator: RuleOperatorSchema,
  severity: RuleSeveritySchema,
  dimension: QualityDimensionNameSchema,
  status: RunStatusSchema,
  evaluatedCount: z.number().int().nonnegative(),
  passedCount: z.number().int().nonnegative(),
  failedCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  failureRate: z.number().min(0).max(1).nullable(),
  durationMs: z.number().nonnegative(),
  reason: z.string(),
  failureSamples: z.array(FailureSampleSchema),
});
export type RuleResult = z.infer<typeof RuleResultSchema>;

export const RunSnapshotSchema = z.object({
  id: z.string().min(1),
  datasetId: z.string().min(1),
  datasetFingerprint: z.string().min(1),
  rulePackVersion: z.string().min(1),
  engineVersion: z.string().min(1),
  status: RunStatusSchema,
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
  durationMs: z.number().nonnegative(),
  sampling: SamplingInfoSchema,
  results: z.array(RuleResultSchema),
  distinctAffectedRows: z.number().int().nonnegative().optional(),
  totalViolationEvents: z.number().int().nonnegative().optional(),
  warnings: z.array(z.string()),
});
export type RunSnapshot = z.infer<typeof RunSnapshotSchema>;
