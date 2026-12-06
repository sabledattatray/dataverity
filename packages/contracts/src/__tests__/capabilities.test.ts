import { describe, expect, it } from 'vitest';
import {
  APP_VERSION,
  DATAVERITY_CAPABILITIES,
  FileFormatSchema,
  RuleOperatorSchema,
  SCORE_FORMULA_VERSION,
} from '../index.js';

describe('DATAVERITY_CAPABILITIES registry', () => {
  it('matches contract schemas, formula version, and resource thresholds', () => {
    expect(APP_VERSION).toMatch(/^0\.\d+\.\d+-alpha\.\d+$/);
    expect(DATAVERITY_CAPABILITIES.appVersion).toBe(APP_VERSION);
    expect(DATAVERITY_CAPABILITIES.scoringFormulaVersion).toBe(SCORE_FORMULA_VERSION);
    expect(DATAVERITY_CAPABILITIES.validationOperators.count).toBe(RuleOperatorSchema.options.length);
    expect(DATAVERITY_CAPABILITIES.validationOperators.count).toBe(17);
    expect(DATAVERITY_CAPABILITIES.supportedFormats.count).toBe(FileFormatSchema.options.length);
    expect(DATAVERITY_CAPABILITIES.supportedFormats.count).toBe(6);
    expect(DATAVERITY_CAPABILITIES.processingModes.exactThresholdRows).toBe(100_000);
  });
});
