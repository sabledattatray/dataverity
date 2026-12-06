# DataVerity — Task Completion Tracker

| Task ID | Requirement | Priority | Status | Files Affected | Verification Method | Evidence |
|---|---|---|---|---|---|---|
| DV-00 | Phase 0 Repository & Engine Audit | P0 | Verified complete | `docs/audits/*.md` | Direct code inspection & baselines | 5 audit docs committed (`af06879`) |
| DV-01 | Full-Dataset Rule Validation by Default | P0 | Verified complete | `packages/engine/src/rules/evaluate.ts`, `apps/web/src/workers/analytics.worker.ts` | Vitest (`reliability-upgrade.test.ts`) + Playwright E2E | `105k` row rare-failure test passes (`EXACT`) |
| DV-02 | Schema Inference Scope & Match Rate | P0 | Verified complete | `packages/contracts/src/dataset.ts`, `packages/connectors/src/infer.ts`, `csv.ts`, `WorkspacePage.tsx` | Typecheck + Vitest + UI inspection | `inspectedCount` & `inferenceScope` displayed |
| DV-03 | Sampling Scope, Throughput & Modes | P0 | Verified complete | `packages/contracts/src/profile.ts`, `profiler.ts`, `WorkspacePage.tsx` | Vitest + Playwright E2E | Mode selector (`Exact` / `10k-250k`) & coverage ratio |
| DV-04 | Scientific Notation `type_check` Fix | P1 | Verified complete | `packages/engine/src/rules/evaluate.ts` | Typecheck + Vitest | `matchesLogicalType('decimal')` aligned with `infer.ts` |
| DV-05 | Safe AST Cross-Column Expressions | P1 | Verified complete | `packages/engine/src/rules/expression.ts`, `evaluate.ts`, `RulesAndScorecardPanel.tsx` | Vitest (`reliability-upgrade.test.ts`) | Decimal & date AST expressions pass |
| DV-06 | Functional Dependency Validation | P1 | Verified complete | `packages/engine/src/rules/evaluate.ts`, `RulesAndScorecardPanel.tsx` | Vitest (`reliability-upgrade.test.ts`) | `Product_ID -> Product_Name` conflict detected |
| DV-07 | Overlapping Violation Accounting | P1 | Verified complete | `packages/contracts/src/run.ts`, `evaluate.ts`, `RulesAndScorecardPanel.tsx` | Vitest (`reliability-upgrade.test.ts`) | `totalViolationEvents` vs `distinctAffectedRows` verified |
| DV-08 | Boolean Summary & Candidate Key Labels | P1 | Verified complete | `packages/engine/src/profiler.ts` | Vitest (`reliability-upgrade.test.ts`) | `trueCount/falseCount/invalidCount` & key notes |
| DV-09 | Network Privacy Canary Regression Test | P0 | Verified complete | `apps/web/tests/privacy-canary.spec.ts` | Playwright Chromium/Firefox/WebKit | `0` external URLs, `0` canary leaks |
| DV-10 | 350k Owner CSV Exact Reproduction | P2 | Blocked | — | Requires private `ecommerce_analytics_350k.csv` from owner | Documented in `DATA-CORRECTNESS-AUDIT.md` |
| DV-A3-01 | Compact Workspace Footer Separation | P0 | Verified complete | `apps/web/src/components/Layout.tsx` | Playwright E2E (`alpha3-integrity.spec.ts`) | Compact single-row footer on `/workspace` and `/datasets` |
| DV-A3-02 | Dynamic `appVersion` in Web Reports & CLI | P0 | Verified complete | `apps/web/src/components/ReportsPanel.tsx`, `apps/cli/src/cli.ts` | Vitest (`reports.test.ts`) + Playwright E2E | Reads `package.json` version dynamically |
| DV-A3-03 | PDF Sequential Numbering, Precision Blue & Zero Truncation | P0 | Verified complete | `packages/reports/src/pdf.ts` | Vitest (`reports.test.ts`) | Dynamic `sectionNum++`, `wrapText()`, full 64-char SHA-256 |
| DV-A3-04 | Rule Compatibility, Safe Mapping & `Not Assessed` Guard | P0 | Verified complete | `apps/web/src/components/RulesAndScorecardPanel.tsx` | Playwright E2E (`alpha3-integrity.spec.ts`) | `EMPTY_CUSTOM_PACK` fallback, `applySafeMapping`, AST/FD inputs |
| DV-A3-05 | Reconciliation Aggregate Variance & Mismatch CSV Export | P1 | Verified complete | `apps/web/src/components/ReconciliationPanel.tsx` | Typecheck + Build | Renders `aggregateDiffs` + RFC 4180 mismatch export |
| DV-A3-06 | Schema Baseline Import/Export/Clear | P1 | Verified complete | `apps/web/src/components/SchemaContractPanel.tsx` | Typecheck + Build | `SchemaBaselineSchema` validated import/export |
