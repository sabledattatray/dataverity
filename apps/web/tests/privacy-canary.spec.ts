import { test, expect } from '@playwright/test';

test.describe('Network Privacy Canary Regression', () => {
  test('never transmits imported canary dataset values in outgoing requests', async ({ page }) => {
    const canaries = ['CANARY_SECRET_ORDER_998123', 'CANARY_CUSTOMER_PII_77410'];
    const outgoing: Array<{ url: string; postData: string | null }> = [];
    const externalUrls: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      const postData = req.postData();
      outgoing.push({ url, postData });
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('http://localhost') && !url.startsWith('data:') && !url.startsWith('blob:')) {
        externalUrls.push(url);
      }
    });

    await page.goto('/workspace');

    const csvPayload = [
      'Order_ID,Customer_Code,Sales',
      `${canaries[0]},${canaries[1]},125.50`,
      'ORD-2,CUST-2,200.00',
    ].join('\n');

    const fileInput = page.locator('#csv-upload');
    await fileInput.setInputFiles({
      name: 'canary-privacy-test.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvPayload, 'utf8'),
    });

    await expect(page.getByRole('button', { name: /Confirm Schema & Profile/i })).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();

    await expect(page.getByText(/Dataset \/ Profiled/i)).toBeVisible({ timeout: 10000 });
    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await page.getByRole('button', { name: /Add Rule/i }).click();
    await page.getByRole('button', { name: /Run Rules/i }).click();
    await expect(page.getByText(/Run Status/i)).toBeVisible({ timeout: 10000 });

    expect(externalUrls).toEqual([]);
    for (const req of outgoing) {
      for (const canary of canaries) {
        expect(req.url).not.toContain(canary);
        if (req.postData) {
          expect(req.postData).not.toContain(canary);
        }
      }
    }
  });
});
