import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Product Positioning & Ecosystem Comparison', () => {
  test('homepage renders positioning, 99.98% gate demo, synthetic evidence, and workflow roles', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /Why DataVerity\?/i })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Why a 99\.98% Quality Score Can Still Fail/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Tested with Realistic Synthetic Data Workloads/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /How DataVerity Fits Into the Data Quality Ecosystem/i }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: /Built for Your Workflow/i })).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test('/compare renders 8-tool ecosystem matrix, passes axe, and is in sitemap.xml', async ({
    page,
    request,
  }) => {
    await page.goto('/compare');
    await expect(
      page.getByRole('heading', { name: /DataVerity vs Traditional Data Quality Tools/i }),
    ).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Great Expectations' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Python / Pandas' })).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('https://dataverity.dattasable.com/compare');
  });
});
