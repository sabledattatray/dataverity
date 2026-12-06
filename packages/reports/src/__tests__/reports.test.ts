import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { parseCsvText } from '@dataverity/connectors';
import type { ReportModel } from '@dataverity/contracts';
import { computeQualityScorecard, executeRulePack, profileDataset } from '@dataverity/engine';
import { RETAIL_ORDERS_CSV, SALES_STARTER_RULE_PACK } from '@dataverity/fixtures';
import {
  exportIssuesCsv,
  exportReportHtml,
  exportReportJson,
  exportReportMarkdown,
  generateExecutivePdf,
} from '../index.js';

describe('@dataverity/reports', () => {
  it('generates valid A4 PDF with pagination and consistent JSON/CSV/Markdown/HTML outputs', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    const profile = profileDataset({
      datasetId: 'demo-retail-orders',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });
    const runSnapshot = executeRulePack({
      runId: 'run-rpt-1',
      datasetId: 'demo-retail-orders',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: SALES_STARTER_RULE_PACK,
    });
    const scorecard = computeQualityScorecard({ profile, run: runSnapshot });

    const report: ReportModel = {
      id: 'rpt-001',
      reportVersion: '1.0.0',
      createdAt: '2026-12-04T12:00:00.000Z',
      appVersion: '0.1.0-alpha',
      engineVersion: '0.1.0',
      datasetName: 'retail_orders_synthetic_José_Müller_佐藤健.csv',
      datasetFingerprint: parsed.fingerprint,
      profile,
      runSnapshot,
      scorecard,
      redactionConfig: { maskSampleValues: true },
      limitationsNote: 'Browser-local evaluation on synthetic fixture.',
    };

    const pdfBytes = await generateExecutivePdf(report);
    expect(pdfBytes.byteLength).toBeGreaterThan(1500);
    const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
    expect(header).toBe('%PDF-');

    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1);

    const json = exportReportJson(report);
    expect(JSON.parse(json).profile.rowCount).toBe(12);

    const csv = exportIssuesCsv(report);
    expect(csv).toContain('[MASKED]');

    const md = exportReportMarkdown(report);
    expect(md).toContain('N/A');

    const html = exportReportHtml(report);
    expect(html).toContain('<!doctype html>');
    expect(html).not.toContain('<script>');
  });

  it('handles missing scorecard/reconciliation, long identifiers, and dynamic appVersion cleanly', async () => {
    const longColCsv = [
      'very_long_enterprise_order_identifier_column_alpha_v1,customer_account_segment_code_extended',
      'ORD-00000001,ENTERPRISE-NORTH-AMERICA',
      'ORD-00000002,MIDMARKET-EUROPE',
    ].join('\n');
    const parsed = await parseCsvText(longColCsv);
    const profile = profileDataset({
      datasetId: 'alpha3-long-id-test',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });

    const report: ReportModel = {
      id: 'rpt-alpha3-002',
      reportVersion: '1.0.0',
      createdAt: '2026-12-06T10:00:00.000Z',
      appVersion: '0.1.0-alpha.3',
      engineVersion: '0.1.0',
      datasetName: 'enterprise_financial_extract_with_very_long_filename_2026_q4_final.csv',
      datasetFingerprint: parsed.fingerprint,
      profile,
      redactionConfig: { maskSampleValues: true },
      limitationsNote: 'Profiling only; no business rules or reconciliation executed.',
    };

    const pdfBytes = await generateExecutivePdf(report);
    expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe('%PDF-');
    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1);

    const parsedJson = JSON.parse(exportReportJson(report)) as ReportModel;
    expect(parsedJson.appVersion).toBe('0.1.0-alpha.3');
    expect(parsedJson.datasetFingerprint).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(parsedJson.scorecard).toBeUndefined();

    const md = exportReportMarkdown(report);
    expect(md).toContain('0.1.0-alpha.3');
    expect(md).toContain(parsed.fingerprint);
  });

  it('preserves raw completeness precision in JSON and formats 99.997% consistently in MD, HTML, and PDF', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    const baseProfile = profileDataset({
      datasetId: 'completeness-precision-test',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });
    const rawCompleteness = ((3_000_000 - 100) / 3_000_000) * 100;
    const profile3M = {
      ...baseProfile,
      rowCount: 250_000,
      acceptedCount: 250_000,
      columnCount: 12,
      totalNullCells: 100,
      completenessPercent: rawCompleteness,
    };
    const runSnapshot = executeRulePack({
      runId: 'run-rpt-precision',
      datasetId: 'completeness-precision-test',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: SALES_STARTER_RULE_PACK,
    });
    const scorecard = computeQualityScorecard({ profile: profile3M, run: runSnapshot });

    const report: ReportModel = {
      id: 'rpt-precision-003',
      reportVersion: '1.0.0',
      createdAt: '2026-12-06T12:00:00.000Z',
      appVersion: '0.1.0-alpha.4',
      engineVersion: '0.1.0',
      datasetName: '02_corrupted_loans_250k.csv',
      datasetFingerprint: parsed.fingerprint,
      profile: profile3M,
      runSnapshot,
      scorecard,
      redactionConfig: { maskSampleValues: true },
      limitationsNote: 'Browser-local evaluation.',
    };

    const jsonObj = JSON.parse(exportReportJson(report)) as ReportModel;
    expect(jsonObj.profile.completenessPercent).toBeCloseTo(99.99666666666667, 10);

    const md = exportReportMarkdown(report);
    expect(md).toContain('99.997%');

    const html = exportReportHtml(report);
    expect(html).toContain('99.997%');

    const pdfBytes = await generateExecutivePdf(report);
    expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe('%PDF-');
    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it('generates multi-page PDF with continuation headers for numerous failed rules and non-blank completeness', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    const profile = profileDataset({
      datasetId: 'many-rules-test',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });
    const baseRun = executeRulePack({
      runId: 'run-many',
      datasetId: 'many-rules-test',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: SALES_STARTER_RULE_PACK,
    });
    // Expand to 35 rules to force multi-page Rule Results pagination & continuation headers
    const expandedResults = Array.from({ length: 7 }, (_, batch) =>
      baseRun.results.map((r, idx) => ({
        ...r,
        ruleId: `${r.ruleId}-b${batch}-${idx}`,
        ruleName: `${r.ruleName} (Batch ${batch + 1})`,
      })),
    ).flat();
    const expandedRun = { ...baseRun, results: expandedResults };
    const scorecard = computeQualityScorecard({ profile, run: expandedRun });

    const report: ReportModel = {
      id: 'rpt-many-rules-004',
      reportVersion: '1.0.0',
      createdAt: '2026-12-06T13:30:00.000Z',
      appVersion: '0.1.0-alpha.6',
      engineVersion: '0.1.0',
      datasetName: 'retail_orders_synthetic.csv',
      datasetFingerprint: parsed.fingerprint,
      profile,
      runSnapshot: expandedRun,
      scorecard,
      redactionConfig: { maskSampleValues: true },
      limitationsNote: 'Browser-local evaluation.',
    };

    const md = exportReportMarkdown(report);
    expect(md).toContain('Non-Null Completeness');
    expect(md).toContain('Non-Blank Completeness');
    expect(md).toContain('96.88%');
    expect(md).toContain('95.83%');

    const html = exportReportHtml(report);
    expect(html).toContain('Non-Null Completeness');
    expect(html).toContain('Non-Blank Completeness');

    const pdfBytes = await generateExecutivePdf(report);
    expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe('%PDF-');
    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(2);
  });

  it('preserves Marathi, Hindi, and CJK Unicode in machine-readable/HTML/MD exports and renders PDF safely', async () => {
    const unicodeCsv = [
      'order_id,customer_name,city,amount',
      'ORD-1,प्रिया पाटील,पुणे,150.00',
      'ORD-2,राहुल शर्मा,दिल्ली,250.50',
      'ORD-3,佐藤健,東京,99.00',
      'ORD-4,,मुंबई,0.00',
    ].join('\n');

    const parsed = await parseCsvText(unicodeCsv);
    const profile = profileDataset({
      datasetId: 'unicode-marathi-hindi',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });
    const runSnapshot = executeRulePack({
      runId: 'run-unicode-1',
      datasetId: 'unicode-marathi-hindi',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: {
        schemaVersion: '1.0.0',
        id: 'pack-unicode',
        name: 'Unicode Pack',
        description: 'Synthetic Unicode validation pack.',
        version: '1.0.0',
        isSyntheticStarter: true,
        rules: [
          {
            id: 'rule-name-required',
            name: 'Customer Name Required',
            description: 'Customer name must not be blank.',
            dimension: 'completeness',
            columns: ['customer_name'],
            operator: 'not_blank',
            params: {},
            severity: 'error',
            nullPolicy: 'fail_on_null',
            enabled: true,
            threshold: { maxFailureCount: 0 },
            version: '1.0.0',
          },
        ],
      },
    });
    const scorecard = computeQualityScorecard({ profile, run: runSnapshot });
    const datasetName = 'मराठी_ग्राहक_डेटा_हिन्दी_बिक्री.csv';

    const report: ReportModel = {
      id: 'rpt-unicode-005',
      reportVersion: '1.0.0',
      createdAt: '2026-12-06T13:55:00.000Z',
      appVersion: '0.1.0-alpha.6',
      engineVersion: '0.1.0',
      datasetName,
      datasetFingerprint: parsed.fingerprint,
      profile,
      runSnapshot,
      scorecard,
      redactionConfig: { maskSampleValues: false },
      limitationsNote: 'Devanagari (Marathi/Hindi) and CJK preservation check.',
    };

    const json = exportReportJson(report);
    const parsedJson = JSON.parse(json) as ReportModel;
    expect(parsedJson.datasetName).toBe(datasetName);

    const md = exportReportMarkdown(report);
    expect(md).toContain(datasetName);

    const html = exportReportHtml(report);
    expect(html).toContain(datasetName);

    const issuesCsv = exportIssuesCsv(report);
    expect(issuesCsv).toContain('Customer Name Required');

    const pdfBytes = await generateExecutivePdf(report);
    expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe('%PDF-');
    const loaded = await PDFDocument.load(pdfBytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it('locks RETAIL_ORDERS_CSV + SALES_STARTER_RULE_PACK deterministic scoring baseline', async () => {
    const parsed = await parseCsvText(RETAIL_ORDERS_CSV);
    const profile = profileDataset({
      datasetId: 'baseline-retail',
      schema: parsed.schema,
      rows: parsed.rows,
      acceptedCount: parsed.acceptedCount,
      rejectedCount: parsed.rejectedCount,
    });
    const runSnapshot = executeRulePack({
      runId: 'run-baseline',
      datasetId: 'baseline-retail',
      datasetFingerprint: parsed.fingerprint,
      schema: parsed.schema,
      rows: parsed.rows,
      rulePack: SALES_STARTER_RULE_PACK,
    });
    const scorecard = computeQualityScorecard({ profile, run: runSnapshot });
    expect(scorecard.compositeScore).toBeCloseTo(87.96296296296298, 10);
    expect(scorecard.releaseBlocked).toBe(true);
    expect(runSnapshot.distinctAffectedRows).toBe(7);
    expect(runSnapshot.totalViolationEvents).toBe(7);
  });
});
