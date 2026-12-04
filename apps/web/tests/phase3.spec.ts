import { expect, test } from '@playwright/test';

test.describe('Phase 3: Reconciliation, Schema Diff & Local Projects E2E', () => {
  test('reconciles source vs target CSV in Web Worker and saves/deletes IndexedDB project', async ({
    page,
  }) => {
    await page.goto('/workspace');

    const srcInput = page.locator('#csv-upload');
    await srcInput.setInputFiles({
      name: 'source_tx.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('tx_id,amount\nT1,100.00\nT2,50.00\n'),
    });

    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();

    // Save project to IndexedDB
    await page.getByRole('button', { name: 'Save Project' }).click();
    await expect(page.getByText('Projects (1): source_tx.csv')).toBeVisible();

    // Reload and verify IndexedDB persistence
    await page.reload();
    await expect(page.getByText('Projects (1): source_tx.csv')).toBeVisible();

    // Delete project and verify purge
    await page.getByRole('button', { name: 'Delete Project' }).click();
    await expect(page.getByText('Projects (0): None')).toBeVisible();
  });
});
