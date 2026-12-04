export interface SyntheticDatasetFixture {
  id: string;
  name: string;
  description: string;
  seed: number;
  license: 'MIT';
  format: 'csv';
  csvContent: string;
  dataDictionary: Array<{
    column: string;
    expectedType: string;
    description: string;
  }>;
  knownDefects: string[];
}

export const RETAIL_ORDERS_CSV = [
  'order_id,customer_code,customer_name,order_date,quantity,unit_price,currency,status',
  'ORD-0001,00101,Alice Johnson,2026-11-01,2,25.50,USD,completed',
  'ORD-0002,00102,José García,2026-11-02,1,100.00,USD,completed',
  'ORD-0002,00102,José García,2026-11-02,1,100.00,USD,completed',
  'ORD-0003,00103,Müller GmbH,2026-11-03,5,10.00,EUR,pending',
  'ORD-0004,00104,佐藤健,2026-02-30,3,40.00,JPY,completed',
  'ORD-0005,00105,Priya Patel,2026-11-05,-2,15.00,USD,refunded',
  'ORD-0006,00106,,2026-11-06,4,20.00,USD,completed',
  'ORD-0007,00107,Liam O\'Connor,2026-11-07,NULL,50.00,USD,cancelled',
  'ORD-0008,00108,Nadia Al-Mansoor,2026-11-08,2,30.00,EUR,completed',
  'ORD-0009,00109,Chen Wei,NA,1,75.00,USD,pending',
  'ORD-0010,00110,   ,2026-11-10,10,12.50,USD,completed',
  'ORD-0011,00111,Elena Rostova,2026-11-11,2,0.00,EUR,completed',
].join('\n');

/**
 * Independently verified golden expectations for RETAIL_ORDERS_CSV (12 data rows):
 * - Total rows: 12, columns: 8
 * - Exact duplicate row: ORD-0002 appears twice -> duplicateRowGroups = 1, excessDuplicateRows = 1
 * - customer_name: row 7 is empty string -> null (1 null); row 11 is "   " -> blank (1 blank, 0 if trimmed)
 * - order_date: row 10 is "NA" -> null (1 null); row 5 is "2026-02-30" -> invalid date conversion (1 invalid)
 * - quantity values (non-null): [2, 1, 1, 5, 3, -2, 4, 2, 1, 10, 2] -> 11 values, 1 null ("NULL")
 *   Sum = 2+1+1+5+3-2+4+2+1+10+2 = 29; Mean = 29 / 11 = 2.6363636363636362
 *   Sorted = [-2, 1, 1, 1, 2, 2, 2, 3, 4, 5, 10] -> min = -2, max = 10, median = 2
 */
export const RETAIL_ORDERS_GOLDEN = {
  rowCount: 12,
  columnCount: 8,
  duplicateRowGroups: 1,
  excessDuplicateRows: 1,
  totalNullCells: 3, // customer_name empty (1), quantity "NULL" (1), order_date "NA" (1)
  quantity: {
    nonNullCount: 11,
    nullCount: 1,
    min: -2,
    max: 10,
    mean: 29 / 11,
    median: 2,
  },
  customerCode: {
    logicalType: 'string' as const, // leading zeros preserved!
    distinctCount: 11,
  },
  orderDate: {
    nullCount: 1,
    invalidConversionCount: 1, // 2026-02-30
  },
} as const;

export const RETAIL_ORDERS_FIXTURE: SyntheticDatasetFixture = {
  id: 'demo-retail-orders',
  name: 'retail_orders_synthetic.csv',
  description:
    'Synthetic retail order export with intentional defects: duplicate row, null tokens, whitespace-only name, invalid calendar date (2026-02-30), negative quantity, leading-zero customer codes, and Unicode names.',
  seed: 20261204,
  license: 'MIT',
  format: 'csv',
  csvContent: RETAIL_ORDERS_CSV,
  dataDictionary: [
    { column: 'order_id', expectedType: 'string', description: 'Order identifier (ORD-XXXX)' },
    { column: 'customer_code', expectedType: 'string', description: 'Zero-padded 5-digit customer code' },
    { column: 'customer_name', expectedType: 'string', description: 'Customer display name (UTF-8)' },
    { column: 'order_date', expectedType: 'date', description: 'ISO-8601 calendar date (YYYY-MM-DD)' },
    { column: 'quantity', expectedType: 'integer', description: 'Ordered unit count' },
    { column: 'unit_price', expectedType: 'decimal', description: 'Unit price in order currency' },
    { column: 'currency', expectedType: 'string', description: 'ISO-4217 currency code' },
    { column: 'status', expectedType: 'string', description: 'Order lifecycle status' },
  ],
  knownDefects: [
    '1 exact duplicate row (ORD-0002)',
    '1 invalid calendar date (2026-02-30)',
    '1 negative quantity (-2)',
    '3 null tokens (empty string, NULL, NA) and 1 whitespace-only string',
    'Leading-zero identifiers in customer_code that must remain strings',
  ],
};
