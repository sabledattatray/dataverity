# DataVerity v0.2.0-alpha.3 — Regression Test Report

## Test Coverage Added
- **`packages/engine/src/__tests__/uat-alpha3-stabilization.test.ts`**:
  - `DV-UAT-004` & `DV-UAT-003`: Canonical duplicate prevention across Discovery, Industry Mapping, directional flips (`Due_Date >= Disbursement_Date` ≡ `Disbursement_Date <= Due_Date`), and `formatCrossColumnComparison`.
  - `DV-UAT-005`: Equivalence classification (`exact_equivalent`, `different_parameters`, `conflicting_constraint`, `new`).
  - `DV-UAT-006`: Constant-value `numeric_range` (`[3, 3]`) suppression.
  - `DV-UAT-002`: Banking `Risk_Rating` integer (`1–5`) and categorical (`LOW/MEDIUM/HIGH/CRITICAL`) compatibility gating.
  - `DV-UAT-007`: Reconciliation `sourceRaw` / `targetRaw` preservation and exact `decimal.js` tolerance boundaries (`0`, `10`, `9.99` with `1001.00` vs `660.65`, diff `340.35`).
  - **Equivalent 17-Rule Banking Regression**: Synthetic clean and corrupted loan portfolio datasets exercising all 17 banking rules. (Note: Private 250k manual UAT CSVs `01_clean_loans_2000.csv` and `02_corrupted_loans_250k.csv` are not stored in the repository; equivalent synthetic fixtures were constructed to verify deterministic engine behavior.)
- **`apps/web/src/utils/__tests__/rulePackHelpers.test.ts`**:
  - Added `formatRuleParameters` test for `cross_column_comparison`.

## Verification Gates
All workspace verification gates (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm sbom`, `pnpm --filter @dataverity/web test:e2e --workers=4`, `pnpm audit --prod`) are executed after final edits and reported verbatim in the release summary.
