import { z } from 'zod';
import { ProfileSchema } from './profile.js';
import { ReconcileResultSchema } from './reconcile.js';
import { RunSnapshotSchema } from './run.js';
import { QualityScorecardSchema } from './scoring.js';

export const REPORT_SCHEMA_VERSION = '1.0.0' as const;

export const RedactionConfigSchema = z.object({
  maskSampleValues: z.boolean().default(true),
});
export type RedactionConfig = z.infer<typeof RedactionConfigSchema>;

export const ReportModelSchema = z.object({
  id: z.string().min(1),
  reportVersion: z.literal(REPORT_SCHEMA_VERSION),
  createdAt: z.string().datetime(),
  appVersion: z.string().min(1),
  engineVersion: z.string().min(1),
  datasetName: z.string().min(1),
  datasetFingerprint: z.string().min(1),
  profile: ProfileSchema,
  runSnapshot: RunSnapshotSchema.optional(),
  scorecard: QualityScorecardSchema.optional(),
  reconciliation: ReconcileResultSchema.optional(),
  redactionConfig: RedactionConfigSchema.default({ maskSampleValues: true }),
  limitationsNote: z.string(),
});

export type ReportModel = z.infer<typeof ReportModelSchema>;
