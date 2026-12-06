import { parquetMetadataAsync, parquetReadObjects } from 'hyparquet';
import { computeFingerprint, type ParsedTable } from './csv.js';
import { ConnectorError } from './detect.js';
import { inferSchema } from './infer.js';

/**
 * Validates Parquet header and footer magic bytes ("PAR1") before parsing.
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

/**
 * Parses Parquet files locally via pure-JS hyparquet (zero external network extension fetches).
 */
export async function parseParquetBytes(
  bytes: Uint8Array,
  options: { maxRows?: number; maxBytes?: number; signal?: AbortSignal } = {}
): Promise<ParsedTable> {
  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'Parquet ingestion cancelled before start.');
  }

  assertValidParquetBytes(bytes, options.maxBytes ?? 150 * 1024 * 1024);

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const fileBuffer = copy.buffer;

  const meta = await parquetMetadataAsync(fileBuffer);
  const maxRows = options.maxRows ?? 500_000;
  const numRows = Number(meta.num_rows ?? 0);
  if (numRows > maxRows) {
    throw new ConnectorError(
      'RESOURCE_LIMIT',
      `Parquet row count (${numRows}) exceeds ${maxRows} row budget.`
    );
  }

  const objects = await parquetReadObjects({ file: fileBuffer });
  if (options.signal?.aborted) {
    throw new ConnectorError('CANCELLED', 'Parquet ingestion cancelled.');
  }

  const headers =
    objects.length > 0
      ? Object.keys(objects[0]!)
      : meta.schema.filter((s) => s.name !== 'schema' && !s.num_children).map((s) => s.name);

  const rows = objects.map((obj) =>
    headers.map((h) => {
      const v = obj[h];
      if (v === null || v === undefined) return '';
      if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : v.toISOString();
      return String(v);
    })
  );

  return parquetRecordsToParsedTable(headers, rows, bytes.byteLength);
}
