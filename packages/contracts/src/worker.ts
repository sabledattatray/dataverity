import { z } from 'zod';
import { ErrorCodeSchema } from './dataset.js';

export const WorkerOperationSchema = z.enum([
  'INGEST',
  'PROFILE',
  'RUN_RULES',
  'RECONCILE',
  'SCHEMA_DIFF',
  'RECOMMEND_RULES',
]);

export type WorkerOperation = z.infer<typeof WorkerOperationSchema>;

export const WorkerStartMessageSchema = z.object({
  type: z.literal('START'),
  jobId: z.string().min(1),
  operation: WorkerOperationSchema,
  config: z.record(z.string(), z.unknown()),
});

export const WorkerProgressMessageSchema = z.object({
  type: z.literal('PROGRESS'),
  jobId: z.string().min(1),
  phase: z.string().min(1),
  completed: z.number().nonnegative().optional(),
  total: z.number().positive().optional(),
});

export const WorkerResultMessageSchema = z.object({
  type: z.literal('RESULT'),
  jobId: z.string().min(1),
  result: z.unknown(),
});

export const WorkerErrorMessageSchema = z.object({
  type: z.literal('ERROR'),
  jobId: z.string().min(1),
  code: ErrorCodeSchema,
  safeMessage: z.string().min(1),
});

export const WorkerCancelMessageSchema = z.object({
  type: z.literal('CANCEL'),
  jobId: z.string().min(1),
});

export const WorkerMessageSchema = z.discriminatedUnion('type', [
  WorkerStartMessageSchema,
  WorkerProgressMessageSchema,
  WorkerResultMessageSchema,
  WorkerErrorMessageSchema,
  WorkerCancelMessageSchema,
]);

export type WorkerMessage = z.infer<typeof WorkerMessageSchema>;
