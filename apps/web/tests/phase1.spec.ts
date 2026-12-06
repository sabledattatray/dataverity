import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Phase 1: Core Workbench E2E', () => {
  test('homepage renders with canonical/OG SEO tags and passes axe accessibility scan', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Trust your data. Trust your decisions./i })
    ).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://dataverity.dattasable.com/'
    );

    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations).toEqual([]);
  });

  test('synthetic demo runs locally with zero external network requests and accurate profile', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1:4173') && !url.startsWith('blob:') && !url.startsWith('data:')) {
        externalRequests.push(url);
      }
    });

    await page.goto('/workspace?demo=retail-orders');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.getByLabel('Dataset Name')).toHaveValue('retail_orders_synthetic.csv');
    await expect(page.getByText('Synthetic Demo Data')).toBeVisible();

    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();

    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();
    // Verify real computed counts from RETAIL_ORDERS_CSV
    await expect(page.getByText('1 excess rows')).toBeVisible();

    // Switch to Data Explorer, filter, and toggle column visibility
    await page.getByRole('tab', { name: /Data Explorer/i }).click();
    await page.getByLabel('Filter rows across columns').fill('Müller');
    await expect(page.getByText(/Showing 1 of 12 rows/i)).toBeVisible();

    await page.getByRole('button', { name: /Columns \(8\/8\)/i }).click();
    await page.getByLabel('status').uncheck();
    await expect(page.getByRole('button', { name: /Columns \(7\/8\)/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('status')).toBeHidden();

    // Accessibility check on analyzed workspace
    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations).toEqual([]);

    // Zero external network requests
    expect(externalRequests).toEqual([]);
  });

  test('imports local CSV file and preserves leading-zero column as string', async ({ page }) => {
    await page.goto('/workspace');
    const fileInput = page.locator('#csv-upload');
    await fileInput.setInputFiles({
      name: 'accounts.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('acct_id,balance\n00123,100.50\n00456,250.00\n'),
    });

    await expect(page.getByLabel('Dataset Name')).toHaveValue('accounts.csv');
    await expect(page.getByText(/Leading zeros detected/i)).toBeVisible();

    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();
  });
});
