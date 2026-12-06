# DataVerity v0.2.0-alpha.3 — UAT Remediation Summary

## Scope
This release stabilizes DataVerity v0.2.0-alpha.2 following manual UAT (33 test steps: 31 passed, 1 partially passed, 1 failed, 7 tracked defects/improvements `DV-UAT-001` through `DV-UAT-007`).

## Summary of Fixes

| ID | Issue | Resolution | Files Changed |
| :--- | :--- | :--- | :--- |
| `DV-UAT-001` | Edited discovered rule retained original bounds in `ruleName` & `description` | Synchronized `ruleName` (unless manually renamed) & `description` on edit while preserving `originalRuleName` and `originalDescription` | `packages/contracts/src/recommendations.ts`, `packages/engine/src/recommendations/discover.ts`, `apps/web/src/components/RecommendationsPanel.tsx` |
| `DV-UAT-002` | Banking `risk_rating` only allowed `string` categorical values | Added `integer` support to `risk_rating`, added `bnk-risk-rating-numeric-range` template, and enforced type-safe template gating | `packages/fixtures/src/industry/banking.ts`, `packages/engine/src/industry/compatibility.ts` |
| `DV-UAT-003` | `cross_column_comparison` showed only one column and `—` for parameters | Added `formatCrossColumnComparison` to `formatRuleParameters` and displayed `otherColumn` in Rules table | `packages/engine/src/rules/canonical.ts`, `apps/web/src/utils/rulePackHelpers.ts`, `apps/web/src/components/RulesAndScorecardPanel.tsx` |
| `DV-UAT-004` | Duplicate `Due_Date >= Disbursement_Date` added from Discovery and Industry Mapping | Implemented canonical rule key/signature normalization across Discovery, Industry Mapping, `WorkspacePage`, and manual Rule Builder | `packages/engine/src/rules/canonical.ts`, `packages/engine/src/recommendations/discover.ts`, `packages/engine/src/industry/compatibility.ts`, `apps/web/src/pages/WorkspacePage.tsx`, `apps/web/src/components/RulesAndScorecardPanel.tsx` |
| `DV-UAT-005` | Equivalence check ignored parameter differences and conflicts | Added `compareRuleEquivalence` distinguishing `exact_equivalent`, `different_parameters`, `conflicting_constraint`, and `new` with UI badges | `packages/engine/src/rules/canonical.ts`, `packages/engine/src/recommendations/discover.ts`, `apps/web/src/components/RecommendationsPanel.tsx` |
| `DV-UAT-006` | Constant sample values generated brittle `[3, 3]` `numeric_range` rules | Suppressed two-sided `[x, x]` `numeric_range` recommendations when `observedMin === observedMax` | `packages/engine/src/recommendations/discover.ts` |
| `DV-UAT-007` | Reconciliation `source_only`/`target_only` examples omitted raw values; metric always said `Matched Equal` | Populated `sourceRaw` / `targetRaw` in `reconcileDatasets` and labeled `Matched Within Tolerance` when `absTolerance > 0` | `packages/engine/src/reconcile/reconcile.ts`, `apps/web/src/components/ReconciliationPanel.tsx` |
