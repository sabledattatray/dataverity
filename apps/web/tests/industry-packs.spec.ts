import { expect, test } from '@playwright/test';

const BANKING_CORRUPTED_CSV = [
  'Loan_ID,Customer_ID,Branch_ID,Branch_Name,Loan_Amount,Paid_Amount,Outstanding,Disbursement_Date,Due_Date,Loan_Status,Risk_Rating,Customer_Age,Interest_Rate,DPD,Currency,Is_Active',
  'LN-1001,CIF00101,BR-01,Mumbai Main,100000.00,25000.00,75000.00,2026-01-10,2027-01-10,ACTIVE,LOW,34,11.50,0,INR,true',
  'LN-1001,,BR-01,Mumbai South,50000.00,10000.00,35000.00,2026-06-01,2026-01-01,ACTIVE,LOW,150,12.00,-5,INR,true',
  'LN-1003,CIF00103,BR-02,Pune West,-5000.00,0.00,-5000.00,2026-03-05,2027-03-05,UNKNOWN,LOW,29,13.25,15,INR,true',
].join('\n');

const LOGISTICS_CSV = [
  'AWB,Order_ID,Origin_Hub,Dest_Hub,Shipment_Status,Payment_Mode,COD_Amount',
  'AWB-1001,ORD-01,HUB-BOM,HUB-PNQ,DELIVERED,COD,1200.00',
  'AWB-1002,ORD-02,HUB-BOM,HUB-DEL,IN_TRANSIT,PREPAID,0.00',
].join('\n');

test.describe('Industry Rule Packs & Smart Column Mapping (v0.2.0-alpha.2)', () => {
  test('maps Banking Loan Portfolio, confirms grain, applies rules, validates, handles stale remapping, with zero external requests', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (
        !url.startsWith('http://127.0.0.1') &&
        !url.startsWith('http://localhost') &&
        !url.startsWith('blob:') &&
        !url.startsWith('data:')
      ) {
        externalRequests.push(url);
      }
    });

    await page.goto('/workspace');
    await page.locator('#csv-upload').setInputFiles({
      name: 'banking_loans_corrupted.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(BANKING_CORRUPTED_CSV, 'utf8'),
    });

    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByRole('tab', { name: /Industry Packs/i })).toBeVisible({ timeout: 15000 });

    // Switch to Industry Packs tab
    await page.getByRole('tab', { name: /Industry Packs/i }).click();
    await expect(page.getByText(/1\. Industry Rule Pack Library/i)).toBeVisible();

    // Confirm dataset grain (One row per loan)
    await page.getByLabel(/I confirm this dataset matches the selected business grain/i).check();
    await expect(page.getByText('Grain Confirmed')).toBeVisible();

    // Auto-map suggestions & apply ready rules
    await page.getByRole('button', { name: /Auto-Map Suggestions/i }).click();
    const applyBtn = page.getByRole('button', { name: /Apply Ready Rules/i });
    await expect(applyBtn).toBeEnabled();
    await applyBtn.click();
    await expect(page.getByText(/Industry Rules Applied/i)).toBeVisible();

    // Switch to Rules & Quality Score and execute validation
    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await page.getByRole('button', { name: /Run Rules/i }).click();
    await expect(page.getByText(/Composite Score/i)).toBeVisible({ timeout: 15000 });

    // Replace dataset and verify stale mapping notice appears
    await page.getByRole('button', { name: /New Dataset/i }).click();
    await page.locator('#csv-upload').setInputFiles({
      name: 'logistics_shipments.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(LOGISTICS_CSV, 'utf8'),
    });
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await page.getByRole('tab', { name: /Industry Packs/i }).click();
    await expect(page.getByText(/Dataset Changed — Remap Required/i)).toBeVisible();

    expect(externalRequests).toEqual([]);
  });

  test('renders /industry-rule-packs public SSR page cleanly on mobile and desktop', async ({
    page,
    request,
  }) => {
    // Verify SSR HTML without JS
    const html = await (await request.get('/industry-rule-packs')).text();
    expect(html).toContain('Industry Intelligence for Better Data Quality.');
    expect(html).toContain('<link rel="canonical" href="https://dataverity.dattasable.com/industry-rule-packs" />');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/industry-rule-packs');
    await expect(page.getByRole('heading', { name: /Industry Intelligence for Better Data Quality/i })).toBeVisible();
    await expect(page.getByText('6 Supported Industry Rule Pack Libraries')).toBeVisible();
  });
});
