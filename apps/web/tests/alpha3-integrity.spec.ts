import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import rootPkg from '../../../package.json' with { type: 'json' };

test.describe('Alpha.3 Workspace, Validation Integrity & Evidence Reporting', () => {
  test('prevents incompatible starter auto-run, shows Not Assessed, supports AST rules, compact footer, and dynamic appVersion', async ({
    page,
  }) => {
    await page.goto('/workspace');

    // Compact workspace footer instead of full marketing footer
    const footer = page.locator('footer');
    await expect(footer).toContainText(/Browser-Local Workbench/i);

    const csv = [
      'Order_ID,Customer_ID,Quantity,Unit_Price,Total_Amount',
      'ORD-1001,CUST-01,2,25.00,50.00',
      'ORD-1002,CUST-02,3,10.00,30.00',
    ].join('\n');

    await page.locator('#csv-upload').setInputFiles({
      name: '01_clean_1000_subset.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv, 'utf8'),
    });

    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();

    // Navigate to Rules & Quality Score
    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();

    // Should NOT auto-select incompatible Sales Orders Starter Pack
    await expect(page.getByLabel('Rule Pack:')).toHaveValue('custom-pack');
    await expect(page.getByText('Quality Score: Not Assessed')).toBeVisible();

    // Selecting starter pack on incompatible schema triggers compatibility warning + safe mapping button
    await page.getByLabel('Rule Pack:').selectOption({ index: 1 });
    await expect(page.getByText('Schema Compatibility Warning')).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Apply Safe Case-Insensitive Mapping/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /Apply Safe Case-Insensitive Mapping/i }).click();

    // Switch back to Custom Rule Pack and confirm replacement, then add an AST cross-column expression rule
    await page.getByLabel('Rule Pack:').selectOption('custom-pack');
    await page.getByRole('button', { name: /Confirm Replace/i }).click();
    await page.getByLabel('Operator').selectOption('cross_column_expression');
    await page
      .getByLabel(/Expression/i)
      .fill('Total_Amount == Quantity * Unit_Price');
    await page.getByRole('button', { name: /Add Rule/i }).click();

    await expect(page.getByText('Compatible', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Run Rules \(1 active\)/i }).click();
    await expect(page.getByText('Composite Score')).toBeVisible();

    // Check Reports & Export dynamic appVersion
    await page.getByRole('tab', { name: /Reports & Export/i }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download JSON/i }).click(),
    ]);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const reportJson = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
      appVersion: string;
    };
    expect(reportJson.appVersion).toBe(rootPkg.version);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
});
