import { describe, expect, it } from 'vitest';
import {
  CONTRACT_SCHEMA_VERSION,
  ErrorCodeSchema,
  WorkerMessageSchema,
} from '../index.js';

describe('@datatrust/contracts baseline', () => {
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

    expect(() =>
      WorkerMessageSchema.parse({
        type: 'PROGRESS',
        jobId: '',
        phase: 'parsing',
      })
    ).toThrow();
  });
});
