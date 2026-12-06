import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import type { Column, RulePack } from '@dataverity/contracts';
import { parseCsvText } from '../../../connectors/src/index.js';
import { executeRulePack, mulberry32, profileDataset } from '../index.js';

const HEADERS = [
  'Order_ID', 'Customer_ID', 'Order_Date', 'Ship_Date', 'Age', 'Gender',
  'City', 'Region', 'Product_ID', 'Product_Name', 'Category', 'Sub_Category',
  'Brand', 'Quantity', 'Unit_Price', 'Discount_Amount', 'Sales', 'Cost',
  'Profit', 'Profit_Margin', 'Payment_Method', 'Device_Type',
  'Session_Duration_Minutes', 'Pages_Viewed', 'Is_Returning_Customer',
  'Delivery_Time_Days', 'Customer_Rating', 'Marketing_Channel',
  'Customer_Segment', 'Churn_Risk', 'Customer_Lifetime_Value', 'Return_Status',
  'Warehouse', 'NPS_Score', 'Customer_Acquisition_Cost', 'Campaign_Name',
];

const ROWS_COUNT = 350_000;
const SEED = 20261204;

function generate350kRows(corrupt: boolean): string[][] {
  const rng = mulberry32(SEED);
  const cities = ['Mumbai', 'Pune', 'Bengaluru', 'Delhi', 'Hyderabad'];
  const regions = ['West', 'West', 'South', 'North', 'South'];
  const payments = ['UPI', 'Card', 'NetBanking', 'COD'];
  const devices = ['Mobile', 'Desktop', 'Tablet'];
  const rows: string[][] = new Array(ROWS_COUNT);

  for (let i = 0; i < ROWS_COUNT; i++) {
    const cityIdx = i % cities.length;
    const prodNum = (i % 5000) + 1;
    const qty = (i % 5) + 1;
    const unitPrice = 10 + (i % 90) + 0.5;
    const discount = i % 4 === 0 ? 1.0 : 0.0;
    const sales = Number((qty * unitPrice - discount).toFixed(2));
    const cost = Number((sales * 0.65).toFixed(2));
    const profit = Number((sales - cost).toFixed(2));
    const margin = Number(((profit / sales) * 100).toFixed(2));
    const day = String((i % 28) + 1).padStart(2, '0');
    const shipDay = String((i % 28) + 2 <= 28 ? (i % 28) + 2 : 28).padStart(2, '0');

    rows[i] = [
      `ORD-${String(i + 1).padStart(7, '0')}`,
      `CUST-${String((i % 75_000) + 1).padStart(6, '0')}`,
      `2026-01-${day}`,
      `2026-01-${shipDay}`,
      String(18 + (i % 55)),
      i % 2 === 0 ? 'F' : 'M',
      cities[cityIdx]!,
      regions[cityIdx]!,
      `P${String(prodNum).padStart(5, '0')}`,
      `Product ${prodNum}`,
      `Category ${(prodNum % 8) + 1}`,
      `SubCat ${(prodNum % 16) + 1}`,
      `Brand ${(prodNum % 25) + 1}`,
      String(qty),
      unitPrice.toFixed(2),
      discount.toFixed(2),
      sales.toFixed(2),
      cost.toFixed(2),
      profit.toFixed(2),
      margin.toFixed(2),
      payments[i % payments.length]!,
      devices[Math.floor(rng() * devices.length)]!,
      String(1 + (i % 45)),
      String(1 + (i % 20)),
      i % 3 === 0 ? 'Yes' : 'No',
      String(1 + (i % 7)),
      String(1 + (i % 5)),
      'Organic',
      'Consumer',
      'Low',
      '1250.00',
      'None',
      `WH-${(i % 4) + 1}`,
      String(i % 101),
      '45.00',
      'Spring-2026',
    ];
  }

  if (corrupt) {
    let cursor = 100;
    for (let k = 0; k < 500; k++, cursor += 200) rows[cursor]![1] = ''; // 500 missing Customer_ID
    for (let k = 0; k < 250; k++, cursor += 200) rows[cursor]![0] = rows[0]![0]!; // 250 duplicate Order_ID
    for (let k = 0; k < 150; k++, cursor += 200) rows[cursor]![4] = '-5'; // 150 invalid Age
    for (let k = 0; k < 125; k++, cursor += 200) rows[cursor]![18] = '99999.00'; // 125 wrong Profit
    for (let k = 0; k < 100; k++, cursor += 200) rows[cursor]![16] = '-25.00'; // 100 negative Sales
    for (let k = 0; k < 75; k++, cursor += 200) rows[cursor]![2] = '2025-02-29'; // 75 invalid Date
    for (let k = 0; k < 50; k++, cursor += 200) rows[cursor]![26] = '99'; // 50 invalid Rating
    for (let k = 0; k < 25; k++, cursor += 200) rows[cursor]![24] = 'Maybe'; // 25 invalid Boolean
  }
  return rows;
}

function stats(arr: number[]) {
  const s = [...arr].sort((a, b) => a - b);
  return { min: s[0]!, median: s[Math.floor(s.length / 2)]!, max: s[s.length - 1]! };
}

describe.skipIf(!process.env.RUN_BENCH_350K)('Synthetic 350K x 36 E-Commerce Benchmark', () => {
  it('benchmarks ingestion, sampled/exact profiling, and 1,275-error full validation', async () => {
    console.info('ENV:', JSON.stringify({
      node: process.version,
      platform: `${os.platform()} ${os.release()}`,
      cpu: os.cpus()[0]?.model,
      cores: os.cpus().length,
      ramGb: Math.round(os.totalmem() / 1024 ** 3),
    }));

    const cleanRows = generate350kRows(false);
    const csvText = [HEADERS.join(','), ...cleanRows.map((r) => r.join(','))].join('\n');
    console.info('CSV_MB:', (Buffer.byteLength(csvText, 'utf8') / 1024 / 1024).toFixed(2));

    const parseTimes: number[] = [];
    let parsedSample!: Awaited<ReturnType<typeof parseCsvText>>;
    for (let rep = 0; rep < 3; rep++) {
      const t0 = performance.now();
      parsedSample = await parseCsvText(csvText, { format: 'csv' });
      parseTimes.push(Number((performance.now() - t0).toFixed(2)));
    }
    const dist: Record<string, number> = {};
    for (const c of parsedSample.schema) dist[c.logicalType] = (dist[c.logicalType] ?? 0) + 1;
    console.info('SCHEMA_DIST:', JSON.stringify(dist));
    console.info('PARSE_MS:', JSON.stringify(stats(parseTimes)));

    const sampledTimes: number[] = [];
    for (let rep = 0; rep < 3; rep++) {
      const t0 = performance.now();
      profileDataset({
        datasetId: 'bench_350k',
        schema: parsedSample.schema,
        rows: parsedSample.rows,
        acceptedCount: parsedSample.acceptedCount,
        rejectedCount: parsedSample.rejectedCount,
        sampleLimit: 100_000,
        seed: SEED,
      });
      sampledTimes.push(Number((performance.now() - t0).toFixed(2)));
    }
    console.info('SAMPLED_100K_MS:', JSON.stringify(stats(sampledTimes)));

    const exactTimes: number[] = [];
    for (let rep = 0; rep < 3; rep++) {
      const t0 = performance.now();
      profileDataset({
        datasetId: 'bench_350k_exact',
        schema: parsedSample.schema,
        rows: parsedSample.rows,
        acceptedCount: parsedSample.acceptedCount,
        rejectedCount: parsedSample.rejectedCount,
        sampleLimit: parsedSample.rows.length,
        seed: SEED,
      });
      exactTimes.push(Number((performance.now() - t0).toFixed(2)));
    }
    console.info('EXACT_350K_MS:', JSON.stringify(stats(exactTimes)));

    const corruptRows = generate350kRows(true);
    const schema: Column[] = parsedSample.schema;
    const pack: RulePack = {
      schemaVersion: '1.0.0',
      id: 'pack_350k_corrupt',
      name: '350K Corrupted Detection Suite',
      description: '',
      version: '1.0.0',
      isSyntheticStarter: false,
      rules: [
        { id: 'r_cust', name: 'Customer_ID not blank', description: '', columns: ['Customer_ID'], operator: 'not_blank', params: {}, severity: 'error', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
        { id: 'r_ord', name: 'Order_ID unique', description: '', columns: ['Order_ID'], operator: 'unique_key', params: {}, severity: 'critical', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
        { id: 'r_age', name: 'Age 0..120', description: '', columns: ['Age'], operator: 'numeric_range', params: { min: 0, max: 120 }, severity: 'error', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
        { id: 'r_profit', name: 'Profit = Sales - Cost', description: '', columns: ['Profit'], operator: 'cross_column_expression', params: { expression: 'ABS(Profit - (Sales - Cost)) <= 0.01' }, severity: 'critical', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
        { id: 'r_sales', name: 'Sales >= 0', description: '', columns: ['Sales'], operator: 'numeric_range', params: { min: 0 }, severity: 'error', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
        { id: 'r_date', name: 'Order_Date valid ISO', description: '', columns: ['Order_Date'], operator: 'type_check', params: { targetType: 'date' }, severity: 'error', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
        { id: 'r_rating', name: 'Rating 1..5', description: '', columns: ['Customer_Rating'], operator: 'numeric_range', params: { min: 1, max: 5 }, severity: 'warning', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
        { id: 'r_bool', name: 'Returning Customer bool', description: '', columns: ['Is_Returning_Customer'], operator: 'type_check', params: { targetType: 'boolean' }, severity: 'error', nullPolicy: 'fail_on_null', enabled: true, threshold: { maxFailureCount: 0 }, version: '1.0.0' },
      ],
    };

    const tVal0 = performance.now();
    const run = executeRulePack({
      runId: 'run_350k_corrupt',
      datasetId: 'bench_350k_corrupt',
      datasetFingerprint: 'sha256:synthetic',
      schema,
      rows: corruptRows,
      rulePack: pack,
    });
    const valMs = Number((performance.now() - tVal0).toFixed(2));
    console.info('VAL_350K_MS:', valMs, 'SCOPE:', run.sampling.exactness, 'DISTINCT_AFFECTED:', run.distinctAffectedRows);
    for (const r of run.results) {
      console.info(`RULE_${r.ruleId}: failed=${r.failedCount} ms=${r.durationMs}`);
    }

    expect(run.sampling.exactness).toBe('EXACT');
    expect(run.distinctAffectedRows).toBe(1275);
    expect(run.totalViolationEvents).toBe(1375); // 1275 injected + 100 cascading profit failures on negative-sales rows
    expect(run.results.find((r) => r.ruleId === 'r_cust')!.failedCount).toBe(500);
    expect(run.results.find((r) => r.ruleId === 'r_ord')!.failedCount).toBe(250);
    expect(run.results.find((r) => r.ruleId === 'r_age')!.failedCount).toBe(150);
    expect(run.results.find((r) => r.ruleId === 'r_profit')!.failedCount).toBe(225);
    expect(run.results.find((r) => r.ruleId === 'r_sales')!.failedCount).toBe(100);
    expect(run.results.find((r) => r.ruleId === 'r_date')!.failedCount).toBe(75);
    expect(run.results.find((r) => r.ruleId === 'r_rating')!.failedCount).toBe(50);
    expect(run.results.find((r) => r.ruleId === 'r_bool')!.failedCount).toBe(25);
  }, 120_000);
});
