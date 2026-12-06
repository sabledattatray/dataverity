import { describe, expect, it } from 'vitest';
import {
  CONTRACT_SCHEMA_VERSION,
  DatasetSchema,
  ErrorCodeSchema,
  ProfileSchema,
  WorkerMessageSchema,
} from '../index.js';

describe('@dataverity/contracts', () => {
  it('exposes semantic contract schema version', () => {
    expect(CONTRACT_SCHEMA_VERSION).toBe('1.0.0');
  });

  it('validates all canonical PRD error codes', () => {
    const codes = [
      'INVALID_FORMAT',
      'RESOURCE_LIMIT',
      'SCHEMA_MISMATCH',
      'CANCELLED',
      'STORAGE_QUOTA',
      'UNSUPPORTED_BROWSER',
      'RULE_ERROR',
    ] as const;

    for (const code of codes) {
      expect(ErrorCodeSchema.parse(code)).toBe(code);
    }
    expect(() => ErrorCodeSchema.parse('UNKNOWN_CODE')).toThrow();
  });

  it('validates Dataset and Profile contracts', () => {
    const dataset = DatasetSchema.parse({
      id: 'ds-1',
      name: 'retail_orders',
      format: 'csv',
      schema: [
        {
          id: 'col-1',
          originalName: 'order_id',
          name: 'order_id',
          logicalType: 'string',
          inferredType: 'string',
          nullable: false,
          confidence: 1,
          warnings: [],
        },
      ],
      fingerprint: 'sha256:abc123',
      acceptedCount: 10,
      rejectedCount: 0,
      rejectedSamples: [],
      importConfig: {
        format: 'csv',
        hasHeader: true,
        encoding: 'utf-8',
        nullTokens: ['', 'NULL'],
        trimWhitespace: false,
      },
      createdAt: '2026-12-04T00:00:00.000Z',
      persistenceMode: 'ephemeral',
      isSyntheticDemo: true,
    });
    expect(dataset.format).toBe('csv');

    const profile = ProfileSchema.parse({
      datasetId: 'ds-1',
      engineVersion: '0.1.0',
      sampling: {
        exactness: 'EXACT',
        totalRows: 10,
        sampleSize: 10,
        method: 'full_scan',
        estimator: 'exact_in_memory',
        limitations: 'None; full dataset evaluated.',
      },
      rowCount: 10,
      columnCount: 1,
      acceptedCount: 10,
      rejectedCount: 0,
      totalNullCells: 0,
      duplicateRowGroups: 0,
      excessDuplicateRows: 0,
      durationMs: 2.5,
      columns: [
        {
          columnId: 'col-1',
          columnName: 'order_id',
          logicalType: 'string',
          rowCount: 10,
          nullCount: 0,
          blankCount: 0,
          nonNullCount: 10,
          distinctCount: 10,
          uniquenessRatio: 1,
          topValues: [{ value: 'ORD-001', count: 1, ratio: 0.1 }],
          min: 'ORD-001',
          max: 'ORD-010',
          mean: null,
          median: null,
          stddevSample: null,
          stddevPopulation: null,
          p25: null,
          p75: null,
          histogram: [],
          minLength: 7,
          maxLength: 7,
          invalidConversionCount: 0,
          warnings: [],
        },
      ],
      warnings: [],
      createdAt: '2026-12-04T00:00:00.000Z',
    });
    expect(profile.sampling.exactness).toBe('EXACT');
  });

  it('validates discriminated worker protocol messages', () => {
    const start = WorkerMessageSchema.parse({
      type: 'START',
      jobId: 'job-001',
      operation: 'PROFILE',
      config: { seed: 42 },
    });
    expect(start.type).toBe('START');

    const error = WorkerMessageSchema.parse({
      type: 'ERROR',
      jobId: 'job-001',
      code: 'RESOURCE_LIMIT',
      safeMessage: 'File exceeds configured 100 MB budget.',
    });
    expect(error.type).toBe('ERROR');
  });
});
