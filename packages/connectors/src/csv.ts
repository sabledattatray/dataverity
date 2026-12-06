import Papa from 'papaparse';
import type { Column, ImportConfig, RejectedRowRef } from '@dataverity/contracts';
import { ConnectorError } from './detect.js';
import { inferSchema } from './infer.js';

export interface ParsedTable {
  headers: string[];
  rows: string[][];
  schema: Column[];
  acceptedCount: number;
  rejectedCount: number;
  skippedCount?: number;
  totalLogicalRecords?: number;
  rejectedSamples: RejectedRowRef[];
  detectedDelimiter: string;
  fingerprint: string;
}

export interface ParseCsvOptions {
  signal?: AbortSignal;
  maxRows?: number;
  maxBytes?: number;
  maxRejectedSamples?: number;
  onProgress?: (rowsProcessed: number) => void;
}

/**
 * Computes a deterministic SHA-256 hex fingerprint of the raw text input.
 */
export async function computeFingerprint(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return 'sha256:' + hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback FNV-1a 64-bit style hex if subtle crypto is unavailable
  let h1 = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i] ?? 0;
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv1a:${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Parses CSV/TSV text with BOM stripping, multiline support, malformed row tracking,
 * resource budgets, and AbortSignal cancellation (PRD §11).
 */
export async function parseCsvText(
  rawText: string,
  config: Partial<ImportConfig> = {},
  options: ParseCsvOptions = {}
): Promise<ParsedTable> {
  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'CSV ingestion cancelled before start.');
  }

  const maxBytes = options.maxBytes ?? config.maxBytes ?? 150 * 1024 * 1024;
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > maxBytes) {
    throw new ConnectorError(
      'RESOURCE_LIMIT',
      `Input size (${byteLength} bytes) exceeds configured budget (${maxBytes} bytes).`
    );
  }

  // Strip UTF-8 BOM if present
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;

  const hasHeader = config.hasHeader ?? true;
  const maxRows = options.maxRows ?? config.maxRows ?? 1_500_000;
  const maxRejectedSamples = options.maxRejectedSamples ?? 50;
  const delimiter = config.delimiter ?? (config.format === 'tsv' ? '\t' : '');

  const parsed = Papa.parse<string[]>(text, {
    delimiter,
    quoteChar: config.quoteChar ?? '"',
    escapeChar: config.escapeChar ?? '"',
    skipEmptyLines: 'greedy',
    header: false,
  });

  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'CSV ingestion cancelled.');
  }

  const allRows = parsed.data;
  if (allRows.length === 0) {
    const fingerprint = await computeFingerprint(text);
    return {
      headers: [],
      rows: [],
      schema: [],
      acceptedCount: 0,
      rejectedCount: 0,
      rejectedSamples: [],
      detectedDelimiter: parsed.meta.delimiter || ',',
      fingerprint,
    };
  }

  const rawHeaders = hasHeader
    ? (allRows[0] ?? []).map((h, i) => (h.trim() ? h : `column_${i + 1}`))
    : (allRows[0] ?? []).map((_, i) => `column_${i + 1}`);

  const dataStartIdx = hasHeader ? 1 : 0;
  const expectedColCount = rawHeaders.length;
  const errorRowMap = new Map<number, string>();
  for (const err of parsed.errors) {
    if (typeof err.row === 'number') {
      errorRowMap.set(err.row, err.message);
    }
  }

  const acceptedRows: string[][] = [];
  const rejectedSamples: RejectedRowRef[] = [];
  let rejectedCount = 0;

  for (let i = dataStartIdx; i < allRows.length; i++) {
    if (options.signal?.aborted) {
      throw new ConnectorError('CANCELLED', 'CSV ingestion cancelled during row validation.');
    }

    if (acceptedRows.length >= maxRows) {
      throw new ConnectorError(
        'RESOURCE_LIMIT',
        `Row count exceeds configured budget of ${maxRows} rows.`
      );
    }

    const row = allRows[i] ?? [];
    const sourceRowNumber = i + 1; // 1-based line/row reference
    const parseErr = errorRowMap.get(i);

    if (parseErr) {
      rejectedCount++;
      if (rejectedSamples.length < maxRejectedSamples) {
        rejectedSamples.push({
          sourceRowNumber,
          reason: parseErr,
          rawPreview: row.join(',').slice(0, 200),
        });
      }
      continue;
    }

    if (row.length !== expectedColCount) {
      rejectedCount++;
      if (rejectedSamples.length < maxRejectedSamples) {
        rejectedSamples.push({
          sourceRowNumber,
          reason: `Expected ${expectedColCount} columns, got ${row.length}.`,
          rawPreview: row.join(',').slice(0, 200),
        });
      }
      continue;
    }

    const normalizedRow = config.trimWhitespace ? row.map((c) => c.trim()) : row;
    acceptedRows.push(normalizedRow);

    if (options.onProgress && acceptedRows.length % 5000 === 0) {
      options.onProgress(acceptedRows.length);
    }
  }

  const nullTokens = config.nullTokens ?? ['', 'NULL', 'null', 'NA', 'N/A', 'NaN'];
  const inspectLimit = Math.min(acceptedRows.length, 10_000);
  const inferenceScope = acceptedRows.length <= 10_000 ? 'full' : 'sample';
  const schema = inferSchema(
    rawHeaders,
    acceptedRows.slice(0, inspectLimit),
    nullTokens,
    inferenceScope
  );
  const fingerprint = await computeFingerprint(text);

  return {
    headers: rawHeaders,
    rows: acceptedRows,
    schema,
    acceptedCount: acceptedRows.length,
    rejectedCount,
    skippedCount: 0,
    totalLogicalRecords: acceptedRows.length + rejectedCount,
    rejectedSamples,
    detectedDelimiter: parsed.meta.delimiter || ',',
    fingerprint,
  };
}
