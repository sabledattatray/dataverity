# DataVerity — `v0.1.0-alpha.2` Release Readiness & Notes

- **Candidate Prerelease:** `v0.1.0-alpha.2` (Alpha Prerelease — not production-certified)
- **Source Branch:** `chore/analytical-engine-reliability-upgrade`
- **Audit Gate Status:** All P0 correctness & security gates verified (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, 36 cross-browser E2E tests, `pnpm audit --prod`).

## Draft Release Notes (`v0.1.0-alpha.2`)

### Added
- **Precision Blue Design System (v1.0):** Centralized `--dv-*` light/dark design tokens, CSP-safe `theme-init.js` anti-flicker loader, theme-matched Light/Dark Data Dashboard hero & workbench visuals, and `docs/DESIGN-SYSTEM.md`.
- **Safe AST Cross-Column Expressions (`cross_column_expression`):** Recursive-descent parser & `decimal.js` evaluator (`ABS`, `ROUND`, `+`, `-`, `*`, `/`, comparisons, `AND`/`OR`/`NOT`, strict ISO calendar date checks) with length/token/depth/exponent limits and zero `eval()`/`new Function()`.
- **Functional Dependency Validation (`functional_dependency`):** Detects `Determinant -> Dependent` conflicts across datasets.
- **Selectable Profiling Modes:** Workspace selector for `Exact Full Scan` vs `Sampled` (`10k–250k`) with explicit coverage `%` and throughput (`rows/s`).

### Fixed
- **P0 Full-Dataset Validation Default:** `executeRulePack()` now evaluates `100%` of accepted rows by default instead of silently sampling at `100,000` rows.
- **P0 Schema Inference Scope:** Expanded CSV inspection window to `10,000` rows and labeled **Type Match Rate** with `inspectedCount` and `inferenceScope`.
- **P1 Overlapping Violation Accounting:** Fixed `distinctAffectedRows` & `totalViolationEvents` tracking across `unique_key`, `not_null`, `not_blank`, `conditional_required`, and `fail_on_null` rules.
- **P1 Scientific Notation `type_check`:** Aligned `evaluate.ts` decimal validation with `infer.ts`.

### Rollback Plan
If regression occurs after merging to `main`, revert the merge commit on `main` (`git revert -m 1 <merge-sha>`) and redeploy the verified `v0.1.0-alpha.1` `web-dist.zip` artifact to Hostinger.
