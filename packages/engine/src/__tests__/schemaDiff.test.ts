import { describe, expect, it } from 'vitest';
import type { Column, Rule, SchemaBaseline } from '@dataverity/contracts';
import { diffSchema } from '../index.js';

const mkCol = (name: string, logicalType: Column['logicalType'], nullable = false): Column => ({
  id: name,
  originalName: name,
  name,
  logicalType,
  inferredType: logicalType,
  nullable,
  confidence: 1,
  warnings: [],
});

describe('Schema Contract Diff Engine', () => {
  it('detects added, removed, type widening/narrowing, reorder, rename suggestion, and impacted rules', () => {
    const baseline: SchemaBaseline = {
      id: 'base-1',
      datasetName: 'orders',
      version: '1.0.0',
      createdAt: '2026-12-04T00:00:00.000Z',
      columns: [
        mkCol('order_id', 'string', false),
        mkCol('qty', 'integer', false),
        mkCol('old_code', 'string', true),
      ],
    };

    const current: Column[] = [
      mkCol('qty', 'decimal', false), // reordered + widened
      mkCol('order_id', 'string', true), // reordered + became nullable (breaking)
      mkCol('new_code', 'string', true), // added + advisory rename from old_code
    ];

    const rules: Rule[] = [
      {
        id: 'rule-oid',
        name: 'Order ID',
        description: '',
        columns: ['order_id'],
        operator: 'not_null',
        params: {},
        severity: 'critical',
        nullPolicy: 'fail_on_null',
        enabled: true,
        threshold: { maxFailureCount: 0 },
        version: '1.0.0',
      },
    ];

    const diff = diffSchema(baseline, current, rules);
    expect(diff.hasDrift).toBe(true);
    expect(diff.breakingCount).toBe(2); // old_code removed + order_id became nullable
    expect(diff.changes.some((c) => c.kind === 'type_changed' && c.compatibility === 'widening')).toBe(true);
    expect(diff.changes.some((c) => c.kind === 'rename_suggestion' && c.suggestedFromColumn === 'old_code')).toBe(true);
    expect(
      diff.changes.find((c) => c.kind === 'nullability_changed')?.impactedRuleIds
    ).toEqual(['rule-oid']);
  });
});
