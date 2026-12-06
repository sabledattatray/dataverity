import { PDFDocument, PageSizes, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import type { ReportModel } from '@dataverity/contracts';

/**
 * Normalizes strings for pdf-lib StandardFonts (WinAnsi encoding) so Unicode
 * characters outside WinAnsi never throw during PDF rendering.
 */
function toPdfSafeText(input: string, maxLen = 96): string {
  const normalized = input
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  return normalized.length > maxLen ? normalized.slice(0, maxLen - 3) + '...' : normalized;
}

export async function generateExecutivePdf(report: ReportModel): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`DataVerity Quality Report - ${toPdfSafeText(report.datasetName, 60)}`);
  doc.setAuthor('DataVerity Local Workbench');
  doc.setCreator('DataVerity');
  doc.setProducer('pdf-lib');
  doc.setCreationDate(new Date(report.createdAt));

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await doc.embedFont(StandardFonts.Courier);

  const [pageW, pageH] = PageSizes.A4;
  const marginX = 42;
  const topY = pageH - 48;
  const bottomY = 48;
  const contentW = pageW - marginX * 2;

  let page: PDFPage = doc.addPage(PageSizes.A4);
  let y = topY;

  const newPage = () => {
    page = doc.addPage(PageSizes.A4);
    y = topY;
  };

  const ensureSpace = (needed: number, onPageBreak?: () => void) => {
    if (y - needed < bottomY) {
      newPage();
      onPageBreak?.();
    }
  };

  const drawTextLine = (
    text: string,
    opts: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; x?: number; gap?: number } = {}
  ) => {
    const size = opts.size ?? 9.5;
    const gap = opts.gap ?? size + 4;
    ensureSpace(gap);
    page.drawText(toPdfSafeText(text, 120), {
      x: opts.x ?? marginX,
      y,
      size,
      font: opts.font ?? fontRegular,
      color: opts.color ?? rgb(0.06, 0.09, 0.16),
    });
    y -= gap;
  };

  const drawSectionHeader = (title: string) => {
    ensureSpace(28);
    y -= 6;
    page.drawText(toPdfSafeText(title, 80), {
      x: marginX,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0.11, 0.31, 0.85),
    });
    y -= 6;
    page.drawLine({
      start: { x: marginX, y },
      end: { x: marginX + contentW, y },
      thickness: 0.75,
      color: rgb(0.8, 0.84, 0.88),
    });
    y -= 14;
  };

  // Header Banner
  drawTextLine('DataVerity - Data Quality & Profiling Evidence Report', {
    size: 16,
    font: fontBold,
    gap: 20,
  });
  drawTextLine(
    `Report ID: ${report.id}  |  UTC: ${report.createdAt}  |  App: ${report.appVersion}  |  Engine: ${report.engineVersion}`,
    { size: 8, font: fontMono, color: rgb(0.3, 0.36, 0.44), gap: 12 }
  );
  drawTextLine(
    `Dataset: ${report.datasetName}  |  Fingerprint: ${report.datasetFingerprint.slice(0, 32)}...`,
    { size: 8.5, font: fontMono, color: rgb(0.2, 0.25, 0.33), gap: 16 }
  );

  // Executive Summary
  drawSectionHeader('1. Executive Summary');
  const p = report.profile;
  drawTextLine(
    `Rows: ${p.rowCount.toLocaleString()} (${p.sampling.exactness})  |  Columns: ${p.columnCount}  |  Null Cells: ${p.totalNullCells.toLocaleString()}  |  Duplicate Groups: ${p.duplicateRowGroups} (${p.excessDuplicateRows} excess)`
  );
  drawTextLine(
    `Accepted Rows: ${p.acceptedCount.toLocaleString()}  |  Rejected Rows: ${p.rejectedCount.toLocaleString()}  |  Profiling Duration: ${p.durationMs} ms`
  );

  if (report.scorecard) {
    const sc = report.scorecard;
    drawTextLine(
      `Composite Score: ${sc.compositeScore !== null ? `${sc.compositeScore}%` : 'N/A'}  |  Coverage: ${sc.assessedDimensions}/${sc.totalDimensions} dimensions  |  Release Blocked: ${sc.releaseBlocked ? 'YES (Critical Failure)' : 'NO'}`,
      { font: fontBold }
    );
  }

  // Quality Dimensions Table
  if (report.scorecard) {
    drawSectionHeader('2. Quality Dimensions & Coverage');
    const drawDimHeader = () => {
      page.drawRectangle({
        x: marginX,
        y: y - 4,
        width: contentW,
        height: 16,
        color: rgb(0.95, 0.96, 0.98),
      });
      page.drawText('Dimension', { x: marginX + 4, y, size: 8.5, font: fontBold });
      page.drawText('Score', { x: marginX + 120, y, size: 8.5, font: fontBold });
      page.drawText('Num / Denom', { x: marginX + 190, y, size: 8.5, font: fontBold });
      page.drawText('Notes', { x: marginX + 300, y, size: 8.5, font: fontBold });
      y -= 18;
    };
    ensureSpace(22);
    drawDimHeader();
    for (const d of report.scorecard.dimensions) {
      ensureSpace(16, drawDimHeader);
      page.drawText(toPdfSafeText(d.dimension, 20), { x: marginX + 4, y, size: 8.5, font: fontRegular });
      page.drawText(d.score !== null ? `${d.score}%` : 'N/A', { x: marginX + 120, y, size: 8.5, font: fontMono });
      page.drawText(`${d.numerator}/${d.denominator}`, { x: marginX + 190, y, size: 8.5, font: fontMono });
      page.drawText(toPdfSafeText(d.exclusionNotes, 42), { x: marginX + 300, y, size: 8, font: fontRegular });
      y -= 14;
    }
  }

  // Profile Findings (Repeating Table Headers)
  drawSectionHeader('3. Column Profile Findings');
  const drawColHeader = () => {
    page.drawRectangle({
      x: marginX,
      y: y - 4,
      width: contentW,
      height: 16,
      color: rgb(0.95, 0.96, 0.98),
    });
    page.drawText('Column', { x: marginX + 4, y, size: 8.5, font: fontBold });
    page.drawText('Type', { x: marginX + 150, y, size: 8.5, font: fontBold });
    page.drawText('Nulls', { x: marginX + 220, y, size: 8.5, font: fontBold });
    page.drawText('Blanks', { x: marginX + 265, y, size: 8.5, font: fontBold });
    page.drawText('Distinct', { x: marginX + 315, y, size: 8.5, font: fontBold });
    page.drawText('Invalid', { x: marginX + 370, y, size: 8.5, font: fontBold });
    page.drawText('Min / Max', { x: marginX + 420, y, size: 8.5, font: fontBold });
    y -= 18;
  };
  ensureSpace(22);
  drawColHeader();

  for (const col of p.columns) {
    ensureSpace(16, drawColHeader);
    page.drawText(toPdfSafeText(col.columnName, 24), { x: marginX + 4, y, size: 8, font: fontMono });
    page.drawText(col.logicalType, { x: marginX + 150, y, size: 8, font: fontMono });
    page.drawText(String(col.nullCount), { x: marginX + 220, y, size: 8, font: fontMono });
    page.drawText(String(col.blankCount), { x: marginX + 265, y, size: 8, font: fontMono });
    page.drawText(String(col.distinctCount), { x: marginX + 315, y, size: 8, font: fontMono });
    page.drawText(String(col.invalidConversionCount), { x: marginX + 370, y, size: 8, font: fontMono });
    const rangeStr = col.min !== null ? `${col.min}..${col.max}` : 'N/A';
    page.drawText(toPdfSafeText(rangeStr, 18), { x: marginX + 420, y, size: 8, font: fontMono });
    y -= 14;
  }

  // Rule Outcomes
  if (report.runSnapshot) {
    drawSectionHeader('4. Rule Execution Outcomes');
    const mask = report.redactionConfig.maskSampleValues;
    drawTextLine(
      `Run ID: ${report.runSnapshot.id}  |  Status: ${report.runSnapshot.status}  |  Sample Redaction: ${mask ? 'MASKED (default)' : 'RAW (opt-in)'}`,
      { size: 8.5, font: fontMono }
    );
    for (const r of report.runSnapshot.results) {
      ensureSpace(16);
      drawTextLine(
        `[${r.status}] (${r.severity}) ${r.ruleName} - Passed ${r.passedCount}/${r.evaluatedCount}, Failed ${r.failedCount} | ${r.reason}`,
        { size: 8.5 }
      );
    }
  }

  // Reconciliation
  if (report.reconciliation) {
    const rec = report.reconciliation;
    drawSectionHeader('5. Source-to-Target Reconciliation');
    drawTextLine(
      `Status: ${rec.status}  |  Matched Equal: ${rec.matchedEqualCount}  |  Matched Diff: ${rec.matchedDifferentCount}  |  Source Only: ${rec.sourceOnlyCount}  |  Target Only: ${rec.targetOnlyCount}`
    );
  }

  // Methodology & Independent Notice
  drawSectionHeader('Methodology, Limitations & Notice');
  drawTextLine(`Sampling: ${p.sampling.method} (${p.sampling.estimator}) - ${p.sampling.limitations}`, {
    size: 8.5,
  });
  drawTextLine(report.limitationsNote, { size: 8.5 });
  drawTextLine(
    'Independent Open-Source Notice: Generated locally by DataVerity (MIT). Results reflect observed dataset checks, not regulatory or vendor certification.',
    { size: 8, color: rgb(0.35, 0.4, 0.48) }
  );

  // Add Page Numbers to all pages
  const pages = doc.getPages();
  const total = pages.length;
  pages.forEach((pg, idx) => {
    pg.drawText(`Page ${idx + 1} of ${total}`, {
      x: pageW - marginX - 60,
      y: 24,
      size: 8,
      font: fontMono,
      color: rgb(0.4, 0.45, 0.52),
    });
  });

  return doc.save();
}
