# DataVerity — Claim Verification Matrix (v0.1.0-alpha.5)

| Published Claim | Source Implementation | Automated / Observable Evidence |
|---|---|---|
| Browser-local data processing with no server dataset uploads | `apps/web/src/workers/analytics.worker.ts`, `@dataverity/connectors`, `@dataverity/engine` | `apps/web/tests/privacy-canary.spec.ts` (`0` external requests across Chromium, Firefox, WebKit) |
| Ephemeral session state by default; OPFS strictly opt-in | `apps/web/src/pages/WorkspacePage.tsx`, `apps/web/src/storage/opfs.ts` | `apps/web/tests/rule-state-persistence.spec.ts` (`page.reload()` clears state) |
| 17 deterministic validation rule operators | `packages/contracts/src/rules.ts` (`RuleOperatorSchema`), `packages/engine/src/rules/evaluate.ts` | `rules.test.ts`, `reliability-upgrade.test.ts` |
| `100%` reserved for zero failures; adaptive precision for near-100% & near-0% | `packages/engine/src/scoring/scorecard.ts` (`formatQualityScore`), `profiler.ts` | `packages/engine/src/__tests__/scoring.test.ts`, `packages/reports/src/__tests__/reports.test.ts` |
| Critical failures block release regardless of composite score | `packages/engine/src/scoring/scorecard.ts` (`releaseBlocked`), `RulesAndScorecardPanel.tsx`, `pdf.ts` | `scoring.test.ts` (`99.98%` composite with 3 critical failures -> `releaseBlocked: true`) |
| Exact-decimal reconciliation (`decimal.js`) | `packages/engine/src/reconcile/reconcile.ts` | `reconcile.test.ts`, `phase3.spec.ts` |
| ReDoS-safe regex (`re2js`) & formula-injection CSV protection | `packages/engine/src/rules/evaluate.ts`, `packages/engine/src/csvExport.ts` | `rules.test.ts`, `packages/reports/src/__tests__/reports.test.ts` |
| Accessible Precision Blue UI (`0` automated `axe-core` violations) | `packages/ui/src/styles/*.css`, `apps/web/src/pages/*.tsx` | `phase1.spec.ts`, `profiling-ux.spec.ts`, `alpha3-integrity.spec.ts`, `compare-positioning.spec.ts` |
| Competitor descriptions reviewed against official docs (`2026-12-06`) | `apps/web/src/data/ecosystemComparison.ts`, `ComparePage.tsx` | Linked directly to official docs for all 8 listed tools |
