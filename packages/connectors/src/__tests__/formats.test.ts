import { describe, expect, it } from 'vitest';
import { zipSync } from 'fflate';
import {
  assertValidParquetBytes,
  assertZipWithinBudget,
  parseJsonText,
  parseNdjsonText,
} from '../index.js';

describe('@dataverity/connectors — Phase 2 Formats & Security', () => {
  it('blocks ZIP bombs via header inspection before decompression', () => {
    // 2MB of zeros compresses to ~2KB (> 100:1 ratio)
    const bombPayload = new Uint8Array(2 * 1024 * 1024);
    const zipped = zipSync({ 'xl/sharedStrings.xml': bombPayload });

    expect(() =>
      assertZipWithinBudget(zipped, { maxCompressionRatio: 100 })
    ).toThrow(/Suspicious compression ratio/);

    expect(() =>
      assertZipWithinBudget(zipped, { maxUncompressedBytes: 1024 * 1024 })
    ).toThrow(/Expanded archive size/);
  });

  it('parses JSON arrays and nested paths with depth and prototype protection', async () => {
    const json = JSON.stringify({
      data: {
        items: [
          { id: '001', amount: 12.5, __proto__: { polluted: true } },
          { id: '002', amount: 25.0 },
        ],
      },
    });
    const res = await parseJsonText(json, { jsonPath: 'data.items' });
    expect(res.acceptedCount).toBe(2);
    expect(res.headers).toEqual(['id', 'amount']);
    expect(res.schema[0]?.logicalType).toBe('string'); // leading zeros preserved!

    // Deeply nested JSON rejected
    let deep: unknown = { a: 1 };
    for (let i = 0; i < 40; i++) deep = { nested: deep };
    await expect(
      parseJsonText(JSON.stringify([deep]), { maxDepth: 32 })
    ).rejects.toMatchObject({ code: 'RESOURCE_LIMIT' });
  });

  it('parses NDJSON with line-level error tracking', async () => {
    const ndjson = [
      '{"id": 1, "status": "ok"}',
      '{bad json line',
      '{"id": 2, "status": "fail"}',
      '[1, 2, 3]',
    ].join('\n');

    const res = await parseNdjsonText(ndjson);
    expect(res.acceptedCount).toBe(2);
    expect(res.rejectedCount).toBe(2);
    expect(res.rejectedSamples[0]?.sourceRowNumber).toBe(2);
    expect(res.rejectedSamples[1]?.sourceRowNumber).toBe(4);
  });

  it('validates Parquet PAR1 header and footer magic bytes', () => {
    const valid = new Uint8Array([
      0x50, 0x41, 0x52, 0x31, 0x00, 0x00, 0x00, 0x00, 0x50, 0x41, 0x52, 0x31,
    ]);
    expect(() => assertValidParquetBytes(valid)).not.toThrow();

    const invalid = new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b]);
    expect(() => assertValidParquetBytes(invalid)).toThrow(/PAR1/);
  });
});
