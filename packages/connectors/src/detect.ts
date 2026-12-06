import type { ErrorCode, FileFormat } from '@dataverity/contracts';

export class ConnectorError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'ConnectorError';
    this.code = code;
  }
}

/**
 * Detects file format using both extension and magic-byte signatures (PRD §11).
 * Never trusts MIME type alone and rejects macro-enabled or unknown binary files.
 */
export function detectFormat(filename: string, headerBytes: Uint8Array): FileFormat {
  const lower = filename.toLowerCase().trim();

  if (lower.endsWith('.xlsm') || lower.endsWith('.xlsb') || lower.endsWith('.xls')) {
    throw new ConnectorError(
      'INVALID_FORMAT',
      `Macro-enabled or legacy Excel format (${lower.slice(lower.lastIndexOf('.'))}) is rejected for security. Export as .xlsx or .csv.`
    );
  }

  // Parquet magic bytes: "PAR1"
  if (
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x50 &&
    headerBytes[1] === 0x41 &&
    headerBytes[2] === 0x52 &&
    headerBytes[3] === 0x31
  ) {
    return 'parquet';
  }

  // ZIP / XLSX magic bytes: PK\x03\x04
  if (
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x50 &&
    headerBytes[1] === 0x4b &&
    headerBytes[2] === 0x03 &&
    headerBytes[3] === 0x04
  ) {
    if (lower.endsWith('.xlsx')) {
      return 'xlsx';
    }
    throw new ConnectorError(
      'INVALID_FORMAT',
      'ZIP archive signature detected, but file extension is not .xlsx.'
    );
  }

  // Reject null-byte binary payloads masquerading as text
  const checkLen = Math.min(headerBytes.length, 512);
  for (let i = 0; i < checkLen; i++) {
    if (headerBytes[i] === 0x00) {
      throw new ConnectorError(
        'INVALID_FORMAT',
        'Binary null bytes detected in file header; expected UTF-8 text, XLSX, or Parquet.'
      );
    }
  }

  if (lower.endsWith('.tsv') || lower.endsWith('.tab')) return 'tsv';
  if (lower.endsWith('.ndjson') || lower.endsWith('.jsonl')) return 'ndjson';
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.csv') || lower.endsWith('.txt')) return 'csv';

  throw new ConnectorError(
    'INVALID_FORMAT',
    `Unsupported file extension for "${filename}". Supported P0 formats: CSV, TSV, XLSX, JSON, NDJSON, Parquet.`
  );
}
