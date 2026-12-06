# DataVerity Centralized UAT Tracker

**Status:** Active Tracker  
**Baseline Tested:** `v0.2.0-alpha.2` (`dd0ee03`)  
**Current Remediation Release:** `v0.2.0-alpha.3` (`daf9881`)  
**Last Updated:** 2026-12-06

> **Governance Rule:** Historical `v0.2.0-alpha.2` manual UAT results are preserved verbatim. Automated `v0.2.0-alpha.3` engineering fixes do **not** automatically mark manual UAT items as accepted until human regression verification is completed on `v0.2.0-alpha.3`.

---

## 1. `v0.2.0-alpha.2` Manual UAT Baseline (Historical Snapshot)

- **Completed Steps:** `33`
- **Passed:** `31`
- **Partially Passed:** `1`
- **Failed:** `1`
- **Recorded Findings:** `7` (`DV-UAT-001` through `DV-UAT-007`)
- **Workloads Exercised:** Clean and corrupted banking datasets, 250,000-row exact validation, intelligent rule discovery, industry mapping, rule pack import/export, reconciliation, and decimal tolerance boundaries.

---

## 2. Issue & Remediation Traceability (`DV-UAT-001` – `DV-UAT-007`)

| ID | Summary | `alpha.2` UAT Result | `alpha.3` Engineering Fix (`daf9881`) | Automated Regression Test | Manual Acceptance Status (`alpha.3`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DV-UAT-001` | Generated rule metadata synchronization on parameter edits | Recorded Finding | Synced `ruleName` (unless manually renamed) & `description` in `RecommendationsPanel.tsx`; preserved `originalRuleName` / `originalDescription` | `recommendations.spec.ts` | **Pending Manual Re-test** |
| `DV-UAT-002` | Banking `Risk_Rating` numeric scale support | Recorded Finding | Added `integer` type to `risk_rating` + configurable starter template `bnk-risk-rating-numeric-range` (`[1, 5]`, confirmation required) | `uat-alpha3-stabilization.test.ts` | **Pending Manual Re-test** |
| `DV-UAT-003` | Cross-column comparison transparency (`Due_Date >= Disbursement_Date`) | Recorded Finding | Added `formatCrossColumnComparison` to `formatRuleParameters` and displayed `otherColumn` in Rules table | `rulePackHelpers.test.ts`, `uat-alpha3-stabilization.test.ts` | **Pending Manual Re-test** |
| `DV-UAT-004` | Canonical duplicate rule prevention across Discovery, Industry, Builder, Import | Failed / Partial | Implemented `rules/canonical.ts` (`getCanonicalRuleSignature`, `deduplicateCanonicalRules`) across all mutation paths with explicit notices | `uat-alpha3-stabilization.test.ts` | **Pending Manual Re-test** |
| `DV-UAT-005` | Parameter-aware & policy-aware rule matching (`severity`, `nullPolicy`, `threshold`) | Recorded Finding | Implemented `compareRuleEquivalence` (`exact_equivalent`, `different_parameters`, `conflicting_constraint`, `new`) | `uat-alpha3-stabilization.test.ts`, `recommendations.test.ts` | **Pending Manual Re-test** |
| `DV-UAT-006` | Distribution-aware numeric recommendations (constant `[3, 3]` & outlier `[3, 9]`) | Recorded Finding | Added frequency/dominance/IQR-outlier analysis in `discover.ts`; suppressed `[3, 3]` and `[3, 9]` without inferring `[1, 5]` | `uat-alpha3-stabilization.test.ts` | **Pending Manual Re-test** |
| `DV-UAT-007` | Reconciliation orphan raw values & tolerance label (`Matched Within Tolerance`) | Recorded Finding | Populated `sourceRaw`/`targetRaw` in `reconcile.ts`; updated `ReconciliationPanel.tsx` label when `absTolerance > 0` | `uat-alpha3-stabilization.test.ts` | **Pending Manual Re-test** |

---

## 3. Pending Tests & Known Benchmark Limitations

- **Original Private 250k Banking Datasets:** `01_clean_loans_2000.csv` and `02_corrupted_loans_250k.csv` are not stored in the public repository. Equivalent synthetic fixtures verify deterministic engine behavior in [`uat-alpha3-stabilization.test.ts`](../../packages/engine/src/__tests__/uat-alpha3-stabilization.test.ts), while owner-side 250k manual UAT remains **Pending**.
- **350,000-Row Performance Benchmark:** [`benchmark350k.test.ts`](../../packages/engine/src/__tests__/benchmark350k.test.ts) remains skipped in standard `vitest run` (`1 skipped`) and must be executed explicitly for scale sign-off.
- **Manual Screen-Reader & Zoom UAT:** See [`MANUAL-UAT-CHECKLIST.md`](./MANUAL-UAT-CHECKLIST.md) (NVDA, VoiceOver, Narrator, 200% zoom).

---

## 4. Manual UAT Resume Plan

1. **Regression Pass (`v0.2.0-alpha.3`):** Re-verify `DV-UAT-001` through `DV-UAT-007` against https://dataverity.dattasable.com/ (`daf9881`) using clean and corrupted banking datasets.
2. **Step 34 — Schema Contract Testing:** Resume remaining manual UAT from **Step 34** (Schema Contract baseline capture, drift detection, breaking vs non-breaking changes, and export/report verification), followed by remaining reconciliation and end-to-end scenarios.
