import { computeFingerprint, type ParsedTable } from './csv.js';
import { ConnectorError } from './detect.js';
import { inferSchema } from './infer.js';

/**
 * Validates Parquet header and footer magic bytes ("PAR1") before passing to DuckDB-Wasm.
 */
export function assertValidParquetBytes(bytes: Uint8Array, maxBytes = 150 * 1024 * 1024): void {
  if (bytes.byteLength < 12) {
    throw new ConnectorError('INVALID_FORMAT', 'File is too small to be a valid Parquet file.');
  }
  if (bytes.byteLength > maxBytes) {
    throw new ConnectorError('RESOURCE_LIMIT', `Parquet file exceeds ${maxBytes} byte budget.`);
  }
  const hasStartMagic =
    bytes[0] === 0x50 && bytes[1] === 0x41 && bytes[2] === 0x52 && bytes[3] === 0x31;
  const end = bytes.byteLength;
  const hasEndMagic =
    bytes[end - 4] === 0x50 &&
    bytes[end - 3] === 0x41 &&
    bytes[end - 2] === 0x52 &&
    bytes[end - 1] === 0x31;

  if (!hasStartMagic || !hasEndMagic) {
    throw new ConnectorError('INVALID_FORMAT', 'Missing PAR1 Parquet header/footer magic bytes.');
  }
}

export async function parquetRecordsToParsedTable(
  headers: string[],
  rows: string[][],
  byteLength: number
): Promise<ParsedTable> {
  const schema = inferSchema(headers, rows.slice(0, 500));
  return {
    headers,
    rows,
    schema,
    acceptedCount: rows.length,
    rejectedCount: 0,
    rejectedSamples: [],
    detectedDelimiter: 'parquet',
    fingerprint: await computeFingerprint(`parquet:${byteLength}:${headers.join('|')}:${rows.length}`),
  };
}
