import { PDFDocument, PageSizes, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import type { ReportModel, RuleResult } from '@dataverity/contracts';
import {
  computeNonBlankCompleteness,
  formatQualityScore,
  formatThroughput,
  getDimensionFailedCount,
  getTotalFailedEvaluations,
} from '@dataverity/engine';

// Precision Blue PDF Palette (§24)
const C_NAVY = rgb(11 / 255, 23 / 255, 57 / 255); // #0B1739
const C_BLUE = rgb(36 / 255, 87 / 255, 230 / 255); // #2457E6
const C_CYAN = rgb(8 / 255, 145 / 255, 178 / 255); // #0891B2
const C_ICE = rgb(245 / 255, 248 / 255, 255 / 255); // #F5F8FF
const C_BORDER = rgb(226 / 255, 232 / 255, 240 / 255); // #E2E8F0
const C_SECONDARY = rgb(71 / 255, 85 / 255, 105 / 255); // #475569
const C_SUCCESS = rgb(21 / 255, 128 / 255, 61 / 255); // #15803D
const C_WARNING = rgb(180 / 255, 83 / 255, 9 / 255); // #B45309
const C_DANGER = rgb(220 / 255, 38 / 255, 38 / 255); // #DC2626

/**
 * Normalizes strings for pdf-lib StandardFonts (WinAnsi encoding) without silent truncation.
 */
function toPdfSafeText(input: string): string {
  return input
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

function buildOperatorRemediation(r: RuleResult): string {
  const countStr = r.failedCount.toLocaleString();
  const cleanReason = r.reason.replace(/\.+$/, '');
  switch (r.operator) {
    case 'unique_key':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Review ${countStr} conflicting identifier(s) and determine whether records represent duplicates or distinct transactions (${cleanReason}).`;
    case 'not_blank':
    case 'not_null':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Investigate ${countStr} missing or whitespace-only value(s) and recover authoritative source values (${cleanReason}).`;
    case 'type_check':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Inspect ${countStr} invalid or unparseable value(s) and standardize supported formats (${cleanReason}).`;
    case 'numeric_range':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Investigate ${countStr} value(s) outside configured numeric bounds (${cleanReason}).`;
    case 'date_range':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Review ${countStr} out-of-range date value(s) against configured bounds (${cleanReason}).`;
    case 'accepted_values':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Inspect ${countStr} unexpected category value(s) not present in the accepted-values list (${cleanReason}).`;
    case 'cross_column_expression':
    case 'cross_column_comparison':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Reconcile ${countStr} row(s) failing cross-column consistency (${cleanReason}).`;
    case 'functional_dependency':
      return `[${r.severity.toUpperCase()}] ${r.ruleName}: Resolve ${countStr} conflicting determinant-to-dependent mapping(s) in source records (${cleanReason}).`;
    default:
      return `[${r.severity.toUpperCase()}] ${r.ruleName} (${r.operator}): Inspect ${countStr} failing evaluation(s) — ${cleanReason}.`;
  }
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const safe = toPdfSafeText(text);
  if (!safe) return [''];
  const words = safe.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, size) <= maxWidth) {
        current = word;
      } else {
        // Hard-wrap long unbroken tokens (e.g., SHA-256 hashes or long identifiers)
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) > maxWidth) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateExecutivePdf(report: ReportModel): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`DataVerity Quality Report - ${toPdfSafeText(report.datasetName)}`);
  doc.setAuthor('DataVerity Local Workbench');
  doc.setCreator('DataVerity');
  doc.setProducer('pdf-lib');
  doc.setCreationDate(new Date(report.createdAt));

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await doc.embedFont(StandardFonts.Courier);

  const [pageW, pageH] = PageSizes.A4;
  const marginX = 40;
  const topY = pageH - 44;
  const bottomY = 46;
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

  const drawWrapped = (
    text: string,
    opts: {
      size?: number;
      font?: PDFFont;
      color?: ReturnType<typeof rgb>;
      x?: number;
      maxWidth?: number;
      lineHeight?: number;
    } = {}
  ) => {
    const size = opts.size ?? 9;
    const font = opts.font ?? fontRegular;
    const x = opts.x ?? marginX;
    const maxWidth = opts.maxWidth ?? contentW - (x - marginX);
    const lineHeight = opts.lineHeight ?? size + 4;
    const lines = wrapText(text, font, size, maxWidth);
    for (const line of lines) {
      ensureSpace(lineHeight);
      page.drawText(line, {
        x,
        y,
        size,
        font,
        color: opts.color ?? C_NAVY,
      });
      y -= lineHeight;
    }
  };

  let sectionNum = 0;
  const drawSectionHeader = (title: string) => {
    sectionNum++;
    ensureSpace(30);
    y -= 6;
    page.drawText(toPdfSafeText(`${sectionNum}. ${title}`), {
      x: marginX,
      y,
      size: 11.5,
      font: fontBold,
      color: C_BLUE,
    });
    y -= 6;
    page.drawLine({
      start: { x: marginX, y },
      end: { x: marginX + contentW, y },
      thickness: 0.85,
      color: C_BORDER,
    });
    y -= 14;
  };

  // Header Banner (Precision Blue)
  page.drawRectangle({
    x: marginX,
    y: y - 40,
    width: contentW,
    height: 52,
    color: C_ICE,
    borderColor: C_BORDER,
    borderWidth: 0.75,
  });
  page.drawText('DataVerity - Data Quality & Profiling Evidence Report', {
    x: marginX + 12,
    y: y - 4,
    size: 14,
    font: fontBold,
    color: C_NAVY,
  });
  page.drawText(
    toPdfSafeText(
      `App: v${report.appVersion}  |  Engine: v${report.engineVersion}  |  UTC: ${report.createdAt}`
    ),
    {
      x: marginX + 12,
      y: y - 20,
      size: 8,
      font: fontMono,
      color: C_SECONDARY,
    }
  );
  page.drawText(toPdfSafeText(`Report ID: ${report.id}  |  Dataset: ${report.datasetName}`), {
    x: marginX + 12,
    y: y - 32,
    size: 8,
    font: fontMono,
    color: C_NAVY,
  });
  y -= 58;

  const p = report.profile;
  const isSampled = p.sampling.exactness === 'SAMPLED';
  const scopePrefix = isSampled ? 'Sample' : 'Full-Dataset';

  // 1. Executive Assessment
  drawSectionHeader('Executive Assessment');
  const completeness = formatQualityScore(p.completenessPercent ?? null, p.totalNullCells);
  const nonBlankCompletenessVal = computeNonBlankCompleteness(p);
  const nonBlankCompletenessStr = formatQualityScore(
    nonBlankCompletenessVal,
    p.totalNullCells + (p.totalBlankCells ?? 0),
  );
  const sc = report.scorecard;
  const rs = report.runSnapshot;
  const totalFailed = sc ? getTotalFailedEvaluations(sc) : 0;
  const compositeStr =
    sc && sc.compositeScore !== null
      ? formatQualityScore(sc.compositeScore, totalFailed)
      : 'Not Assessed';
  const gateLabel = sc
    ? sc.releaseBlocked
      ? 'RELEASE BLOCKED'
      : sc.failedSeverityCounts.error > 0 || rs?.status === 'FAIL'
        ? 'FAIL'
        : 'PASS'
    : 'NOT ASSESSED';
  const gateColor =
    gateLabel === 'RELEASE BLOCKED' || gateLabel === 'FAIL'
      ? C_DANGER
      : gateLabel === 'PASS'
        ? C_SUCCESS
        : C_WARNING;

  // 4 Executive KPI Cards
  ensureSpace(56);
  const cardGap = 8;
  const cardW = (contentW - cardGap * 3) / 4;
  const cardH = 44;
  const kpiCards = [
    {
      label: 'Rows Profiled',
      val: `${p.rowCount.toLocaleString()} / ${p.acceptedCount.toLocaleString()}`,
      sub: `${p.sampling.exactness} (${((p.coverageRatio ?? 1) * 100).toFixed(1)}%)`,
      color: C_NAVY,
    },
    {
      label: `${scopePrefix} Non-Null`,
      val: completeness,
      sub: `Non-blank: ${nonBlankCompletenessStr}`,
      color: p.totalNullCells > 0 ? C_WARNING : C_SUCCESS,
    },
    {
      label: 'Composite Score',
      val: compositeStr,
      sub: sc ? `${sc.assessedDimensions}/${sc.totalDimensions} dims assessed` : 'No rules run',
      color: C_BLUE,
    },
    {
      label: 'Release Gate',
      val: gateLabel,
      sub: sc
        ? `${sc.failedSeverityCounts.critical} crit / ${sc.failedSeverityCounts.error} err`
        : 'Profiling only',
      color: gateColor,
    },
  ];
  kpiCards.forEach((card, idx) => {
    const cx = marginX + idx * (cardW + cardGap);
    page.drawRectangle({
      x: cx,
      y: y - cardH + 10,
      width: cardW,
      height: cardH,
      color: C_ICE,
      borderColor: idx === 3 ? gateColor : C_BORDER,
      borderWidth: idx === 3 ? 1.2 : 0.75,
    });
    page.drawText(toPdfSafeText(card.label), {
      x: cx + 7,
      y: y - 2,
      size: 7,
      font: fontBold,
      color: C_SECONDARY,
    });
    page.drawText(toPdfSafeText(card.val), {
      x: cx + 7,
      y: y - 16,
      size: 10.5,
      font: fontBold,
      color: card.color,
    });
    page.drawText(toPdfSafeText(card.sub), {
      x: cx + 7,
      y: y - 28,
      size: 7,
      font: fontMono,
      color: C_SECONDARY,
    });
  });
  y -= cardH + 6;

  // Performance & Duplicate Distinction summary
  const profThroughput = formatThroughput(p.rowCount, p.durationMs);
  drawWrapped(
    `Profiling Performance: ${p.durationMs} ms (${profThroughput}) across ${p.columnCount} columns  |  ${scopePrefix} Nulls: ${p.totalNullCells.toLocaleString()}  |  Blanks: ${(p.totalBlankCells ?? 0).toLocaleString()}  |  Invalid: ${(p.totalInvalidCells ?? 0).toLocaleString()}`,
    { size: 8.5 }
  );
  drawWrapped(
    `Completeness Metrics: Non-Null Completeness = ${completeness} (formula: (totalCells - nullCells) / totalCells)  |  Non-Null & Non-Blank Completeness = ${nonBlankCompletenessStr}`,
    { size: 8, color: C_SECONDARY }
  );
  const uniqueKeyRules = rs?.results.filter((r) => r.operator === 'unique_key') ?? [];
  const uniqueKeyStatus =
    uniqueKeyRules.length === 0
      ? 'Not Assessed'
      : `${uniqueKeyRules.filter((r) => r.status === 'FAIL').length} failed / ${uniqueKeyRules.length} evaluated`;
  drawWrapped(
    `Duplicate Accounting: Full-Row Duplicate Groups = ${p.duplicateRowGroups} (${p.excessDuplicateRows ?? 0} excess rows)  |  Duplicate Business Key Rules = ${uniqueKeyStatus}`,
    { size: 8.5 }
  );
  if (rs) {
    const valThroughput = formatThroughput(rs.sampling.sampleSize, rs.durationMs);
    const totalEvals = rs.results.reduce((acc, r) => acc + r.evaluatedCount, 0);
    drawWrapped(
      `Validation Performance: ${rs.durationMs} ms (${valThroughput}, ${totalEvals.toLocaleString()} rule-row evaluations)  |  Status: ${gateLabel}`,
      { size: 8.5, font: fontBold, color: gateColor }
    );
  }

  // 2. Dataset Identity & Processing Scope
  drawSectionHeader('Dataset Identity & Processing Scope');
  drawWrapped(`Dataset Name: ${report.datasetName}`, { font: fontMono, size: 8.5 });
  drawWrapped(`SHA-256 Fingerprint: ${report.datasetFingerprint}`, { font: fontMono, size: 8 });
  drawWrapped(
    `Accepted Rows: ${p.acceptedCount.toLocaleString()}  |  Rejected Rows: ${p.rejectedCount.toLocaleString()}  |  Requested Mode: ${p.requestedMode ?? p.profilingMode ?? 'exact'}  |  Effective Mode: ${p.sampling.exactness}`
  );

  // 3. Data Profiling Findings (Adaptive Multi-line Wrapping)
  drawSectionHeader('Data Profiling Findings');
  const colWidths = [132, 54, 40, 42, 46, 42, contentW - 356];
  const drawColHeader = (continued = false) => {
    if (continued) {
      page.drawText('Data Profiling Findings (continued)', {
        x: marginX,
        y,
        size: 8.5,
        font: fontBold,
        color: C_BLUE,
      });
      y -= 13;
    }
    page.drawRectangle({ x: marginX, y: y - 4, width: contentW, height: 16, color: C_ICE });
    const headers = ['Column', 'Type', 'Nulls', 'Blanks', 'Distinct', 'Invalid', 'Min / Max Range'];
    let cx = marginX + 4;
    headers.forEach((h, i) => {
      page.drawText(h, { x: cx, y, size: 8, font: fontBold, color: C_NAVY });
      cx += colWidths[i]!;
    });
    y -= 18;
  };
  ensureSpace(24);
  drawColHeader(false);

  for (const col of p.columns) {
    const nameLines = wrapText(col.columnName, fontMono, 7.5, colWidths[0]! - 6);
    const rangeStr = col.min !== null ? `${col.min} .. ${col.max}` : 'N/A';
    const rangeLines = wrapText(rangeStr, fontMono, 7.5, colWidths[6]! - 4);
    const rowLines = Math.max(nameLines.length, rangeLines.length);
    const rowH = rowLines * 10 + 4;

    ensureSpace(rowH, () => drawColHeader(true));
    const startY = y;
    let cx = marginX + 4;
    nameLines.forEach((ln, li) => {
      page.drawText(ln, { x: cx, y: startY - li * 10, size: 7.5, font: fontMono, color: C_NAVY });
    });
    cx += colWidths[0]!;
    page.drawText(col.logicalType, { x: cx, y: startY, size: 7.5, font: fontMono, color: C_BLUE });
    cx += colWidths[1]!;
    page.drawText(String(col.nullCount), { x: cx, y: startY, size: 7.5, font: fontMono, color: C_NAVY });
    cx += colWidths[2]!;
    page.drawText(String(col.blankCount), { x: cx, y: startY, size: 7.5, font: fontMono, color: C_NAVY });
    cx += colWidths[3]!;
    page.drawText(String(col.distinctCount), { x: cx, y: startY, size: 7.5, font: fontMono, color: C_NAVY });
    cx += colWidths[4]!;
    page.drawText(String(col.invalidConversionCount), {
      x: cx,
      y: startY,
      size: 7.5,
      font: fontMono,
      color: col.invalidConversionCount > 0 ? C_DANGER : C_NAVY,
    });
    cx += colWidths[5]!;
    rangeLines.forEach((ln, li) => {
      page.drawText(ln, { x: cx, y: startY - li * 10, size: 7.5, font: fontMono, color: C_SECONDARY });
    });
    y -= rowH;
  }

  // 4. Business Rule Validation & Quality Score
  drawSectionHeader('Business Rule Validation & Quality Score');
  if (report.scorecard) {
    // Data Quality Dimension Visualization (Horizontal Bar Chart)
    ensureSpace(16 + report.scorecard.dimensions.length * 14);
    page.drawText('Data Quality Dimension Scores', {
      x: marginX,
      y,
      size: 8.5,
      font: fontBold,
      color: C_NAVY,
    });
    y -= 14;
    const barX = marginX + 95;
    const barMaxW = 190;
    for (const d of report.scorecard.dimensions) {
      ensureSpace(14);
      const failed = getDimensionFailedCount(d);
      const label = d.dimension.charAt(0).toUpperCase() + d.dimension.slice(1);
      page.drawText(toPdfSafeText(label), {
        x: marginX + 4,
        y,
        size: 8,
        font: fontRegular,
        color: C_NAVY,
      });
      page.drawRectangle({
        x: barX,
        y: y - 2,
        width: barMaxW,
        height: 8,
        color: C_ICE,
        borderColor: C_BORDER,
        borderWidth: 0.5,
      });
      if (d.assessed && d.score !== null) {
        const fillW = Math.max(2, (Math.min(100, Math.max(0, d.score)) / 100) * barMaxW);
        page.drawRectangle({
          x: barX,
          y: y - 2,
          width: fillW,
          height: 8,
          color: failed > 0 ? C_CYAN : C_BLUE,
        });
        page.drawText(
          `${formatQualityScore(d.score, failed)} (${failed.toLocaleString()} failed)`,
          { x: barX + barMaxW + 8, y, size: 7.5, font: fontMono, color: C_NAVY },
        );
      } else {
        page.drawText('N/A (Not Assessed)', {
          x: barX + barMaxW + 8,
          y,
          size: 7.5,
          font: fontRegular,
          color: C_SECONDARY,
        });
      }
      y -= 13;
    }
    y -= 6;

    const drawDimHeader = () => {
      page.drawRectangle({ x: marginX, y: y - 4, width: contentW, height: 16, color: C_ICE });
      page.drawText('Dimension', { x: marginX + 4, y, size: 8, font: fontBold, color: C_NAVY });
      page.drawText('Score', { x: marginX + 115, y, size: 8, font: fontBold, color: C_NAVY });
      page.drawText('Passed / Evaluated (Failed)', { x: marginX + 175, y, size: 8, font: fontBold, color: C_NAVY });
      page.drawText('Notes', { x: marginX + 305, y, size: 8, font: fontBold, color: C_NAVY });
      y -= 18;
    };
    ensureSpace(22);
    drawDimHeader();
    for (const d of report.scorecard.dimensions) {
      const failed = getDimensionFailedCount(d);
      const noteLines = wrapText(d.exclusionNotes, fontRegular, 7.5, contentW - 310);
      const rowH = Math.max(1, noteLines.length) * 10 + 4;
      ensureSpace(rowH, drawDimHeader);
      page.drawText(toPdfSafeText(d.dimension), { x: marginX + 4, y, size: 8, font: fontRegular, color: C_NAVY });
      page.drawText(formatQualityScore(d.score, failed), { x: marginX + 115, y, size: 8, font: fontMono, color: C_NAVY });
      page.drawText(
        d.assessed ? `${d.numerator}/${d.denominator} (${failed})` : `${d.numerator}/${d.denominator}`,
        { x: marginX + 175, y, size: 7.5, font: fontMono, color: C_NAVY },
      );
      noteLines.forEach((ln, li) => {
        page.drawText(ln, { x: marginX + 305, y: y - li * 10, size: 7.5, font: fontRegular, color: C_SECONDARY });
      });
      y -= rowH;
    }
  } else {
    drawWrapped('Quality Score: Not Assessed (no rules executed).', { color: C_SECONDARY });
  }

  if (report.runSnapshot) {
    const mask = report.redactionConfig.maskSampleValues;
    y -= 4;
    drawWrapped(
      `Validation Scope: ${rs!.sampling.exactness} (${rs!.sampling.sampleSize.toLocaleString()}/${rs!.sampling.totalRows.toLocaleString()} rows)  |  Status: ${rs!.status}  |  Distinct Affected Rows: ${rs!.distinctAffectedRows ?? 0}  |  Total Violation Events: ${rs!.totalViolationEvents ?? 0}  |  Redaction: ${mask ? 'MASKED' : 'RAW'}`,
      { size: 8, font: fontMono, color: C_NAVY }
    );

    // Violation Distribution Bar Chart by Severity
    const sevOrder: Array<{ key: 'critical' | 'error' | 'warning' | 'info'; label: string; color: ReturnType<typeof rgb> }> = [
      { key: 'critical', label: 'Critical', color: C_DANGER },
      { key: 'error', label: 'Error', color: C_WARNING },
      { key: 'warning', label: 'Warning', color: C_CYAN },
      { key: 'info', label: 'Info', color: C_BLUE },
    ];
    const sevFailures = sevOrder.map((s) => ({
      ...s,
      count: rs!.results
        .filter((r) => r.severity === s.key && (r.status === 'FAIL' || r.status === 'ERROR'))
        .reduce((acc, r) => acc + r.failedCount, 0),
    }));
    const maxSev = Math.max(1, ...sevFailures.map((s) => s.count));
    ensureSpace(70);
    page.drawText('Violation Distribution (Failed Evaluations by Severity)', {
      x: marginX,
      y,
      size: 8.5,
      font: fontBold,
      color: C_NAVY,
    });
    y -= 13;
    for (const s of sevFailures) {
      ensureSpace(13);
      page.drawText(s.label, { x: marginX + 4, y, size: 7.5, font: fontRegular, color: C_NAVY });
      page.drawRectangle({
        x: marginX + 65,
        y: y - 2,
        width: 180,
        height: 7,
        color: C_ICE,
        borderColor: C_BORDER,
        borderWidth: 0.5,
      });
      if (s.count > 0) {
        page.drawRectangle({
          x: marginX + 65,
          y: y - 2,
          width: Math.max(3, (s.count / maxSev) * 180),
          height: 7,
          color: s.color,
        });
      }
      page.drawText(`${s.count.toLocaleString()} failed`, {
        x: marginX + 253,
        y,
        size: 7.5,
        font: fontMono,
        color: s.count > 0 ? s.color : C_SECONDARY,
      });
      y -= 12;
    }
    y -= 4;

    const drawRuleResultsHeader = (continued = false) => {
      if (continued) {
        page.drawText('Business Rule Validation Results (continued)', {
          x: marginX,
          y,
          size: 8.5,
          font: fontBold,
          color: C_BLUE,
        });
        y -= 13;
      }
      page.drawRectangle({ x: marginX, y: y - 4, width: contentW, height: 15, color: C_ICE });
      page.drawText('Status', { x: marginX + 4, y, size: 7.5, font: fontBold, color: C_NAVY });
      page.drawText('Severity', { x: marginX + 48, y, size: 7.5, font: fontBold, color: C_NAVY });
      page.drawText('Rule', { x: marginX + 100, y, size: 7.5, font: fontBold, color: C_NAVY });
      page.drawText('Passed / Eval', { x: marginX + 265, y, size: 7.5, font: fontBold, color: C_NAVY });
      page.drawText('Failed', { x: marginX + 345, y, size: 7.5, font: fontBold, color: C_NAVY });
      page.drawText('Details', { x: marginX + 390, y, size: 7.5, font: fontBold, color: C_NAVY });
      y -= 16;
    };
    ensureSpace(22);
    drawRuleResultsHeader(false);

    for (const r of rs!.results) {
      const ruleLines = wrapText(r.ruleName, fontRegular, 7.5, 160);
      const detailLines = wrapText(r.reason.replace(/\.+$/, ''), fontRegular, 7.5, contentW - 394);
      const rowH = Math.max(1, ruleLines.length, detailLines.length) * 10 + 4;
      ensureSpace(rowH, () => drawRuleResultsHeader(true));
      page.drawText(r.status, {
        x: marginX + 4,
        y,
        size: 7.5,
        font: fontBold,
        color: r.status === 'FAIL' || r.status === 'ERROR' ? C_DANGER : C_SUCCESS,
      });
      page.drawText(r.severity, { x: marginX + 48, y, size: 7.5, font: fontMono, color: C_NAVY });
      ruleLines.forEach((ln, li) => {
        page.drawText(ln, { x: marginX + 100, y: y - li * 10, size: 7.5, font: fontRegular, color: C_NAVY });
      });
      page.drawText(`${r.passedCount}/${r.evaluatedCount}`, {
        x: marginX + 265,
        y,
        size: 7.5,
        font: fontMono,
        color: C_NAVY,
      });
      page.drawText(String(r.failedCount), {
        x: marginX + 345,
        y,
        size: 7.5,
        font: fontMono,
        color: r.failedCount > 0 ? C_DANGER : C_NAVY,
      });
      detailLines.forEach((ln, li) => {
        page.drawText(ln, { x: marginX + 390, y: y - li * 10, size: 7.5, font: fontRegular, color: C_SECONDARY });
      });
      y -= rowH;
    }
  }

  // 5. Source-to-Target Reconciliation
  drawSectionHeader('Source-to-Target Reconciliation');
  if (report.reconciliation) {
    const rec = report.reconciliation;
    drawWrapped(
      `Status: ${rec.status}  |  Matched Equal: ${rec.matchedEqualCount}  |  Matched Different: ${rec.matchedDifferentCount}  |  Source Only: ${rec.sourceOnlyCount}  |  Target Only: ${rec.targetOnlyCount}`,
      { color: C_CYAN, font: fontBold }
    );
  } else {
    drawWrapped('Reconciliation: Not Assessed in this session.', { color: C_SECONDARY });
  }

  // 6. Actionable Remediation Recommendations
  drawSectionHeader('Actionable Remediation Recommendations');
  const recommendations: string[] = [];
  if (rs) {
    for (const r of rs.results) {
      if (r.status !== 'FAIL' && r.status !== 'ERROR') continue;
      recommendations.push(buildOperatorRemediation(r));
    }
  }
  if (p.totalNullCells > 0) {
    recommendations.push(
      `Null Completeness: Inspect ${p.totalNullCells.toLocaleString()} null cell(s) across profiled columns (${completeness} non-null completeness).`
    );
  }
  if ((p.totalBlankCells ?? 0) > 0) {
    recommendations.push(
      `Blank Cells: Review ${(p.totalBlankCells ?? 0).toLocaleString()} whitespace-only cell(s) (${nonBlankCompletenessStr} non-null & non-blank completeness).`
    );
  }
  if ((p.totalInvalidCells ?? 0) > 0) {
    recommendations.push(
      `Type Integrity: Resolve ${(p.totalInvalidCells ?? 0).toLocaleString()} invalid type conversion(s) before downstream ingestion.`
    );
  }
  if (p.duplicateRowGroups > 0) {
    recommendations.push(
      `Row Deduplication: Review ${p.duplicateRowGroups.toLocaleString()} full-row duplicate group(s) (${p.excessDuplicateRows ?? 0} excess rows).`
    );
  }
  if (recommendations.length === 0) {
    drawWrapped('No remediation actions required for evaluated rules and profiled metrics.', {
      color: C_SUCCESS,
      font: fontBold,
    });
  } else {
    for (const recLine of recommendations.slice(0, 12)) {
      const lines = wrapText(recLine, fontRegular, 8.5, contentW - 14);
      ensureSpace(lines.length * 12 + 3);
      page.drawRectangle({
        x: marginX + 2,
        y: y + 2,
        width: 3.5,
        height: 3.5,
        color: C_BLUE,
      });
      for (const ln of lines) {
        page.drawText(ln, { x: marginX + 12, y, size: 8.5, font: fontRegular, color: C_NAVY });
        y -= 12;
      }
      y -= 2;
    }
  }

  // 7. Technical Methodology, Limitations & Reproducibility Appendix
  drawSectionHeader('Methodology, Limitations & Reproducibility Appendix');
  const activeRuleCount = rs ? rs.results.filter((r) => r.status !== 'SKIPPED').length : 0;
  const failedRuleCount = rs ? rs.results.filter((r) => r.status === 'FAIL' || r.status === 'ERROR').length : 0;
  const critFailedRuleCount = sc ? sc.failedSeverityCounts.critical : 0;
  drawWrapped(
    `Application & Engine: DataVerity v${report.appVersion}  |  Engine v${report.engineVersion}  |  Scoring Formula: ${sc ? `v${sc.formulaVersion}` : 'N/A'}  |  Rule Pack Version: ${rs?.rulePackVersion ?? 'N/A'}`,
    { size: 8, font: fontMono, color: C_NAVY }
  );
  drawWrapped(
    `Reproducibility Summary: Profiling Scope = ${p.sampling.exactness}  |  Validation Scope = ${rs?.sampling.exactness ?? 'Not Assessed'}  |  Evaluated Rules = ${activeRuleCount}  |  Failed Rules = ${failedRuleCount} (${critFailedRuleCount} critical)  |  Distinct Affected Rows = ${rs?.distinctAffectedRows ?? 0}  |  Violation Events = ${rs?.totalViolationEvents ?? 0}`,
    { size: 8, font: fontMono, color: C_NAVY }
  );
  if (sc) {
    drawWrapped(`Scoring Methodology: ${sc.methodologyNote}`, { size: 8.5, color: C_SECONDARY });
  }
  drawWrapped(`Sampling Methodology: ${p.sampling.method} (${p.sampling.estimator}) - ${p.sampling.limitations}`, {
    size: 8.5,
    color: C_SECONDARY,
  });
  drawWrapped(`Processing Note: ${report.limitationsNote}`, { size: 8.5, color: C_SECONDARY });
  drawWrapped(
    'Independent Open-Source Notice: Generated locally in your browser by DataVerity (MIT License). Results reflect observed dataset checks and configured rules, not regulatory or vendor certification.',
    { size: 8, color: C_SECONDARY }
  );

  // Page Numbers & Footer on all pages
  const pages = doc.getPages();
  const total = pages.length;
  pages.forEach((pg, idx) => {
    pg.drawLine({
      start: { x: marginX, y: 34 },
      end: { x: marginX + contentW, y: 34 },
      thickness: 0.5,
      color: C_BORDER,
    });
    pg.drawText(`DataVerity v${report.appVersion} (Engine v${report.engineVersion}) - Local-First Evidence Report`, {
      x: marginX,
      y: 22,
      size: 7.5,
      font: fontRegular,
      color: C_SECONDARY,
    });
    pg.drawText(`Page ${idx + 1} of ${total}`, {
      x: pageW - marginX - 54,
      y: 22,
      size: 7.5,
      font: fontMono,
      color: C_SECONDARY,
    });
  });

  return doc.save();
}
