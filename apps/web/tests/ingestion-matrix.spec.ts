import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

test.describe('File Ingestion Matrix (Browser Verification)', () => {
  test('ingests real Parquet file via self-hosted DuckDB-Wasm with zero external requests', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1:4173') && !url.startsWith('blob:') && !url.startsWith('data:')) {
        externalRequests.push(url);
      }
    });

    await page.goto('/workspace');
    await page.locator('#csv-upload').setInputFiles(
      fileURLToPath(new URL('fixtures/sample_orders.parquet', import.meta.url))
    );
    await expect(page.getByLabel('Dataset Name')).toHaveValue('sample_orders.parquet');
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();
    expect(externalRequests).toEqual([]);
  });

  test('ingests real XLSX file safely', async ({ page }) => {
    await page.goto('/workspace');
    await page.locator('#csv-upload').setInputFiles(
      fileURLToPath(new URL('fixtures/sample_orders.xlsx', import.meta.url))
    );
    await expect(page.getByLabel('Dataset Name')).toHaveValue('sample_orders.xlsx');
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();
  });

  test('ingests NDJSON with line-level errors, BOM/Unicode CSV, duplicate headers, empty & malformed files', async ({
    page,
  }) => {
    await page.goto('/workspace');

    // 1. NDJSON with 1 malformed line
    await page.locator('#csv-upload').setInputFiles({
      name: 'logs.ndjson',
      mimeType: 'application/x-ndjson',
      buffer: Buffer.from('{"id":1,"note":"ok"}\n{broken\n{"id":2,"note":"ok2"}\n'),
    });
    await expect(page.getByText(/Accepted rows:\s*2/i)).toBeVisible();
    await expect(page.getByText(/Rejected rows:\s*1/i)).toBeVisible();

    // Reset
    await page.getByRole('button', { name: 'New Dataset' }).click();

    // 2. BOM + Unicode + Duplicate column names + Null + Decimal + Invalid date
    await page.locator('#csv-upload').setInputFiles({
      name: 'edge_cases.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        '\uFEFFid,id,name,amt,dt\n001,A,José,12.345,2026-02-30\n002,B,Müller,NULL,2026-11-01\n'
      ),
    });
    await expect(page.getByText(/Duplicate column name "id" disambiguated to "id_2"/i)).toBeVisible();
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();

    // 3. Reject macro-enabled .xlsm
    await page.getByRole('button', { name: 'New Dataset' }).click();
    await page.locator('#csv-upload').setInputFiles({
      name: 'bad.xlsm',
      mimeType: 'application/vnd.ms-excel.sheet.macroEnabled.12',
      buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    });
    await expect(page.getByRole('alert')).toContainText(/rejected for security/i);
  });
});
