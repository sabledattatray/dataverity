import { describe, expect, it } from 'vitest';
import {
  ConnectorError,
  detectFormat,
  inferSchema,
  isValidIsoCalendarDate,
  parseCsvText,
} from '../index.js';

describe('@dataverity/connectors', () => {
  it('detects formats via extension and magic bytes and rejects .xlsm', () => {
    const utf8 = new TextEncoder().encode('id,name\n1,Alice\n');
    expect(detectFormat('orders.csv', utf8)).toBe('csv');
    expect(detectFormat('orders.tsv', utf8)).toBe('tsv');

    const par1 = new Uint8Array([0x50, 0x41, 0x52, 0x31, 0x00]);
    expect(detectFormat('data.parquet', par1)).toBe('parquet');

    const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
    expect(detectFormat('book.xlsx', zip)).toBe('xlsx');

    expect(() => detectFormat('macros.xlsm', zip)).toThrow(ConnectorError);
    expect(() => detectFormat('fake.csv', new Uint8Array([0x00, 0x01, 0x02]))).toThrow(
      ConnectorError
    );
  });

  it('preserves leading-zero identifiers and large integers as strings', () => {
    const schema = inferSchema(
      ['customer_code', 'snowflake_id', 'qty', 'price', 'order_date'],
      [
        ['00101', '9007199254740999', '2', '25.50', '2026-11-01'],
        ['00102', '9007199254741000', '5', '10.00', '2026-11-02'],
      ]
    );
    expect(schema[0]?.logicalType).toBe('string');
    expect(schema[0]?.warnings[0]).toContain('Leading zeros');
    expect(schema[1]?.logicalType).toBe('string');
    expect(schema[1]?.warnings[0]).toContain('Large integer');
    expect(schema[2]?.logicalType).toBe('integer');
    expect(schema[3]?.logicalType).toBe('decimal');
    expect(schema[4]?.logicalType).toBe('date');
  });

  it('validates calendar dates strictly', () => {
    expect(isValidIsoCalendarDate('2026-11-01')).toBe(true);
    expect(isValidIsoCalendarDate('2026-02-30')).toBe(false);
    expect(isValidIsoCalendarDate('2024-02-29')).toBe(true);
    expect(isValidIsoCalendarDate('2025-02-29')).toBe(false);
  });

  it('parses CSV with BOM, multiline fields, and tracks malformed rows', async () => {
    const csv = '\uFEFFid,note\n1,"line one\nline two"\n2,ok,extra_col\n3,valid\n';
    const res = await parseCsvText(csv);
    expect(res.headers).toEqual(['id', 'note']);
    expect(res.acceptedCount).toBe(2);
    expect(res.rejectedCount).toBe(1);
    expect(res.rejectedSamples[0]?.sourceRowNumber).toBe(3);
    expect(res.rows[0]?.[1]).toBe('line one\nline two');
  });

  it('enforces resource limits and AbortSignal cancellation', async () => {
    const csv = 'a,b\n1,2\n3,4\n5,6\n';
    await expect(parseCsvText(csv, {}, { maxRows: 2 })).rejects.toMatchObject({
      code: 'RESOURCE_LIMIT',
    });

    const controller = new AbortController();
    controller.abort();
    await expect(parseCsvText(csv, {}, { signal: controller.signal })).rejects.toMatchObject({
      code: 'CANCELLED',
    });
  });
});
