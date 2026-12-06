import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.describe('Phase 4: Reports, SEO Artifacts & Hardening E2E', () => {
  test('downloads real A4 PDF and JSON report from validated result model', async ({ page }) => {
    await page.goto('/workspace?demo=retail-orders');
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();

    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await page.getByRole('button', { name: /Run Rules/i }).click();
    await expect(page.getByText('Composite Score')).toBeVisible();

    await page.getByRole('tab', { name: /Reports & Export/i }).click();

    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download Executive PDF/i }).click(),
    ]);
    const pdfPath = await pdfDownload.path();
    expect(pdfPath).toBeTruthy();
    const pdfBytes = readFileSync(pdfPath!);
    expect(pdfBytes.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdfBytes.byteLength).toBeGreaterThan(1500);

    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download JSON/i }).click(),
    ]);
    const jsonPath = await jsonDownload.path();
    const jsonObj = JSON.parse(readFileSync(jsonPath!, 'utf8'));
    expect(jsonObj.profile.rowCount).toBe(12);
  });

  test('serves sitemap.xml, robots.txt, and build-info.json without exposing /workspace in sitemap', async ({
    request,
  }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('https://dataverity.dattasable.com/');
    expect(sitemapText).not.toContain('/workspace');

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Disallow: /workspace');

    const buildInfoRes = await request.get('/build-info.json');
    expect(buildInfoRes.status()).toBe(200);
    const info = await buildInfoRes.json();
    expect(info.name).toBe('DataVerity');

    // Verify pre-rendered initial HTML metadata WITHOUT executing JavaScript
    const homeHtml = await (await request.get('/')).text();
    expect(homeHtml).toContain('<link rel="canonical" href="https://dataverity.dattasable.com/" />');
    expect(homeHtml).toContain('application/ld+json');
    expect(homeHtml).toContain('og-image.png');

    const featuresHtml = await (await request.get('/features/index.html')).text();
    expect(featuresHtml).toContain('<title>Features & Capabilities — DataVerity</title>');
    expect(featuresHtml).toContain('<link rel="canonical" href="https://dataverity.dattasable.com/features" />');

    const ogImgRes = await request.get('/og-image.png');
    expect(ogImgRes.status()).toBe(200);
    expect(ogImgRes.headers()['content-type']).toContain('image/png');
  });
});
