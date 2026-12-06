import Decimal from 'decimal.js';
import type {
  AggregateDiff,
  Column,
  KeyNormalization,
  ReconcileConfig,
  ReconcileDiffExample,
  ReconcileResult,
} from '@dataverity/contracts';

function normalizeKeyPart(raw: string, norm: KeyNormalization): string {
  let v = norm.trim ? raw.trim() : raw;
  if (norm.caseInsensitive) v = v.toLowerCase();
  if (norm.stripLeadingZeros && /^0+\d+$/.test(v)) {
    v = v.replace(/^0+/, '');
  }
  return v;
}

function isNullish(raw: string, nullSet: Set<string>): boolean {
  const t = raw.trim();
  return nullSet.has(raw) || (t !== '' && nullSet.has(t));
}

function withinTolerance(
  aRaw: string,
  bRaw: string,
  absTol: Decimal,
  relTol: Decimal,
  isNumeric: boolean
): { equal: boolean; reason: string } {
  if (!isNumeric) {
    const equal = aRaw === bRaw;
    return { equal, reason: equal ? 'Exact match' : `String mismatch: "${aRaw}" vs "${bRaw}"` };
  }
  try {
    const a = new Decimal(aRaw.trim());
    const b = new Decimal(bRaw.trim());
    const diff = a.minus(b).abs();
    if (diff.lte(absTol)) {
      return { equal: true, reason: 'Within absolute tolerance' };
    }
    const denom = a.abs().gt(b.abs()) ? a.abs() : b.abs();
    if (!denom.isZero() && diff.div(denom).lte(relTol)) {
      return { equal: true, reason: 'Within relative tolerance' };
    }
    return {
      equal: false,
      reason: `Decimal difference ${diff.toString()} exceeds tolerance (abs=${absTol.toString()}, rel=${relTol.toString()})`,
    };
  } catch {
    const equal = aRaw === bRaw;
    return { equal, reason: equal ? 'Exact match' : `Non-numeric mismatch: "${aRaw}" vs "${bRaw}"` };
  }
}

export interface ReconcileInput {
  sourceFingerprint: string;
  targetFingerprint: string;
  sourceSchema: Column[];
  targetSchema: Column[];
  sourceRows: string[][];
  targetRows: string[][];
  config: ReconcileConfig;
  nullTokens?: string[];
}

interface IndexedRow {
  rowNumber: number; // 1-based
  row: string[];
}

export function reconcileDatasets(input: ReconcileInput): ReconcileResult {
  const start = performance.now();
  const { config } = input;
  const nullSet = new Set(input.nullTokens ?? ['', 'NULL', 'null', 'NA', 'N/A', 'NaN']);
  const maxExamples = config.maxDiffExamples ?? 50;

  const srcColMap = new Map<string, number>();
  input.sourceSchema.forEach((c, i) => srcColMap.set(c.name, i));
  const tgtColMap = new Map<string, number>();
  input.targetSchema.forEach((c, i) => tgtColMap.set(c.name, i));

  const srcKeyIdxs = config.sourceKeys.map((k) => {
    const idx = srcColMap.get(k);
    if (idx === undefined) throw new Error(`SCHEMA_MISMATCH: Source key "${k}" not found.`);
    return idx;
  });
  const tgtKeyIdxs = config.targetKeys.map((k) => {
    const idx = tgtColMap.get(k);
    if (idx === undefined) throw new Error(`SCHEMA_MISMATCH: Target key "${k}" not found.`);
    return idx;
  });

  const mappings = config.valueMappings.map((m) => {
    const sIdx = srcColMap.get(m.sourceColumn);
    const tIdx = tgtColMap.get(m.targetColumn);
    if (sIdx === undefined) throw new Error(`SCHEMA_MISMATCH: Source column "${m.sourceColumn}" not found.`);
    if (tIdx === undefined) throw new Error(`SCHEMA_MISMATCH: Target column "${m.targetColumn}" not found.`);
    return { ...m, sIdx, tIdx };
  });

  const absTol = new Decimal(config.tolerance.absolute || '0');
  const relTol = new Decimal(config.tolerance.relative || '0');

  const examples: ReconcileDiffExample[] = [];
  const warnings: string[] = [];

  const indexSide = (rows: string[][], keyIdxs: number[]) => {
    const map = new Map<string, IndexedRow[]>();
    let invalidKeyCount = 0;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      const rawParts = keyIdxs.map((idx) => row[idx] ?? '');
      if (rawParts.some((p) => isNullish(p, nullSet))) {
        invalidKeyCount++;
        if (examples.length < maxExamples) {
          examples.push({
            category: 'invalid_key',
            key: JSON.stringify(rawParts),
            sourceRowNumber: i + 1,
            reason: 'Null or empty key component.',
          });
        }
        continue;
      }
      const normParts = rawParts.map((p) => normalizeKeyPart(p, config.normalization));
      const key = JSON.stringify(normParts);
      const list = map.get(key) ?? [];
      list.push({ rowNumber: i + 1, row });
      map.set(key, list);
    }
    return { map, invalidKeyCount };
  };

  const srcIdx = indexSide(input.sourceRows, srcKeyIdxs);
  const tgtIdx = indexSide(input.targetRows, tgtKeyIdxs);

  let sourceDuplicateKeyCount = 0;
  let targetDuplicateKeyCount = 0;
  for (const [k, list] of srcIdx.map.entries()) {
    if (list.length > 1) {
      sourceDuplicateKeyCount++;
      if (config.manyToManyPolicy === 'block' && examples.length < maxExamples) {
        examples.push({
          category: 'ambiguous',
          key: k,
          sourceRowNumber: list[0]!.rowNumber,
          reason: `Source key appears ${list.length} times.`,
        });
      }
    }
  }
  for (const [k, list] of tgtIdx.map.entries()) {
    if (list.length > 1) {
      targetDuplicateKeyCount++;
      if (config.manyToManyPolicy === 'block' && examples.length < maxExamples) {
        examples.push({
          category: 'ambiguous',
          key: k,
          targetRowNumber: list[0]!.rowNumber,
          reason: `Target key appears ${list.length} times.`,
        });
      }
    }
  }

  // Compute dataset-level aggregate sums for numeric financial mappings
  const aggregateDiffs: AggregateDiff[] = mappings
    .filter((m) => m.isNumericFinancial)
    .map((m) => {
      let sSum = new Decimal(0);
      let tSum = new Decimal(0);
      for (const r of input.sourceRows) {
        const v = r[m.sIdx] ?? '';
        if (!isNullish(v, nullSet)) {
          try {
            sSum = sSum.plus(new Decimal(v.trim()));
          } catch {
            // ignore non-numeric in sum
          }
        }
      }
      for (const r of input.targetRows) {
        const v = r[m.tIdx] ?? '';
        if (!isNullish(v, nullSet)) {
          try {
            tSum = tSum.plus(new Decimal(v.trim()));
          } catch {
            // ignore non-numeric in sum
          }
        }
      }
      return {
        sourceColumn: m.sourceColumn,
        targetColumn: m.targetColumn,
        sourceSum: sSum.toString(),
        targetSum: tSum.toString(),
        difference: sSum.minus(tSum).toString(),
      };
    });

  if (
    config.manyToManyPolicy === 'block' &&
    (sourceDuplicateKeyCount > 0 || targetDuplicateKeyCount > 0)
  ) {
    warnings.push(
      `Blocked ambiguous join: ${sourceDuplicateKeyCount} duplicate source key(s) and ${targetDuplicateKeyCount} duplicate target key(s). Select "aggregate_sum" or "first_occurrence" policy to proceed.`
    );
    return {
      status: 'BLOCKED_AMBIGUOUS_KEYS',
      sourceFingerprint: input.sourceFingerprint,
      targetFingerprint: input.targetFingerprint,
      sourceTotalRows: input.sourceRows.length,
      targetTotalRows: input.targetRows.length,
      sourceDuplicateKeyCount,
      targetDuplicateKeyCount,
      matchedEqualCount: 0,
      matchedDifferentCount: 0,
      sourceOnlyCount: 0,
      targetOnlyCount: 0,
      sourceAmbiguousCount: input.sourceRows.length - srcIdx.invalidKeyCount,
      targetAmbiguousCount: input.targetRows.length - tgtIdx.invalidKeyCount,
      sourceInvalidKeyCount: srcIdx.invalidKeyCount,
      targetInvalidKeyCount: tgtIdx.invalidKeyCount,
      aggregateDiffs,
      examples,
      warnings,
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }

  let matchedEqualCount = 0;
  let matchedDifferentCount = 0;
  let sourceOnlyCount = 0;
  let targetOnlyCount = 0;
  let sourceAmbiguousCount = 0;
  let targetAmbiguousCount = 0;

  const aggregateRowsForKey = (list: IndexedRow[], isSource: boolean): string[] => {
    if (list.length === 1 || config.manyToManyPolicy === 'first_occurrence') {
      return list[0]!.row;
    }
    const base = [...list[0]!.row];
    for (const m of mappings) {
      if (!m.isNumericFinancial) continue;
      const idx = isSource ? m.sIdx : m.tIdx;
      let sum = new Decimal(0);
      for (const item of list) {
        const raw = item.row[idx] ?? '';
        if (!isNullish(raw, nullSet)) {
          try {
            sum = sum.plus(new Decimal(raw.trim()));
          } catch {
            // keep 0
          }
        }
      }
      base[idx] = sum.toString();
    }
    return base;
  };

  const formatRowRawValues = (row: string[], isSource: boolean): string => {
    if (mappings.length === 0) return row.join(' | ');
    if (mappings.length === 1) {
      const m = mappings[0]!;
      return row[isSource ? m.sIdx : m.tIdx] ?? '';
    }
    return mappings
      .map((m) => `${isSource ? m.sourceColumn : m.targetColumn}=${row[isSource ? m.sIdx : m.tIdx] ?? ''}`)
      .join('; ');
  };

  for (const [key, sList] of srcIdx.map.entries()) {
    const tList = tgtIdx.map.get(key);
    if (sList.length > 1) {
      sourceAmbiguousCount += sList.length - 1;
    }
    if (!tList) {
      sourceOnlyCount += config.manyToManyPolicy === 'aggregate_sum' ? 1 : 1;
      if (examples.length < maxExamples) {
        examples.push({
          category: 'source_only',
          key,
          sourceRowNumber: sList[0]!.rowNumber,
          sourceRaw: formatRowRawValues(sList[0]!.row, true),
          reason: 'Key present in source only.',
        });
      }
      continue;
    }
    if (tList.length > 1) {
      targetAmbiguousCount += tList.length - 1;
    }

    const sRow = aggregateRowsForKey(sList, true);
    const tRow = aggregateRowsForKey(tList, false);

    let allEqual = true;
    for (const m of mappings) {
      const sVal = sRow[m.sIdx] ?? '';
      const tVal = tRow[m.tIdx] ?? '';
      const cmp = withinTolerance(sVal, tVal, absTol, relTol, m.isNumericFinancial);
      if (!cmp.equal) {
        allEqual = false;
        if (examples.length < maxExamples) {
          examples.push({
            category: 'matched_different',
            key,
            sourceRowNumber: sList[0]!.rowNumber,
            targetRowNumber: tList[0]!.rowNumber,
            column: `${m.sourceColumn} -> ${m.targetColumn}`,
            sourceRaw: sVal,
            targetRaw: tVal,
            reason: cmp.reason,
          });
        }
      }
    }

    if (allEqual) matchedEqualCount++;
    else matchedDifferentCount++;
  }

  for (const [key, tList] of tgtIdx.map.entries()) {
    if (!srcIdx.map.has(key)) {
      if (tList.length > 1) {
        targetAmbiguousCount += tList.length - 1;
      }
      targetOnlyCount++;
      if (examples.length < maxExamples) {
        examples.push({
          category: 'target_only',
          key,
          targetRowNumber: tList[0]!.rowNumber,
          targetRaw: formatRowRawValues(tList[0]!.row, false),
          reason: 'Key present in target only.',
        });
      }
    }
  }

  return {
    status: 'COMPLETED',
    sourceFingerprint: input.sourceFingerprint,
    targetFingerprint: input.targetFingerprint,
    sourceTotalRows: input.sourceRows.length,
    targetTotalRows: input.targetRows.length,
    sourceDuplicateKeyCount,
    targetDuplicateKeyCount,
    matchedEqualCount,
    matchedDifferentCount,
    sourceOnlyCount,
    targetOnlyCount,
    sourceAmbiguousCount,
    targetAmbiguousCount,
    sourceInvalidKeyCount: srcIdx.invalidKeyCount,
    targetInvalidKeyCount: tgtIdx.invalidKeyCount,
    aggregateDiffs,
    examples,
    warnings,
    durationMs: Number((performance.now() - start).toFixed(2)),
  };
}
