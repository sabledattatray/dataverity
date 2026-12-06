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
