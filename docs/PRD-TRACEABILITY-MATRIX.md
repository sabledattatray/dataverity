# DataVerity — PRD Traceability Matrix

| Requirement | Implementation | Automated Test | Status |
|---|---|---|---|
| §8 Row Conservation | `ParsedTable.totalLogicalRecords`, `acceptedCount`, `rejectedCount`, `skippedCount` (`csv.ts`) | `connectors.test.ts`, `ingestion-matrix.spec.ts` | Verified complete |
| §9 Schema Confidence & Identifiers | `inspectedCount`, `matchedCount`, `inferenceScope` (`infer.ts`, `WorkspacePage.tsx`) | `connectors.test.ts`, `phase1.spec.ts` | Verified complete |
| §11 Boolean Normalization | `booleanSummary` (`profiler.ts`) + `type_check` (`evaluate.ts`) | `reliability-upgrade.test.ts` | Verified complete |
| §12–15 Profiling Modes & Scope | `Exact` / `Sampled` mode selector, `coverageRatio`, `effectiveRowsPerSec` (`profiler.ts`, `WorkspacePage.tsx`) | `profiler.golden.test.ts`, `reliability-upgrade.test.ts` | Verified complete |
| §20 Candidate Key Semantics | `isCandidateKey` & `candidateKeyNote` (`profiler.ts`) | `reliability-upgrade.test.ts` | Verified complete |
| §22 Full-Dataset Validation Default | `executeRulePack()` defaults `sampleLimit` to `input.rows.length` (`evaluate.ts`) | `reliability-upgrade.test.ts` (P0 rare failure test) | Verified complete |
| §25 Safe AST Cross-Column Expressions | `parseExpression()` / `evaluateExpressionAst()` (`expression.ts`) | `reliability-upgrade.test.ts` | Verified complete |
| §28 Functional Dependency Validation | `functional_dependency` operator (`evaluate.ts`, `RulesAndScorecardPanel.tsx`) | `reliability-upgrade.test.ts` | Verified complete |
| §32 Overlapping Violation Accounting | `distinctAffectedRows` & `totalViolationEvents` (`run.ts`, `evaluate.ts`) | `reliability-upgrade.test.ts` | Verified complete |
| §63 Network Privacy Canary Test | Canary CSV ingestion, profiling, rules & request inspection | `apps/web/tests/privacy-canary.spec.ts` | Verified complete |
| Alpha.3 Workspace Shell Separation | Compact workspace footer on `/workspace` & `/datasets` (`Layout.tsx`) | `apps/web/tests/alpha3-integrity.spec.ts` | Implemented |
| Alpha.3 Rule Compatibility & Builder | `assessRuleCompatibility`, `applySafeMapping`, AST/FD params, `Not Assessed` (`RulesAndScorecardPanel.tsx`) | `apps/web/tests/alpha3-integrity.spec.ts` | Implemented |
| Alpha.3 Evidence PDF & Dynamic Version | Sequential sections, `wrapText()`, Precision Blue palette, `package.json` version (`pdf.ts`, `ReportsPanel.tsx`, `cli.ts`) | `packages/reports/src/__tests__/reports.test.ts`, `alpha3-integrity.spec.ts` | Implemented |
| Alpha.3 Reconciliation & Schema Portability | `aggregateDiffs` display, mismatch CSV export, baseline JSON import/export (`ReconciliationPanel.tsx`, `SchemaContractPanel.tsx`) | Typecheck + Build | Implemented |
| P0 Rule State Persistence & Lifecycle | Session-lifted `rulePack`, `validationState`, dataset-change retention, `hidden` tab retention (`WorkspacePage.tsx`) | `apps/web/tests/rule-state-persistence.spec.ts` | Verified complete |
| Rule Builder Integrity & Bounds | `validateRuleDraft`, `createUniqueRuleId`, separate min/max, Edit/Duplicate/Undo Delete (`rulePackHelpers.ts`, `RulesAndScorecardPanel.tsx`) | `rulePackHelpers.test.ts`, `rule-state-persistence.spec.ts` | Verified complete |
| Worker Concurrency & Stale Guard | `validationRevisionRef` cancellation/revision check & duplicate imported rule ID normalization (`WorkspacePage.tsx`, `RulesAndScorecardPanel.tsx`) | `workerClient.test.ts`, `rule-state-persistence.spec.ts` | Verified complete |
| Alpha.5 Adaptive Completeness & Enterprise PDF | Raw `completenessPercent`, `formatQualityScore` (`99.997%`, `>0%`), KPI cards, charts, remediation (`profiler.ts`, `scorecard.ts`, `pdf.ts`, `exporters.ts`) | `scoring.test.ts`, `reports.test.ts`, `phase4.spec.ts` | Verified complete |
| Alpha.5 Positioning, `/compare` & `README.md` | `HomePage.tsx`, `ComparePage.tsx`, `ecosystemComparison.ts`, `postbuild-seo.mjs`, `README.md` | `compare-positioning.spec.ts`, `axe-core` | Verified complete |
