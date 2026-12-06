# DataVerity — Evidence & Report Integrity Audit (Alpha.3)

**Branch:** `chore/workspace-and-evidence-reporting-upgrade`  
**Components:** `packages/reports/src/pdf.ts`, `apps/web/src/components/ReportsPanel.tsx`, `apps/cli/src/cli.ts`

## 1. Pre-Upgrade Findings
1. `packages/reports/src/pdf.ts` used static section numbers (`1`, `2`, `3`, `4`), causing a visible gap (`1` -> `3`) when `scorecard` was absent.
2. `pdf.ts` truncated lines at 120 characters, truncated the dataset SHA-256 fingerprint at 32 characters, truncated column names and min/max ranges, and lacked multi-line wrapping.
3. `ReportsPanel.tsx` and `apps/cli/src/cli.ts` hardcoded `appVersion: '0.1.0-alpha'` instead of reading the workspace package version.

## 2. Implemented Controls
- **Precision Blue PDF Palette & Typography:** Standardized PDF colors (`C_NAVY`, `C_BLUE`, `C_CYAN`, `C_ICE`, `C_BORDER`, `C_SECONDARY`, `C_SUCCESS`, `C_WARNING`, `C_DANGER`).
- **Dynamic Sequential Section Numbering:** Uses `sectionNum++` across:
  1. Executive Assessment
  2. Dataset Identity & Processing Scope
  3. Data Profiling Findings
  4. Business Rule Validation & Quality Score (explicitly states `Not Assessed` if no rules were run)
  5. Source-to-Target Reconciliation (explicitly states `Not Assessed` if reconciliation was not run)
  6. Methodology, Limitations & Reproducibility Appendix
- **Zero Silent Truncation (`wrapText()`):** Multi-line wrapping for long column names, min/max ranges, full 64-character SHA-256 dataset fingerprints, limitations notes, and the Independent Open-Source Notice, plus `Page X of Y` footers.
- **Dynamic `appVersion`:** Both `ReportsPanel.tsx` and `apps/cli/src/cli.ts` import `package.json` version dynamically (`rootPkg.version`).
