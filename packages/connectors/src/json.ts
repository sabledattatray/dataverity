import type { RejectedRowRef } from '@dataverity/contracts';
import { computeFingerprint, type ParsedTable } from './csv.js';
import { ConnectorError } from './detect.js';
import { inferSchema } from './infer.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface ParseJsonOptions {
  jsonPath?: string;
  maxDepth?: number;
  maxBytes?: number;
  maxRows?: number;
  nullTokens?: string[];
  signal?: AbortSignal;
}

function assertMaxDepth(value: unknown, maxDepth: number, current = 0): void {
  if (current > maxDepth) {
    throw new ConnectorError(
      'RESOURCE_LIMIT',
      `JSON nesting depth exceeds maximum allowed depth of ${maxDepth}.`
    );
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      assertMaxDepth(item, maxDepth, current + 1);
    }
  } else if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      assertMaxDepth((value as Record<string, unknown>)[key], maxDepth, current + 1);
    }
  }
}

function resolveJsonPath(root: unknown, path?: string): unknown {
  if (!path || !path.trim()) return root;
  const parts = path.split('.').map((p) => p.trim()).filter(Boolean);
  let cur: unknown = root;
  for (const part of parts) {
    if (FORBIDDEN_KEYS.has(part)) {
      throw new ConnectorError('INVALID_FORMAT', `Forbidden JSON path segment "${part}".`);
    }
    if (cur === null || typeof cur !== 'object' || Array.isArray(cur)) {
      throw new ConnectorError('INVALID_FORMAT', `JSON path "${path}" could not be resolved.`);
    }
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function stringifyCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function recordsToParsedTable(
  records: Array<Record<string, unknown>>,
  rejectedCount: number,
  rejectedSamples: RejectedRowRef[],
  formatLabel: string,
  fingerprint: string,
  nullTokens: string[]
): ParsedTable {
  const headerSet = new Set<string>();
  for (const rec of records) {
    for (const k of Object.keys(rec)) {
      if (!FORBIDDEN_KEYS.has(k)) {
        headerSet.add(k);
      }
    }
  }
  const headers = Array.from(headerSet);
  const rows = records.map((rec) => headers.map((h) => stringifyCell(rec[h])));
  const schema = inferSchema(headers, rows.slice(0, 500), nullTokens);

  return {
    headers,
    rows,
    schema,
    acceptedCount: rows.length,
    rejectedCount,
    rejectedSamples,
    detectedDelimiter: formatLabel,
    fingerprint,
  };
}

export async function parseJsonText(
  rawText: string,
  options: ParseJsonOptions = {}
): Promise<ParsedTable> {
  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'JSON ingestion cancelled.');
  }
  const maxBytes = options.maxBytes ?? 100 * 1024 * 1024;
  if (new TextEncoder().encode(rawText).byteLength > maxBytes) {
    throw new ConnectorError('RESOURCE_LIMIT', `JSON exceeds ${maxBytes} byte budget.`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new ConnectorError(
      'INVALID_FORMAT',
      `Malformed JSON: ${err instanceof Error ? err.message : 'parse error'}`
    );
  }

  assertMaxDepth(parsed, options.maxDepth ?? 32);
  const target = resolveJsonPath(parsed, options.jsonPath);
  if (!Array.isArray(target)) {
    throw new ConnectorError(
      'INVALID_FORMAT',
      'JSON target must be an array of objects (or specify a valid nested array path).'
    );
  }

  const maxRows = options.maxRows ?? 500_000;
  if (target.length > maxRows) {
    throw new ConnectorError('RESOURCE_LIMIT', `JSON array exceeds ${maxRows} row budget.`);
  }

  const records: Array<Record<string, unknown>> = [];
  const rejectedSamples: RejectedRowRef[] = [];
  let rejectedCount = 0;

  for (let i = 0; i < target.length; i++) {
    const item = target[i];
    if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
      records.push(item as Record<string, unknown>);
    } else {
      rejectedCount++;
      if (rejectedSamples.length < 50) {
        rejectedSamples.push({
          sourceRowNumber: i + 1,
          reason: 'Expected JSON object record.',
          rawPreview: String(item).slice(0, 160),
        });
      }
    }
  }

  const nullTokens = options.nullTokens ?? ['', 'NULL', 'null', 'NA', 'N/A', 'NaN'];
  return recordsToParsedTable(
    records,
    rejectedCount,
    rejectedSamples,
    'json',
    await computeFingerprint(rawText),
    nullTokens
  );
}

export async function parseNdjsonText(
  rawText: string,
  options: ParseJsonOptions = {}
): Promise<ParsedTable> {
  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'NDJSON ingestion cancelled.');
  }
  const maxBytes = options.maxBytes ?? 150 * 1024 * 1024;
  if (new TextEncoder().encode(rawText).byteLength > maxBytes) {
    throw new ConnectorError('RESOURCE_LIMIT', `NDJSON exceeds ${maxBytes} byte budget.`);
  }

  const maxDepth = options.maxDepth ?? 32;
  const maxRows = options.maxRows ?? 1_000_000;
  const lines = rawText.split(/\r?\n/);

  const records: Array<Record<string, unknown>> = [];
  const rejectedSamples: RejectedRowRef[] = [];
  let rejectedCount = 0;

  for (let i = 0; i < lines.length; i++) {
    if (options.signal?.aborted) {
      throw new ConnectorError('CANCELLED', 'NDJSON ingestion cancelled.');
    }
    const line = lines[i]!.trim();
    if (!line) continue;
    if (records.length >= maxRows) {
      throw new ConnectorError('RESOURCE_LIMIT', `NDJSON exceeds ${maxRows} row budget.`);
    }

    try {
      const obj: unknown = JSON.parse(line);
      assertMaxDepth(obj, maxDepth);
      if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
        throw new Error('Line is not a JSON object.');
      }
      records.push(obj as Record<string, unknown>);
    } catch (err) {
      rejectedCount++;
      if (rejectedSamples.length < 50) {
        rejectedSamples.push({
          sourceRowNumber: i + 1,
          reason: err instanceof Error ? err.message : 'Invalid NDJSON line.',
          rawPreview: line.slice(0, 160),
        });
      }
    }
  }

  const nullTokens = options.nullTokens ?? ['', 'NULL', 'null', 'NA', 'N/A', 'NaN'];
  return recordsToParsedTable(
    records,
    rejectedCount,
    rejectedSamples,
    'ndjson',
    await computeFingerprint(rawText),
    nullTokens
  );
}
