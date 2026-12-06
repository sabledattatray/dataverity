import { describe, expect, it } from 'vitest';
import { parseCsvText } from '@dataverity/connectors';
import { RETAIL_ORDERS_CSV, RETAIL_ORDERS_GOLDEN } from '@dataverity/fixtures';
import { profileDataset } from '../index.js';

describe('Profiling Engine — Golden Fixture', () => {
  it('matches independent golden expectations for retail_orders_synthetic.csv', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    // Override order_date to date so invalid date 2026-02-30 is counted
    const schema = parsed.schema.map((col) =>
      col.name === 'order_date' ? { ...col, logicalType: 'date' as const } : col
    );

    const profile = profileDataset({
      datasetId: 'demo-retail-orders',
      schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });

    expect(profile.sampling.exactness).toBe('EXACT');
    expect(profile.rowCount).toBe(RETAIL_ORDERS_GOLDEN.rowCount);
    expect(profile.columnCount).toBe(RETAIL_ORDERS_GOLDEN.columnCount);
    expect(profile.duplicateRowGroups).toBe(RETAIL_ORDERS_GOLDEN.duplicateRowGroups);
    expect(profile.excessDuplicateRows).toBe(RETAIL_ORDERS_GOLDEN.excessDuplicateRows);
    expect(profile.totalNullCells).toBe(RETAIL_ORDERS_GOLDEN.totalNullCells);

    const qtyCol = profile.columns.find((c) => c.columnName === 'quantity');
    expect(qtyCol).toBeDefined();
    expect(qtyCol?.nonNullCount).toBe(RETAIL_ORDERS_GOLDEN.quantity.nonNullCount);
    expect(qtyCol?.nullCount).toBe(RETAIL_ORDERS_GOLDEN.quantity.nullCount);
    expect(qtyCol?.min).toBe(String(RETAIL_ORDERS_GOLDEN.quantity.min));
    expect(qtyCol?.max).toBe(String(RETAIL_ORDERS_GOLDEN.quantity.max));
    expect(qtyCol?.mean).toBeCloseTo(RETAIL_ORDERS_GOLDEN.quantity.mean, 10);
    expect(qtyCol?.median).toBe(RETAIL_ORDERS_GOLDEN.quantity.median);

    const custCodeCol = profile.columns.find((c) => c.columnName === 'customer_code');
    expect(custCodeCol?.logicalType).toBe(RETAIL_ORDERS_GOLDEN.customerCode.logicalType);
    expect(custCodeCol?.distinctCount).toBe(RETAIL_ORDERS_GOLDEN.customerCode.distinctCount);

    const dateCol = profile.columns.find((c) => c.columnName === 'order_date');
    expect(dateCol?.nullCount).toBe(RETAIL_ORDERS_GOLDEN.orderDate.nullCount);
    expect(dateCol?.invalidConversionCount).toBe(
      RETAIL_ORDERS_GOLDEN.orderDate.invalidConversionCount
    );
  });
});
