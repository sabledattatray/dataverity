# DataVerity — Independent Engineering Verification Report

- **Target Release Candidate:** `v0.1.0-alpha.2`
- **Branch:** `chore/analytical-engine-reliability-upgrade`
- **Parent Branch / Commit:** `chore/precision-blue-design-system` (`7bcada2`)
- **Production `main` Commit:** `907f537` (unmodified)

## 1. Independent Verification Summary

| Area | Status | Notes |
|---|---|---|
| Full-dataset validation default (`executeRulePack`) | **Verified complete** | Verified across `evaluate.ts`, `analytics.worker.ts`, and `cli.ts`. Defaults to `input.rows.length` (`100%`). |
| Schema inference scope & `Type Match Rate` | **Verified complete** | `csv.ts` inspects up to `10,000` non-null values (`full` when `<= 10k`, `sample` otherwise) and exposes `inspectedCount`, `matchedCount`, `conflictCount`, `inferenceScope`. |
| Profiling modes (`Exact`, `10k–250k`) | **Verified complete** | `WorkspacePage.tsx` exposes mode selector, coverage `%`, seed, and throughput (`rows/s`). |
| Cross-column AST expression security & Decimal | **Verified complete** | Hardened `expression.ts` with `MAX_EXPR_LENGTH=500`, `MAX_TOKENS=128`, `MAX_AST_DEPTH=32`, exponent cap `100`, strict ISO calendar date check (`2025-02-29` rejected), and `decimal.js` arithmetic. |
| Overlapping violation accounting | **Verified complete** | Fixed defect discovered during 350K verification where `unique_key`, `not_null`, `not_blank`, `conditional_required`, and `fail_on_null` omitted `affectedRowsSet` updates. Verified `1,275` distinct rows / `1,375` events on 350K corrupted fixture. |
| CLI parity | **Partially verified** | CLI `profile`, `validate`, `reconcile`, `schema diff`, `report` inherit full-dataset validation, AST expressions, FD checks, and `decimal.js`. CLI does not expose `--sample-limit` flag for explicit sampled validation. |
| Original `ecommerce_analytics_350k.csv` | **Blocked** | Private owner file not in repository; verified against deterministic synthetic 350K × 36 generator instead. |
| Manual screen-reader & Lighthouse lab checks | **Deferred / Pending** | Automated `@axe-core/playwright` (`0` violations) verified; manual NVDA/VoiceOver and production Lighthouse deferred until owner deployment approval. |
