# DataVerity — Workspace UX Audit (Phase 0)

- **Branch:** `chore/analytical-engine-reliability-upgrade`
- **Scope:** `apps/web/src/pages/WorkspacePage.tsx`, `RulesAndScorecardPanel.tsx`, `ReconciliationPanel.tsx`, `SchemaContractPanel.tsx`, `ReportsPanel.tsx`

## Audit Findings

| ID | Area | Finding | Classification | Severity |
|---|---|---|---|---|
| UX-01 | Sampling Scope Visibility | `WorkspacePage.tsx` shows `SAMPLED` badge on `MetricCard` when `sampling.exactness === 'SAMPLED'`, but combines `Row Count: 100,000` (sample size) without clearly separating **Total Dataset Rows** (`350,000`), **Profiled Rows** (`100,000`), **Coverage** (`28.57%`), **Seed**, and **Effective Throughput**. | Verified defect | **P0** |
| UX-02 | Validation Scope Visibility | `RulesAndScorecardPanel.tsx` does not prominently display whether rule validation ran on **100% Full Dataset** vs a sample, nor distinguish **Total Violation Events** vs **Distinct Affected Rows**. | Verified defect | **P0** |
| UX-03 | Profiling Mode Controls | Workspace lacks user controls to switch between **Sampled** (`10k`, `25k`, `50k`, `100k`, `250k`) and **Exact (Full Dataset)** profiling modes or customize the sampling seed before/during analysis. | Enhancement opportunity | **P1** |
| UX-04 | Schema Confidence Label | Schema confirmation table displays `100%` without explaining it is the *type match rate* on `N` inspected non-null sample rows. | Verified defect | **P1** |
| UX-05 | Cross-Column & FD Rule Builder | `RulesAndScorecardPanel.tsx` basic builder lacks UI support for safe cross-column arithmetic expressions and functional dependency (`A -> B`) rules. | Enhancement opportunity | **P1** |
| UX-06 | Accessibility & Precision Blue | `WorkspacePage` and all panels pass `@axe-core/playwright` (`0` violations) in Light and Dark modes under the Precision Blue token system. | Already implemented and verified | **—** |
