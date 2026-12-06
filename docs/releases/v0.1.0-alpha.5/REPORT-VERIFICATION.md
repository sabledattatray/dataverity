# DataVerity — Report & Export Verification (v0.1.0-alpha.5)

## 1. Verified Formats
1. **Executive PDF (`packages/reports/src/pdf.ts`):**
   - Precision Blue palette (`#0B1739`, `#2457E6`, `#0891B2`, `#F5F8FF`).
   - 4 Executive KPI cards (`Rows Profiled`, `Completeness`, `Composite Score`, `Release Gate`).
   - `PASS` / `FAIL` / `RELEASE BLOCKED` status highlighting.
   - Vector horizontal bar charts for **Data Quality Dimension Scores** (6 dimensions, `N/A` for unassessed) and **Violation Distribution by Severity**.
   - Profiling & validation execution time + throughput (`rows/s`), full-row vs. business-key duplicate accounting, deterministic remediation recommendations, full 64-char SHA-256 fingerprint, redaction status, and `Page X of Y` footers.
2. **JSON (`exportReportJson`):** Preserves raw IEEE-754 numeric precision for `completenessPercent`, dimension `score`, and `compositeScore`.
3. **Markdown & HTML (`exportReportMarkdown`, `exportReportHtml`):** Apply `formatQualityScore` consistently across completeness, composite score, and dimension scores, display failed evaluation counts, and escape HTML entities (`escapeHtml`).
4. **Issues CSV (`exportIssuesCsv`):** Masks sample values (`[MASKED]`) by default and applies OWASP formula-injection neutralization via `serializeRowsToCsv`.

## 2. Automated Verification
- `packages/reports/src/__tests__/reports.test.ts` (3 tests passing): validates A4 PDF generation (`%PDF-`), missing scorecard/reconciliation handling, long identifier wrapping, dynamic `appVersion`, raw JSON precision (`99.99666666666667`), and consistent `99.997%` display formatting across Markdown and HTML.
- `apps/web/tests/phase4.spec.ts` & `alpha3-integrity.spec.ts`: verify browser-side PDF & JSON downloads across Chromium, Firefox, and WebKit.
