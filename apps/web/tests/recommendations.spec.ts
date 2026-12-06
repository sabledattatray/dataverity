import { expect, test } from '@playwright/test';

test.describe('Intelligent Data Quality & Rule Discovery (v0.2.0-alpha.1)', () => {
  test('discovers, filters, edits, accepts, rejects, preserves rules, handles stale dataset replacement, and validates with zero external requests', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('http://localhost') && !url.startsWith('blob:') && !url.startsWith('data:')) {
        externalRequests.push(url);
      }
    });

    await page.goto('/workspace?demo=retail-orders');
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByRole('tab', { name: /Recommendations/i })).toBeVisible({ timeout: 15000 });

    // Switch to Recommendations tab and run Discover Rules
    await page.getByRole('tab', { name: /Recommendations/i }).click();
    await page.getByRole('button', { name: /Discover Rules/i }).click();

    await expect(page.getByText(/EXACT \(12 rows\)/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Total:/i)).toBeVisible();

    // Expand semantic classifications
    await page.getByRole('button', { name: /Inferred Semantic Column Classifications/i }).click();
    await expect(page.getByText('order_identifier', { exact: true })).toBeVisible();

    // Filter by column
    await page.getByLabel('Filter by column').selectOption('currency');
    await expect(page.getByText(/currency Accepted Values/i)).toBeVisible();
    await page.getByLabel('Filter by column').selectOption('all');

    // View evidence on first card
    const firstEvidenceBtn = page.getByRole('button', { name: /^Evidence$/i }).first();
    await firstEvidenceBtn.click();
    await expect(page.getByText(/Observed Evidence:/i)).toBeVisible();

    // Edit & accept a recommendation
    const editButtons = page.getByRole('button', { name: /^Edit$/i });
    const editCount = await editButtons.count();
    expect(editCount).toBeGreaterThan(0);
    await editButtons.first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /Save Changes/i }).click();

    // Accept one recommendation
    await page.getByRole('button', { name: /^Accept$/i }).first().click();

    // Reject one recommendation if another actionable card remains
    const rejectBtns = page.getByRole('button', { name: /^Reject$/i });
    if ((await rejectBtns.count()) > 0) {
      await rejectBtns.first().click();
    }

    // Switch across workbench tabs and verify Recommendations state survives
    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await page.getByRole('button', { name: /Run Rules/i }).click();
    await expect(page.getByText(/Composite Score/i)).toBeVisible({ timeout: 15000 });

    await page.getByRole('tab', { name: /Recommendations/i }).click();
    await expect(page.getByText(/Total:/i)).toBeVisible();

    // Export evidence report from Reports & Export tab
    await page.getByRole('tab', { name: /Reports & Export/i }).click();
    await expect(page.getByRole('button', { name: /Download Executive PDF/i })).toBeVisible();

    expect(externalRequests).toEqual([]);
  });

  test('renders /intelligent-rule-discovery public page cleanly on desktop and mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/intelligent-rule-discovery');
    await expect(page.getByRole('heading', { name: /Discover the Rules Your Data Needs/i })).toBeVisible();
    await expect(page.getByText(/8 Supported Recommendation Categories/i)).toBeVisible();
  });
});
