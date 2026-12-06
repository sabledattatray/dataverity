import { z } from 'zod';

export const CONTRACT_SCHEMA_VERSION = '1.0.0' as const;

export const ErrorCodeSchema = z.enum([
  'INVALID_FORMAT',
  'RESOURCE_LIMIT',
  'SCHEMA_MISMATCH',
  'CANCELLED',
  'STORAGE_QUOTA',
  'UNSUPPORTED_BROWSER',
  'RULE_ERROR',
]);

export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const FileFormatSchema = z.enum([
  'csv',
  'tsv',
  'xlsx',
  'json',
  'ndjson',
  'parquet',
]);

export type FileFormat = z.infer<typeof FileFormatSchema>;

export const LogicalTypeSchema = z.enum([
  'string',
  'integer',
  'decimal',
  'boolean',
  'date',
  'datetime',
  'null',
  'mixed',
]);

export type LogicalType = z.infer<typeof LogicalTypeSchema>;

export const PersistenceModeSchema = z.enum(['ephemeral', 'opfs']);
export type PersistenceMode = z.infer<typeof PersistenceModeSchema>;

export const ColumnSchema = z.object({
  id: z.string().min(1),
  originalName: z.string(),
  name: z.string().min(1),
  logicalType: LogicalTypeSchema,
  inferredType: LogicalTypeSchema,
  nullable: z.boolean(),
  confidence: z.number().min(0).max(1),
  inspectedCount: z.number().int().nonnegative().optional(),
  matchedCount: z.number().int().nonnegative().optional(),
  conflictCount: z.number().int().nonnegative().optional(),
  inferenceScope: z.enum(['full', 'sample']).optional(),
  warnings: z.array(z.string()),
  precision: z.number().int().positive().optional(),
  scale: z.number().int().nonnegative().optional(),
  timezone: z.string().optional(),
});

export type Column = z.infer<typeof ColumnSchema>;

export const ImportConfigSchema = z.object({
  format: FileFormatSchema,
  delimiter: z.string().min(1).max(4).optional(),
  quoteChar: z.string().length(1).optional(),
  escapeChar: z.string().length(1).optional(),
  hasHeader: z.boolean().default(true),
  encoding: z.string().default('utf-8'),
  nullTokens: z.array(z.string()).default(['', 'NULL', 'null', 'NA', 'N/A', 'NaN']),
  trimWhitespace: z.boolean().default(false),
  maxRows: z.number().int().positive().optional(),
  maxBytes: z.number().int().positive().optional(),
});

export type ImportConfig = z.infer<typeof ImportConfigSchema>;

export const RejectedRowRefSchema = z.object({
  sourceRowNumber: z.number().int().positive(),
  reason: z.string().min(1),
  rawPreview: z.string().max(256),
});

export type RejectedRowRef = z.infer<typeof RejectedRowRefSchema>;

export const DatasetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  format: FileFormatSchema,
  schema: z.array(ColumnSchema),
  fingerprint: z.string().min(1),
  acceptedCount: z.number().int().nonnegative(),
  rejectedCount: z.number().int().nonnegative(),
  rejectedSamples: z.array(RejectedRowRefSchema),
  importConfig: ImportConfigSchema,
  createdAt: z.string().datetime(),
  persistenceMode: PersistenceModeSchema,
  isSyntheticDemo: z.boolean().default(false),
});

export type Dataset = z.infer<typeof DatasetSchema>;
