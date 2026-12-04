import { expect, test } from '@playwright/test';

test.describe('Phase 2: Formats, Rules & Quality Scorecard E2E', () => {
  test('executes starter rule pack on synthetic demo and renders transparent quality scorecard', async ({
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
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();

    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await page.getByRole('button', { name: /Run Rules/i }).click();

    await expect(page.getByText(/Release Blocked:/i)).toBeVisible();
    await expect(page.getByText('Composite Score')).toBeVisible();
    await expect(page.getByText('3 / 6')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Unique Order ID' }).nth(1)).toBeVisible();

    expect(externalRequests).toEqual([]);
  });

  test('imports local JSON array file and profiles it locally', async ({ page }) => {
    await page.goto('/workspace');
    const fileInput = page.locator('#csv-upload');
    await fileInput.setInputFiles({
      name: 'events.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify([
          { event_id: '001', amount: 10.5 },
          { event_id: '002', amount: 20.0 },
        ])
      ),
    });

    await expect(page.getByLabel('Dataset Name')).toHaveValue('events.json');
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();
  });
});
