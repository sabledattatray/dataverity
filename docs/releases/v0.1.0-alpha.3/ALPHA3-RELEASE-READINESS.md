# DataVerity v0.1.0-alpha.3 — Release Readiness Report

**Branch:** `chore/workspace-and-evidence-reporting-upgrade`  
**Status:** `READY FOR OWNER RELEASE APPROVAL`

## 1. Scope Implemented
1. **Dedicated Workspace Application Shell (`apps/web/src/components/Layout.tsx`):** Separated `/workspace` and `/datasets` from the 4-column marketing footer using a compact single-row workspace footer (`Browser-Local Workbench (MIT)`).
2. **Rule Compatibility & Builder Integrity (`apps/web/src/components/RulesAndScorecardPanel.tsx`):**
   - Prevents auto-selecting `Sales Orders Starter Pack (Synthetic)` on incompatible schemas; defaults to `EMPTY_CUSTOM_PACK` (`Custom Rule Pack`).
   - Classifies every rule as `Compatible`, `Requires mapping`, `Missing column`, or `Disabled`.
   - Provides explicit `Apply Safe Case-Insensitive Mapping` for unique normalized matches, JSON `Export Pack` / `Import Pack` (`RulePackSchema`), `Duplicate` / `Delete` actions, parameter inputs for `cross_column_expression` and `functional_dependency`, and explicit `Quality Score: Not Assessed` state when no rule run exists.
3. **Reconciliation & Schema Contract Portability:**
   - `apps/web/src/components/ReconciliationPanel.tsx`: Renders `aggregateDiffs` (`sourceSum`, `targetSum`, `difference`) and provides RFC 4180 mismatch CSV export.
   - `apps/web/src/components/SchemaContractPanel.tsx`: Adds `SchemaBaselineSchema`-validated baseline JSON import/export and baseline clear/replace controls.
4. **Evidence & Report Integrity:**
   - `packages/reports/src/pdf.ts`: Precision Blue PDF palette, dynamic sequential section numbering (`sectionNum++`), multi-line `wrapText()` preventing truncation of column names/ranges/64-char SHA-256 fingerprints, and `Page X of Y` footers.
   - `apps/web/src/components/ReportsPanel.tsx` & `apps/cli/src/cli.ts`: Dynamic `appVersion` sourced from workspace `package.json`.

## 2. Independent Verification Evidence
- `pnpm lint`: Passed (`eslint . --max-warnings=0`).
- `pnpm typecheck`: Passed across all 8 workspace projects.
- `pnpm test`: Passed across all 6 tested workspace packages (`contracts`: 5, `connectors`: 10, `engine`: 24 passed / 1 skipped private 350k benchmark, `reports`: 2, `web`: 4, `cli`: 1).
- `pnpm build`: Passed (21 public SEO routes pre-rendered).
- `pnpm --filter @dataverity/web test:e2e`: **42 passed** (Chromium, Firefox, WebKit), including `alpha3-integrity.spec.ts`, `profiling-ux.spec.ts`, `privacy-canary.spec.ts`, and `axe-core` accessibility checks.
- `pnpm audit --prod`: `No known vulnerabilities found`.

## 3. Release Controls
Per owner release governance, this branch has not been merged to `main`, tagged, published, or deployed. Ready for owner review and release approval.
