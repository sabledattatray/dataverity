import type {
  BooleanSummary,
  CardinalityClass,
  Column,
  ColumnProfile,
  HistogramBin,
  Profile,
  ProfilingMode,
  TopValue,
} from '@dataverity/contracts';
import { selectEvaluatedRows } from './sampling.js';

export const ENGINE_VERSION = '0.1.0' as const;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidIsoDate(value: string): boolean {
  const m = ISO_DATE_RE.exec(value.trim());
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function computeQuantile(sorted: number[], q: number): number | null {
  if (sorted.length === 0) return null;
  if (sorted.length === 1) return sorted[0]!;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const low = sorted[base]!;
  const high = sorted[base + 1] ?? low;
  return low + rest * (high - low);
}

function buildHistogram(sorted: number[], maxBins = 10): HistogramBin[] {
  if (sorted.length === 0) return [];
  const min = sorted[0]!;
  const max = sorted[sorted.length - 1]!;
  if (min === max) {
    return [{ label: `${min}`, min, max, count: sorted.length }];
  }
  const binCount = Math.min(maxBins, Math.max(2, Math.ceil(Math.sqrt(sorted.length))));
  const width = (max - min) / binCount;
  const counts = new Array<number>(binCount).fill(0);

  for (const v of sorted) {
    let idx = Math.floor((v - min) / width);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx] = (counts[idx] ?? 0) + 1;
  }

  return counts.map((count, i) => {
    const bMin = min + i * width;
    const bMax = i === binCount - 1 ? max : min + (i + 1) * width;
    return {
      label: `${Number(bMin.toFixed(2))}–${Number(bMax.toFixed(2))}`,
      min: bMin,
      max: bMax,
      count,
    };
  });
}

export interface ProfileDatasetInput {
  datasetId: string;
  schema: Column[];
  rows: string[][];
  acceptedCount: number;
  rejectedCount: number;
  nullTokens?: string[];
  sampleLimit?: number;
  profilingMode?: ProfilingMode;
  seed?: number;
  topK?: number;
  signal?: AbortSignal;
}

export function profileDataset(input: ProfileDatasetInput): Profile {
  const start = performance.now();
  if (input.signal?.aborted) {
    throw new Error('CANCELLED');
  }

  const nullTokens = new Set(
    input.nullTokens ?? ['', 'NULL', 'null', 'NA', 'N/A', 'NaN']
  );
  const sampleLimit = input.sampleLimit ?? 100_000;
  const seed = input.seed ?? 20261204;
  const topK = input.topK ?? 10;

  const { evaluatedRows, sampling } = selectEvaluatedRows(input.rows, sampleLimit, seed);
  const rowCount = evaluatedRows.length;

  // Exact duplicate row groups on evaluated rows
  const rowCounts = new Map<string, number>();
  for (const row of evaluatedRows) {
    if (input.signal?.aborted) throw new Error('CANCELLED');
    const key = JSON.stringify(row);
    rowCounts.set(key, (rowCounts.get(key) ?? 0) + 1);
  }

  let duplicateRowGroups = 0;
  let excessDuplicateRows = 0;
  for (const cnt of rowCounts.values()) {
    if (cnt > 1) {
      duplicateRowGroups++;
      excessDuplicateRows += cnt - 1;
    }
  }

  let totalNullCells = 0;
  let totalBlankCells = 0;
  let totalInvalidCells = 0;
  let candidateKeyCount = 0;
  let constantColumnCount = 0;
  const columns: ColumnProfile[] = input.schema.map((col, colIdx) => {
    if (input.signal?.aborted) throw new Error('CANCELLED');

    let nullCount = 0;
    let blankCount = 0;
    let nonNullCount = 0;
    let invalidConversionCount = 0;
    const freq = new Map<string, number>();

    // Welford's online algorithm state for numeric columns
    let numCount = 0;
    let wMean = 0;
    let wM2 = 0;
    const numericValues: number[] = [];

    let minStr: string | null = null;
    let maxStr: string | null = null;
    let minLen: number | null = null;
    let maxLen: number | null = null;
    let boolTrue = 0;
    let boolFalse = 0;
    let boolInvalid = 0;

    const isNumericType = col.logicalType === 'integer' || col.logicalType === 'decimal';

    for (const row of evaluatedRows) {
      const raw = row[colIdx] ?? '';
      const trimmed = raw.trim();
      if (nullTokens.has(raw) || (trimmed !== '' && nullTokens.has(trimmed))) {
        nullCount++;
        continue;
      }

      nonNullCount++;
      if (raw.trim().length === 0) {
        blankCount++;
      }

      freq.set(raw, (freq.get(raw) ?? 0) + 1);

      const len = raw.length;
      minLen = minLen === null ? len : Math.min(minLen, len);
      maxLen = maxLen === null ? len : Math.max(maxLen, len);

      if (isNumericType) {
        const parsedNum = Number(raw.trim());
        const validInt =
          col.logicalType === 'integer' ? Number.isInteger(parsedNum) : Number.isFinite(parsedNum);
        if (raw.trim() !== '' && Number.isFinite(parsedNum) && validInt) {
          numericValues.push(parsedNum);
          numCount++;
          const delta = parsedNum - wMean;
          wMean += delta / numCount;
          const delta2 = parsedNum - wMean;
          wM2 += delta * delta2;
        } else {
          invalidConversionCount++;
        }
      } else if (col.logicalType === 'date') {
        if (!isValidIsoDate(raw)) {
          invalidConversionCount++;
        } else {
          if (minStr === null || raw < minStr) minStr = raw;
          if (maxStr === null || raw > maxStr) maxStr = raw;
        }
      } else if (col.logicalType === 'datetime') {
        if (Number.isNaN(Date.parse(raw))) {
          invalidConversionCount++;
        } else {
          if (minStr === null || raw < minStr) minStr = raw;
          if (maxStr === null || raw > maxStr) maxStr = raw;
        }
      } else if (col.logicalType === 'boolean') {
        const lower = raw.trim().toLowerCase();
        if (lower === 'true' || lower === 'yes' || lower === '1') {
          boolTrue++;
        } else if (lower === 'false' || lower === 'no' || lower === '0') {
          boolFalse++;
        } else {
          boolInvalid++;
          invalidConversionCount++;
        }
        if (minStr === null || raw < minStr) minStr = raw;
        if (maxStr === null || raw > maxStr) maxStr = raw;
      } else {
        if (minStr === null || raw < minStr) minStr = raw;
        if (maxStr === null || raw > maxStr) maxStr = raw;
      }
    }

    totalNullCells += nullCount;
    totalBlankCells += blankCount;
    totalInvalidCells += invalidConversionCount;

    const distinctCount = freq.size;
    const uniquenessRatio =
      nonNullCount > 0 ? Number((distinctCount / nonNullCount).toFixed(6)) : null;

    const topValues: TopValue[] = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, topK)
      .map(([value, count]) => ({
        value,
        count,
        ratio: nonNullCount > 0 ? Number((count / nonNullCount).toFixed(6)) : 0,
      }));

    numericValues.sort((a, b) => a - b);

    const mean = isNumericType && numCount > 0 ? wMean : null;
    const stddevPopulation =
      isNumericType && numCount > 0 ? Math.sqrt(wM2 / numCount) : null;
    const stddevSample =
      isNumericType && numCount > 1 ? Math.sqrt(wM2 / (numCount - 1)) : null;

    const median = isNumericType ? computeQuantile(numericValues, 0.5) : null;
    const p25 = isNumericType ? computeQuantile(numericValues, 0.25) : null;
    const p75 = isNumericType ? computeQuantile(numericValues, 0.75) : null;
    const histogram = isNumericType ? buildHistogram(numericValues) : [];

    const colMin = isNumericType
      ? numericValues.length > 0
        ? String(numericValues[0])
        : null
      : minStr;
    const colMax = isNumericType
      ? numericValues.length > 0
        ? String(numericValues[numericValues.length - 1])
        : null
      : maxStr;

    const warnings: string[] = [...col.warnings];
    if (nonNullCount === 0) {
      warnings.push('All values in this column are null.');
    } else if (distinctCount === 1) {
      warnings.push('Constant column (only 1 distinct non-null value).');
    }
    if (invalidConversionCount > 0) {
      warnings.push(`${invalidConversionCount} value(s) failed ${col.logicalType} conversion.`);
    }

    const cardinalityClass: CardinalityClass =
      distinctCount <= 1
        ? 'constant'
        : uniquenessRatio !== null && uniquenessRatio >= 0.99 && distinctCount > 20
          ? 'unique_identifier'
          : distinctCount <= 20
            ? 'low'
            : uniquenessRatio !== null && uniquenessRatio >= 0.5
              ? 'high'
              : 'medium';

    const isCandidateKey =
      nonNullCount > 0 &&
      nullCount === 0 &&
      blankCount === 0 &&
      distinctCount === nonNullCount;

    if (isCandidateKey) candidateKeyCount++;
    if (cardinalityClass === 'constant') constantColumnCount++;

    const candidateKeyNote = isCandidateKey
      ? sampling.exactness === 'EXACT'
        ? 'Verified candidate key (100% full scan: 0 nulls, 0 blanks, 100% unique).'
        : 'Potential candidate key — requires full-dataset verification.'
      : undefined;

    const booleanSummary: BooleanSummary | undefined =
      col.logicalType === 'boolean'
        ? { trueCount: boolTrue, falseCount: boolFalse, invalidCount: boolInvalid }
        : undefined;

    return {
      columnId: col.id,
      columnName: col.name,
      logicalType: col.logicalType,
      rowCount,
      nullCount,
      blankCount,
      nonNullCount,
      distinctCount,
      uniquenessRatio,
      topValues,
      min: colMin,
      max: colMax,
      mean,
      median,
      stddevSample,
      stddevPopulation,
      p25,
      p75,
      histogram,
      minLength: minLen,
      maxLength: maxLen,
      invalidConversionCount,
      ...(booleanSummary ? { booleanSummary } : {}),
      cardinalityClass,
      isCandidateKey,
      ...(candidateKeyNote ? { candidateKeyNote } : {}),
      warnings,
    };
  });

  const durationMs = Number((performance.now() - start).toFixed(2));
  const totalPop = Math.max(1, sampling.totalRows);
  const coverageRatio = Number((rowCount / totalPop).toFixed(6));
  const secs = durationMs > 0 ? durationMs / 1000 : 0;
  const effectiveRowsPerSec = secs > 0 ? Math.round(rowCount / secs) : 0;
  const effectiveCellsPerSec = secs > 0 ? Math.round((rowCount * input.schema.length) / secs) : 0;
  const profilingMode: ProfilingMode =
    sampling.exactness === 'EXACT' ? 'exact' : 'sampled';
  const requestedMode: ProfilingMode =
    input.profilingMode ?? (input.sampleLimit !== undefined && input.sampleLimit < input.rows.length ? 'sampled' : 'exact');
  const requestedSampleLimit = input.sampleLimit ?? null;
  const totalCells = rowCount * input.schema.length;
  const completenessPercent =
    totalCells > 0 ? ((totalCells - totalNullCells) / totalCells) * 100 : null;

  const warnings: string[] = [];
  if (rowCount === 0) {
    warnings.push('Dataset contains zero data rows.');
  }
  if (sampling.exactness === 'SAMPLED') {
    warnings.push(sampling.limitations);
  }

  return {
    datasetId: input.datasetId,
    engineVersion: ENGINE_VERSION,
    sampling,
    profilingMode,
    requestedMode,
    requestedSampleLimit,
    coverageRatio,
    effectiveRowsPerSec,
    effectiveCellsPerSec,
    rowCount,
    columnCount: input.schema.length,
    acceptedCount: input.acceptedCount,
    rejectedCount: input.rejectedCount,
    totalNullCells,
    totalBlankCells,
    totalInvalidCells,
    candidateKeyCount,
    constantColumnCount,
    completenessPercent,
    duplicateRowGroups,
    excessDuplicateRows,
    durationMs,
    columns,
    warnings,
    createdAt: new Date().toISOString(),
  };
}
