import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Alpha.2 Profiling UI Corrections', () => {
  test('shows requested vs effective mode, dynamic full-dataset labels, and identifier analysis panel', async ({
    page,
  }) => {
    await page.goto('/workspace');

    const lines = ['order_id,const_flag,amount'];
    for (let i = 0; i < 50; i++) {
      lines.push(`ORD-${String(i + 1).padStart(4, '0')},ACTIVE,${(i + 1) * 10}`);
    }

    await page.locator('#csv-upload').setInputFiles({
      name: 'clean_50.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(lines.join('\n'), 'utf8'),
    });

    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();

    // DV-UX-001: Requested Sample 100,000 vs Effective EXACT banner
    await expect(page.getByText(/Requested vs Effective Mode/i)).toBeVisible();
    await expect(page.getByLabel('Profiling mode')).toHaveValue('100000');

    // DV-UX-002 & DV-UX-004: Dynamic Full-Dataset labels + summary cards
    await expect(page.getByText('Full-Dataset Null Cells')).toBeVisible();
    await expect(page.getByText('Full-Dataset Blank Cells')).toBeVisible();
    await expect(page.getByText('Full-Dataset Invalid Cells')).toBeVisible();
    await expect(page.getByText('Full-Dataset Non-Null Completeness')).toBeVisible();
    await expect(page.getByText('Constant Columns')).toBeVisible();

    // DV-UX-003: Identifier & Candidate Key Analysis panel + toggleable frequency table
    await expect(page.getByText(/Identifier & Candidate Key Analysis/i)).toBeVisible();
    await page.getByRole('button', { name: /Show frequency table/i }).click();
    await expect(page.getByText('Top Values (Full-Dataset)')).toBeVisible();

    const axeLight = await new AxeBuilder({ page }).analyze();
    expect(axeLight.violations).toEqual([]);

    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await page.waitForTimeout(300);
    const axeDark = await new AxeBuilder({ page }).analyze();
    expect(axeDark.violations).toEqual([]);
  });
});
