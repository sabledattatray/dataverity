import { unzipSync } from 'fflate';
import readXlsxFile from 'read-excel-file/universal';
import type { Column, RejectedRowRef } from '@dataverity/contracts';
import { computeFingerprint, type ParsedTable } from './csv.js';
import { ConnectorError } from './detect.js';
import { inferSchema } from './infer.js';

export interface ZipBudgetOptions {
  maxCompressedBytes?: number;
  maxUncompressedBytes?: number;
  maxEntries?: number;
  maxCompressionRatio?: number;
}

/**
 * Inspects ZIP central directory headers via fflate BEFORE full decompression
 * to block ZIP / decompression bombs (PRD §11 & §31).
 */
export function assertZipWithinBudget(
  bytes: Uint8Array,
  options: ZipBudgetOptions = {}
): void {
  const maxCompressed = options.maxCompressedBytes ?? 50 * 1024 * 1024;
  const maxUncompressed = options.maxUncompressedBytes ?? 250 * 1024 * 1024;
  const maxEntries = options.maxEntries ?? 2000;
  const maxRatio = options.maxCompressionRatio ?? 100;

  if (bytes.byteLength > maxCompressed) {
    throw new ConnectorError(
      'RESOURCE_LIMIT',
      `Compressed XLSX (${bytes.byteLength} bytes) exceeds ${maxCompressed} byte limit.`
    );
  }

  let entryCount = 0;
  let totalUncompressed = 0;
  let violation: string | null = null;

  try {
    unzipSync(bytes, {
      filter: (file) => {
        entryCount++;
        if (entryCount > maxEntries) {
          violation = `Archive contains more than ${maxEntries} entries.`;
          return false;
        }
        const orig = file.originalSize ?? 0;
        const comp = Math.max(1, file.size ?? 1);
        totalUncompressed += orig;
        if (totalUncompressed > maxUncompressed) {
          violation = `Expanded archive size (${totalUncompressed} bytes) exceeds ${maxUncompressed} byte budget.`;
          return false;
        }
        if (orig > 1024 * 1024 && orig / comp > maxRatio) {
          violation = `Suspicious compression ratio (${Math.round(orig / comp)}:1 > ${maxRatio}:1) detected.`;
          return false;
        }
        return false; // Header-only inspection; do not decompress here
      },
    });
  } catch (err) {
    if (!violation) {
      throw new ConnectorError(
        'INVALID_FORMAT',
        `Corrupt or encrypted XLSX archive: ${err instanceof Error ? err.message : 'invalid ZIP'}`
      );
    }
  }

  if (violation) {
    throw new ConnectorError('RESOURCE_LIMIT', violation);
  }
}

export interface ParseXlsxOptions extends ZipBudgetOptions {
  sheetName?: string;
  hasHeader?: boolean;
  maxRows?: number;
  nullTokens?: string[];
  signal?: AbortSignal;
}

function formatCellValue(cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) {
    if (Number.isNaN(cell.getTime())) return '';
    const iso = cell.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso;
  }
  return String(cell);
}

/**
 * Parses an XLSX workbook safely using read-excel-file (cached values only, no macro/formula execution).
 */
export async function parseXlsxBytes(
  bytes: Uint8Array,
  options: ParseXlsxOptions = {}
): Promise<ParsedTable & { sheetNames: string[]; activeSheet: string }> {
  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'XLSX ingestion cancelled before start.');
  }

  assertZipWithinBudget(bytes, options);

  const bufferCopy = new Uint8Array(bytes.byteLength);
  bufferCopy.set(bytes);
  const inputBuffer = bufferCopy.buffer;
  const sheets = await readXlsxFile(inputBuffer);
  if (sheets.length === 0) {
    throw new ConnectorError('INVALID_FORMAT', 'XLSX workbook contains no sheets.');
  }

  const sheetNames = sheets.map((s) => s.sheet);
  const activeSheet = options.sheetName ?? sheetNames[0]!;
  const targetSheet = sheets.find((s) => s.sheet === activeSheet);
  if (!targetSheet) {
    throw new ConnectorError('INVALID_FORMAT', `Sheet "${activeSheet}" not found in workbook.`);
  }

  const rawRows = targetSheet.data;
  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'XLSX ingestion cancelled.');
  }

  const maxRows = options.maxRows ?? 500_000;
  const hasHeader = options.hasHeader ?? true;
  const nonEmptyRows = rawRows.filter((r) => r.some((c) => c !== null && c !== undefined && c !== ''));

  if (nonEmptyRows.length === 0) {
    return {
      headers: [],
      rows: [],
      schema: [],
      acceptedCount: 0,
      rejectedCount: 0,
      rejectedSamples: [],
      detectedDelimiter: 'xlsx',
      fingerprint: await computeFingerprint(activeSheet + ':empty'),
      sheetNames,
      activeSheet,
    };
  }

  const firstRow = nonEmptyRows[0]!;
  const colCount = Math.max(...nonEmptyRows.map((r) => r.length));
  const headers = hasHeader
    ? Array.from({ length: colCount }, (_, i) => {
        const val = formatCellValue(firstRow[i]).trim();
        return val || `column_${i + 1}`;
      })
    : Array.from({ length: colCount }, (_, i) => `column_${i + 1}`);

  const dataStart = hasHeader ? 1 : 0;
  const rows: string[][] = [];
  const rejectedSamples: RejectedRowRef[] = [];

  for (let i = dataStart; i < nonEmptyRows.length; i++) {
    if (rows.length >= maxRows) {
      throw new ConnectorError('RESOURCE_LIMIT', `XLSX rows exceed ${maxRows} row budget.`);
    }
    const r = nonEmptyRows[i]!;
    rows.push(Array.from({ length: colCount }, (_, cIdx) => formatCellValue(r[cIdx])));
  }

  const nullTokens = options.nullTokens ?? ['', 'NULL', 'null', 'NA', 'N/A', 'NaN'];
  const schema: Column[] = inferSchema(headers, rows.slice(0, 500), nullTokens);
  const fingerprint = await computeFingerprint(
    `${activeSheet}:${rows.length}:${headers.join('|')}`
  );

  return {
    headers,
    rows,
    schema,
    acceptedCount: rows.length,
    rejectedCount: 0,
    rejectedSamples,
    detectedDelimiter: 'xlsx',
    fingerprint,
    sheetNames,
    activeSheet,
  };
}
