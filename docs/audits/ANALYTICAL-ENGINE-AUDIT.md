# DataVerity — Analytical Engine Audit (Phase 0)

- **Branch:** `chore/analytical-engine-reliability-upgrade`
- **Engine Version:** `0.1.0` (`packages/engine/src/profiler.ts`)
- **Audit Scope:** `@dataverity/connectors`, `@dataverity/contracts`, `@dataverity/engine`, `@dataverity/reports`, `apps/cli`, `apps/web/src/workers`

## Executive Findings & Classification

| ID | Area | Finding | Classification | Severity |
|---|---|---|---|---|
| AE-01 | Validation Scope | `executeRulePack()` in `packages/engine/src/rules/evaluate.ts` defaults to `sampleLimit ?? 100_000`, and `analytics.worker.ts` does not override it for `RUN_RULES`. On >100k row datasets (e.g., 350,000 rows), business rules silently execute on only the 100k sample (28.57%). | Verified defect | **P0** |
| AE-02 | Schema Confidence & Scope | `parseCsvText()` passes only `acceptedRows.slice(0, 500)` to `inferSchema()`. `Column` schema lacks `inspectedCount`, `matchedCount`, and `inferenceScope`, causing the UI to show `100%` without disclosing the 500-row inspection window. | Verified defect | **P0** |
| AE-03 | Type Check Consistency | `infer.ts` accepts scientific notation (`1.5e-4`) as `decimal`, whereas `matchesLogicalType()` in `evaluate.ts` rejects scientific notation in `decimal` (`type_check` rule). | Verified defect | **P1** |
| AE-04 | Profiling Modes | `profileDataset()` supports `sampleLimit` and deterministic `mulberry32` reservoir sampling (`sampling.ts`), but `WorkspacePage.tsx` hardcodes default `100_000` without user-selectable **Exact (Full Dataset)**, configurable sample sizes (`10k/25k/50k/100k/250k`), or targeted column selection. | Partially implemented | **P1** |
| AE-05 | Cross-Column Expressions | `evaluate.ts` supports 2-column `cross_column_comparison` (`eq`, `neq`, `lt`, `lte`, `gt`, `gte`), but lacks a safe AST arithmetic/expression evaluator (e.g., `Profit = Sales - Cost` with `Decimal` tolerance, without `eval`/`new Function`). | Enhancement opportunity | **P1** |
| AE-06 | Functional Dependencies | No `functional_dependency` operator exists to check `Determinant -> Dependent` conflicts (e.g., `Product_ID -> Product_Name`, `City -> Region`). | Enhancement opportunity | **P1** |
| AE-07 | Quality Scoring | `computeQualityScorecard()` (`packages/engine/src/scoring/scorecard.ts`) accurately uses weighted dimension scores, prevents division-by-zero (`null` when unassessed), and avoids defaulting empty runs to 100%. However, `RunSnapshot` / `QualityScorecard` does not yet compute **distinct affected rows** separately from **total rule violation events**. | Partially implemented | **P1** |
| AE-08 | Welford & Decimal Precision | `profiler.ts` uses Welford's online algorithm for mean/variance; `reconcile.ts` and `evaluate.ts` (`aggregate_reconciliation`) use `decimal.js` and `JSON.stringify(parts)` for collision-safe composite keys. | Already implemented and verified | **—** |
| AE-09 | Worker Lifecycle & Cancellation | `WorkerJobCoordinator` (`apps/web/src/workers/workerClient.ts`) and `analytics.worker.ts` track `jobId` with `AbortController` and ignore stale results. | Already implemented and verified | **—** |
