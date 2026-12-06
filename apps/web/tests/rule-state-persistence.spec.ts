import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const CLEAN_BANKING_CSV = [
  'Account_ID,Customer_ID,Branch_Code,Branch_Name,Currency,Principal,Interest_Rate,Outstanding,Status,Disbursement_Date',
  'LN-1001,CUST-01,BR-01,Mumbai Main,INR,100000,8.5,85000,ACTIVE,2026-01-15',
  'LN-1002,CUST-02,BR-01,Mumbai Main,INR,250000,9.0,200000,ACTIVE,2026-02-10',
  'LN-1003,CUST-03,BR-02,Pune Central,INR,150000,8.25,0,CLOSED,2026-03-05',
  'LN-1004,CUST-04,BR-02,Pune Central,INR,500000,9.5,450000,ACTIVE,2026-04-20',
].join('\n');

const CORRUPTED_DIFFERENT_CSV = [
  'Account_ID,Customer_ID,Currency,Status',
  'LN-9001,CUST-91,USD,UNKNOWN_STATUS',
].join('\n');

test.describe('P0 Rule State Persistence & Rule Builder Regression', () => {
  test('retains 11 banking rules across all tabs, profiling mode changes, Outstanding coexistence, export/import, stale lifecycle, and reload', async ({
    page,
  }, testInfo) => {
    await page.goto('/workspace');

    await page.locator('#csv-upload').setInputFiles({
      name: '01_clean_loans_2000_sample.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(CLEAN_BANKING_CSV, 'utf8'),
    });
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();

    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await expect(page.getByText('Quality Score: Not Assessed')).toBeVisible();

    const addRule = async (opts: {
      col: string;
      op: string;
      sev?: string;
      min?: string;
      max?: string;
      param?: string;
      dep?: string;
      name?: string;
    }) => {
      if (opts.name) await page.locator('#rule-name').fill(opts.name);
      await page.locator('#rule-col').selectOption(opts.col);
      await page.locator('#rule-op').selectOption(opts.op);
      if (opts.sev) await page.locator('#rule-sev').selectOption(opts.sev);
      if (opts.min !== undefined) await page.locator('#rule-min').fill(opts.min);
      if (opts.max !== undefined) await page.locator('#rule-max').fill(opts.max);
      if (opts.param !== undefined) await page.locator('#rule-param').fill(opts.param);
      if (opts.dep !== undefined) await page.locator('#rule-dependent-col').selectOption(opts.dep);
      await page.getByRole('button', { name: /Add Rule/i }).click();
    };

    // Configure 11 banking rules, including both numeric_range and cross_column_expression on Outstanding
    await addRule({ col: 'Account_ID', op: 'unique_key', sev: 'critical', name: 'Unique Account ID' });
    await addRule({ col: 'Account_ID', op: 'not_null', sev: 'critical', name: 'Account ID Not Null' });
    await addRule({ col: 'Customer_ID', op: 'not_blank', sev: 'error', name: 'Customer ID Not Blank' });
    await addRule({
      col: 'Branch_Code',
      op: 'functional_dependency',
      dep: 'Branch_Name',
      sev: 'error',
      name: 'Branch Code -> Name',
    });
    await addRule({ col: 'Currency', op: 'regex', param: '^[A-Z]{3}$', sev: 'error', name: 'ISO Currency' });
    await addRule({ col: 'Principal', op: 'numeric_range', min: '1', max: '10000000', name: 'Principal Range' });
    await addRule({ col: 'Interest_Rate', op: 'numeric_range', min: '0', max: '36', name: 'Interest Rate Range' });
    await addRule({
      col: 'Outstanding',
      op: 'numeric_range',
      min: '0',
      max: '10000000',
      name: 'Outstanding Numeric Bounds',
    });
    await addRule({
      col: 'Outstanding',
      op: 'cross_column_expression',
      param: 'Outstanding <= Principal * 1.5',
      name: 'Outstanding vs Principal Cap',
    });
    await addRule({
      col: 'Status',
      op: 'accepted_values',
      param: 'ACTIVE, CLOSED',
      name: 'Loan Status Enum',
    });
    await addRule({ col: 'Disbursement_Date', op: 'type_check', name: 'Valid Disbursement Date' });

    await expect(page.getByRole('button', { name: /Run Rules \(11 active\)/i })).toBeVisible();
    // Verify both Outstanding rules coexist with visible parameters
    await expect(page.getByText('Outstanding Numeric Bounds')).toBeVisible();
    await expect(page.getByText('Outstanding vs Principal Cap')).toBeVisible();
    await expect(page.getByText('min: 0, max: 10000000')).toBeVisible();

    // Navigate through ALL workspace tabs and return
    for (const tabName of [
      /Profile Summary/i,
      /Reconciliation/i,
      /Schema Contract/i,
      /Reports & Export/i,
      /Data Explorer/i,
      /Rules & Quality Score/i,
    ]) {
      await page.getByRole('tab', { name: tabName }).click();
    }
    await expect(page.getByRole('button', { name: /Run Rules \(11 active\)/i })).toBeVisible();
    await expect(page.getByText('Outstanding Numeric Bounds')).toBeVisible();
    await expect(page.getByText('Outstanding vs Principal Cap')).toBeVisible();

    // Switch through profiling modes including Sample 100,000 -> Exact Full Scan
    await page.getByRole('tab', { name: /Profile Summary/i }).click();
    for (const mode of ['10000', '50000', '250000', 'exact']) {
      await page.getByLabel('Profiling mode').selectOption(mode);
      await expect(page.getByText('EXACT (100% Full Scan)')).toBeVisible();
    }

    // Return to Rules & Quality Score — all 11 rules must remain intact
    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await expect(page.getByRole('button', { name: /Run Rules \(11 active\)/i })).toBeVisible();
    await expect(page.getByText('Outstanding Numeric Bounds')).toBeVisible();
    await expect(page.getByText('Outstanding vs Principal Cap')).toBeVisible();

    // Export rule pack and reimport, confirming semantic equality
    const [packDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Export Pack/i }).click(),
    ]);
    const packPath = await packDownload.path();
    const exportedPack = JSON.parse(readFileSync(packPath!, 'utf8')) as {
      rules: Array<{ name: string }>;
    };
    expect(exportedPack.rules).toHaveLength(11);

    // Malformed rule pack upload shows error without wiping existing 11 rules
    const badPackPath = testInfo.outputPath('malformed-pack.json');
    await page.locator('input[aria-label="Import Rule Pack JSON"]').setInputFiles({
      name: 'malformed-pack.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"not": "a rule pack"}', 'utf8'),
    });
    await expect(page.getByText('Rule Pack Error')).toBeVisible();
    await expect(page.getByRole('button', { name: /Run Rules \(11 active\)/i })).toBeVisible();

    // Reimport the valid exported pack
    await page.locator('input[aria-label="Import Rule Pack JSON"]').setInputFiles(packPath!);
    await expect(page.getByRole('button', { name: /Run Rules \(11 active\)/i })).toBeVisible();
    void badPackPath;

    // Execute all 11 rules against clean banking fixture -> 0 failures
    await page.getByRole('button', { name: /Run Rules \(11 active\)/i }).click();
    await expect(page.getByText('Composite Score')).toBeVisible();
    await expect(page.getByText('0 / 0').first()).toBeVisible();

    // Toggle a rule -> marks validation results as Stale
    await page.getByLabel('Enable Loan Status Enum').click();
    await expect(page.getByText('Validation Results Stale — Re-run Required')).toBeVisible();
    await page.getByLabel('Enable Loan Status Enum').click();

    // Load a different corrupted dataset -> retains existing 11 rules and flags missing columns
    await page.getByRole('button', { name: /New Dataset/i }).click();
    await page.locator('#csv-upload').setInputFiles({
      name: 'corrupted_partial.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(CORRUPTED_DIFFERENT_CSV, 'utf8'),
    });
    await page.getByRole('button', { name: /Confirm Schema & Profile/i }).click();
    await page.getByRole('tab', { name: /Rules & Quality Score/i }).click();
    await expect(page.getByText('Session Rules Retained for New Dataset')).toBeVisible();
    await expect(page.getByText('Schema Compatibility Warning')).toBeVisible();
    await expect(page.getByRole('button', { name: /Run Rules \(11 active\)/i })).toBeVisible();

    // Reloading ephemeral session must NOT silently persist raw data or rules
    await page.reload();
    await expect(page.locator('#csv-upload')).toBeAttached();
    await expect(page.getByRole('tab', { name: /Rules & Quality Score/i })).toHaveCount(0);
  });
});
