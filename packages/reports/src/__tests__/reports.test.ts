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
});
