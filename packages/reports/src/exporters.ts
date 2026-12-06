import type { ReportModel } from '@dataverity/contracts';
import {
  computeNonBlankCompleteness,
  formatQualityScore,
  getDimensionFailedCount,
  getTotalFailedEvaluations,
} from '@dataverity/engine';
import { serializeRowsToCsv, type CsvExportOptions } from '@dataverity/engine';

export function exportReportJson(report: ReportModel): string {
  return JSON.stringify(report, null, 2);
}

export function exportIssuesCsv(
  report: ReportModel,
  options: CsvExportOptions = {}
): string {
  const headers = ['rule_id', 'rule_name', 'severity', 'status', 'row_number', 'reason', 'sample_values'];
  const rows: string[][] = [];
  const mask = report.redactionConfig.maskSampleValues;

  if (report.runSnapshot) {
    for (const r of report.runSnapshot.results) {
      if (r.status === 'PASS' || r.status === 'SKIPPED') continue;
      if (r.failureSamples.length === 0) {
        rows.push([r.ruleId, r.ruleName, r.severity, r.status, '', r.reason, '']);
      } else {
        for (const fs of r.failureSamples) {
          rows.push([
            r.ruleId,
            r.ruleName,
            r.severity,
            r.status,
            String(fs.rowNumber),
            fs.reason,
            mask ? '[MASKED]' : JSON.stringify(fs.values),
          ]);
        }
      }
    }
  }

  return serializeRowsToCsv(headers, rows, options);
}

export function exportReportMarkdown(report: ReportModel): string {
  const p = report.profile;
  const scopePrefix = p.sampling.exactness === 'SAMPLED' ? 'Sample' : 'Full-Dataset';
  const completenessStr = formatQualityScore(p.completenessPercent ?? null, p.totalNullCells);
  const nonBlankCompletenessStr = formatQualityScore(
    computeNonBlankCompleteness(p),
    p.totalNullCells + (p.totalBlankCells ?? 0),
  );
  const lines: string[] = [
    `# DataVerity Quality Report — ${report.datasetName}`,
    '',
    `- **Report ID:** \`${report.id}\``,
    `- **Generated UTC:** ${report.createdAt}`,
    `- **Dataset Fingerprint:** \`${report.datasetFingerprint}\``,
    `- **App / Engine:** ${report.appVersion} / ${report.engineVersion}`,
    `- **Profiling Scope:** ${p.sampling.exactness} (${p.sampling.sampleSize}/${p.sampling.totalRows} rows)`,
    '',
    '## Executive Summary',
    `- Rows: **${p.rowCount}** | Columns: **${p.columnCount}** | ${scopePrefix} Non-Null Completeness: **${completenessStr}** | ${scopePrefix} Non-Blank Completeness: **${nonBlankCompletenessStr}** | ${scopePrefix} Null Cells: **${p.totalNullCells}** | ${scopePrefix} Blank Cells: **${p.totalBlankCells ?? 0}** | ${scopePrefix} Invalid Cells: **${p.totalInvalidCells ?? 0}** | ${scopePrefix} Duplicate Groups: **${p.duplicateRowGroups}**`,
  ];

  if (report.scorecard) {
    const sc = report.scorecard;
    const totalFailed = getTotalFailedEvaluations(sc);
    lines.push(
      '',
      '## Quality Scorecard',
      `- **Composite Score:** ${formatQualityScore(sc.compositeScore, totalFailed)}`,
      `- **Coverage:** ${sc.assessedDimensions}/${sc.totalDimensions} dimensions`,
      `- **Release Blocked:** ${sc.releaseBlocked ? 'YES' : 'NO'}`,
      '',
      '| Dimension | Score | Passed / Evaluated | Failed | Notes |',
      '|---|---:|---:|---:|---|',
      ...sc.dimensions.map((d) => {
        const failed = getDimensionFailedCount(d);
        return `| ${d.dimension} | ${formatQualityScore(d.score, failed)} | ${d.numerator}/${d.denominator} | ${d.assessed ? failed : 'N/A'} | ${d.exclusionNotes} |`;
      })
    );
  }

  if (report.runSnapshot) {
    const rs = report.runSnapshot;
    lines.push(
      '',
      '## Rule Results',
      `- **Validation Scope:** ${rs.sampling.exactness} (${rs.sampling.sampleSize}/${rs.sampling.totalRows} rows)`,
      `- **Violation Accounting:** ${rs.distinctAffectedRows ?? 0} distinct affected row(s), ${rs.totalViolationEvents ?? 0} total violation event(s)`,
      '',
      '| Rule | Status | Severity | Passed / Evaluated | Failed |',
      '|---|---|---|---:|---:|',
      ...rs.results.map(
        (r) => `| ${r.ruleName} | ${r.status} | ${r.severity} | ${r.passedCount}/${r.evaluatedCount} | ${r.failedCount} |`
      )
    );
  }

  lines.push('', '---', '*Independent open-source report generated locally by DataVerity.*');
  return lines.join('\n');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportReportHtml(report: ReportModel): string {
  const p = report.profile;
  const scopePrefix = p.sampling.exactness === 'SAMPLED' ? 'Sample' : 'Full-Dataset';
  const dimRows = report.scorecard
    ? report.scorecard.dimensions
        .map((d) => {
          const failed = getDimensionFailedCount(d);
          return `<tr><td>${escapeHtml(d.dimension)}</td><td>${formatQualityScore(d.score, failed)}</td><td>${d.numerator}/${d.denominator}</td><td>${d.assessed ? failed : 'N/A'}</td><td>${escapeHtml(d.exclusionNotes)}</td></tr>`;
        })
        .join('\n')
    : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>DataVerity Report — ${escapeHtml(report.datasetName)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:960px;margin:2rem auto;padding:0 1rem;color:#0f172a}table{width:100%;border-collapse:collapse;margin:1rem 0}th,td{border:1px solid #cbd5e1;padding:6px 10px;text-align:left;font-size:13px}th{background:#f1f5f9}</style>
</head>
<body>
<main>
<h1>DataVerity Quality Report: ${escapeHtml(report.datasetName)}</h1>
<p><strong>Report ID:</strong> <code>${escapeHtml(report.id)}</code> | <strong>UTC:</strong> ${escapeHtml(report.createdAt)}</p>
<p><strong>Rows:</strong> ${p.rowCount} (${escapeHtml(p.sampling.exactness)}) | <strong>Columns:</strong> ${p.columnCount} | <strong>${scopePrefix} Non-Null Completeness:</strong> ${formatQualityScore(p.completenessPercent ?? null, p.totalNullCells)} | <strong>${scopePrefix} Non-Blank Completeness:</strong> ${formatQualityScore(computeNonBlankCompleteness(p), p.totalNullCells + (p.totalBlankCells ?? 0))} | <strong>${scopePrefix} Null Cells:</strong> ${p.totalNullCells} | <strong>${scopePrefix} Blank Cells:</strong> ${p.totalBlankCells ?? 0} | <strong>${scopePrefix} Invalid Cells:</strong> ${p.totalInvalidCells ?? 0}</p>
${
  report.scorecard
    ? `<h2>Quality Dimensions</h2><p><strong>Composite Score:</strong> ${formatQualityScore(report.scorecard.compositeScore, getTotalFailedEvaluations(report.scorecard))}</p><table><thead><tr><th>Dimension</th><th>Score</th><th>Passed / Evaluated</th><th>Failed</th><th>Notes</th></tr></thead><tbody>${dimRows}</tbody></table>`
    : ''
}
<footer><p><small>Generated locally by DataVerity (MIT). Not a regulatory certification.</small></p></footer>
</main>
</body>
</html>`;
}
