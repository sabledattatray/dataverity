import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import { reconcileDatasets } from '../index.js';

describe('Reconciliation Engine — Exact Decimal & Conservation', () => {
  it('blocks ambiguous many-to-many keys by default and allows aggregate_sum policy', async () => {
    const src = await parseCsvText('id,amount\n001,10.10\n001,5.25\n002,20.00\n,99.00\n');
    const tgt = await parseCsvText('id,amount\n001,15.35\n003,30.00\n');

    const blocked = reconcileDatasets({
      sourceFingerprint: src.fingerprint,
      targetFingerprint: tgt.fingerprint,
      sourceSchema: src.schema,
      targetSchema: tgt.schema,
      sourceRows: src.rows,
      targetRows: tgt.rows,
      config: {
        sourceKeys: ['id'],
        targetKeys: ['id'],
        valueMappings: [{ sourceColumn: 'amount', targetColumn: 'amount', isNumericFinancial: true }],
        normalization: { trim: true, caseInsensitive: false, stripLeadingZeros: false },
        manyToManyPolicy: 'block',
        tolerance: { absolute: '0', relative: '0' },
        maxDiffExamples: 25,
      },
    });
    expect(blocked.status).toBe('BLOCKED_AMBIGUOUS_KEYS');
    expect(blocked.sourceDuplicateKeyCount).toBe(1);
    expect(blocked.sourceInvalidKeyCount).toBe(1);

    const agg = reconcileDatasets({
      sourceFingerprint: src.fingerprint,
      targetFingerprint: tgt.fingerprint,
      sourceSchema: src.schema,
      targetSchema: tgt.schema,
      sourceRows: src.rows,
      targetRows: tgt.rows,
      config: {
        sourceKeys: ['id'],
        targetKeys: ['id'],
        valueMappings: [{ sourceColumn: 'amount', targetColumn: 'amount', isNumericFinancial: true }],
        normalization: { trim: true, caseInsensitive: false, stripLeadingZeros: false },
        manyToManyPolicy: 'aggregate_sum',
        tolerance: { absolute: '0', relative: '0' },
        maxDiffExamples: 25,
      },
    });
    expect(agg.status).toBe('COMPLETED');
    expect(agg.matchedEqualCount).toBe(1); // 001: 10.10 + 5.25 === 15.35 exact decimal!
    expect(agg.sourceOnlyCount).toBe(1); // 002
    expect(agg.targetOnlyCount).toBe(1); // 003
    expect(agg.sourceInvalidKeyCount).toBe(1);
  });

  it('conserves counts on 1-to-1 reconciliation and applies exact decimal tolerances', async () => {
    const src = await parseCsvText('k,val\nA,100.00\nB,-50.00\nC,10.00\n');
    const tgt = await parseCsvText('k,val\nA,100.01\nB,-50.00\nD,5.00\n');

    const res = reconcileDatasets({
      sourceFingerprint: src.fingerprint,
      targetFingerprint: tgt.fingerprint,
      sourceSchema: src.schema,
      targetSchema: tgt.schema,
      sourceRows: src.rows,
      targetRows: tgt.rows,
      config: {
        sourceKeys: ['k'],
        targetKeys: ['k'],
        valueMappings: [{ sourceColumn: 'val', targetColumn: 'val', isNumericFinancial: true }],
        normalization: { trim: true, caseInsensitive: false, stripLeadingZeros: false },
        manyToManyPolicy: 'block',
        tolerance: { absolute: '0.01', relative: '0' },
        maxDiffExamples: 25,
      },
    });

    expect(res.status).toBe('COMPLETED');
    expect(res.matchedEqualCount).toBe(2); // A within 0.01, B exact -50.00
    expect(res.sourceOnlyCount).toBe(1);
    expect(res.targetOnlyCount).toBe(1);

    // Conservation on both sides
    expect(
      res.matchedEqualCount +
        res.matchedDifferentCount +
        res.sourceOnlyCount +
        res.sourceAmbiguousCount +
        res.sourceInvalidKeyCount
    ).toBe(res.sourceTotalRows);

    expect(
      res.matchedEqualCount +
        res.matchedDifferentCount +
        res.targetOnlyCount +
        res.targetAmbiguousCount +
        res.targetInvalidKeyCount
    ).toBe(res.targetTotalRows);
  });
});
