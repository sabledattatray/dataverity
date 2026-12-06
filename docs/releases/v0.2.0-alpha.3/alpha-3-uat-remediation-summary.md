# DataVerity v0.2.0-alpha.3 — UAT Remediation & Traceability Matrix

## Scope
This release stabilizes DataVerity v0.2.0-alpha.2 following manual UAT (33 test steps: 31 passed, 1 partially passed, 1 failed, 7 tracked defects/improvements `DV-UAT-001` through `DV-UAT-007`).

## Issue Traceability Matrix

| ID | Confirmed Root Cause | Implemented Correction | Regression Test Reference | Verification Status | Remaining Manual UAT |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DV-UAT-001` | `RecommendationsPanel.saveEdit()` updated `params` without syncing generated `ruleName` or `description` | Sync `ruleName` (unless manually renamed) & `description` on parameter edits while preserving `originalRuleName` / `originalDescription` | `apps/web/tests/recommendations.spec.ts` + `packages/contracts/src/recommendations.ts` | Verified (Automated) | Re-verify edited rule export in manual UAT |
| `DV-UAT-002` | Banking `risk_rating` only allowed `string` and `accepted_values` | Added `integer` to `risk_rating`, added configurable starter `bnk-risk-rating-numeric-range` (`[1, 5]`, confirmation required, not a universal standard), and type-gated templates | `uat-alpha3-stabilization.test.ts` (`DV-UAT-002`) | Verified (Automated) | Confirm numeric & categorical scales on private banking files |
| `DV-UAT-003` | `formatRuleParameters` lacked `cross_column_comparison` case and table showed `r.columns` only | Added `formatCrossColumnComparison` to `formatRuleParameters` and displayed `otherColumn` in Rules table | `rulePackHelpers.test.ts`, `uat-alpha3-stabilization.test.ts` (`DV-UAT-003`) | Verified (Automated) | Visual check in Rules & Scorecard UI |
| `DV-UAT-004` | Discovery (`[Due_Date, Disbursement_Date]`) vs Industry (`[Due_Date]`) vs directional flips failed naive string-sort dedup | Created `rules/canonical.ts` (`getCanonicalRuleKey`, `getCanonicalRuleSignature`, `deduplicateCanonicalRules`) enforced across Discovery, Industry Mapping, `WorkspacePage`, Rule Builder create/edit, and JSON import | `uat-alpha3-stabilization.test.ts` (`DV-UAT-004`) | Verified (Automated) | Manual UAT cross-tab duplicate re-test |
| `DV-UAT-005` | Equivalence check ignored parameter, severity, null-policy, and threshold differences | Implemented `compareRuleEquivalence` (`exact_equivalent`, `different_parameters`, `conflicting_constraint`, `new`) including severity/nullPolicy/threshold distinction + UI badges | `uat-alpha3-stabilization.test.ts` (`DV-UAT-005`) | Verified (Automated) | Visual check of recommendation badges |
| `DV-UAT-006` | `discover.ts` emitted `[observedMin, observedMax]` even on constant `[3, 3]` or dominant-constant + rare-outlier `[3, 9]` distributions | Added distribution frequency/dominance/IQR-outlier analysis; suppressed constant `[x, x]` and dominant+rare-outlier `[3, 9]` ranges without inferring `[1, 5]`; added distribution evidence for wide distributions | `uat-alpha3-stabilization.test.ts` (`DV-UAT-006`) | Verified (Automated) | Re-run Discovery on corrupted 250k banking dataset |
| `DV-UAT-007` | `reconcile.ts` omitted `sourceRaw`/`targetRaw` for orphan examples; UI always displayed `Matched Equal` | Populated `sourceRaw` / `targetRaw` in `reconcileDatasets` and displayed `Matched Within Tolerance` when `absTolerance > 0` | `uat-alpha3-stabilization.test.ts` (`DV-UAT-007`) | Verified (Automated) | Re-verify reconciliation CSV export on private banking pairs |

## Pending Verification Scope
- **Private 250k Banking Fixtures:** `01_clean_loans_2000.csv` and `02_corrupted_loans_250k.csv` are not stored in this repository; equivalent synthetic fixtures are tested in `uat-alpha3-stabilization.test.ts`, while private 250k manual UAT remains pending.
- **350k Benchmark:** `packages/engine/src/__tests__/benchmark350k.test.ts` remains skipped in standard `vitest run` (`1 skipped`).
