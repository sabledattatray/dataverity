# DataVerity v0.1.0-alpha.4 — Workspace Reliability & Rule Management Update

> **Prerelease Notice:** `v0.1.0-alpha.4` is an **alpha prerelease** for owner acceptance testing. Do not treat it as a stable `v1.0` release until manual acceptance testing against the owner's private banking QA fixtures is complete.

## Highlights
- **Session-Level Rule State Ownership:** Lifted `rulePack`, `validationState`, `validationError`, `schemaBaseline`, and `schemaDiff` into `WorkspacePage.tsx`, keeping `RulesAndScorecardPanel` and `ReconciliationPanel` mounted across tab switches. Navigating tabs or switching profiling modes (`Exact Full Scan` vs `Sampled`) never resets custom rules or parameters.
- **Stable Rule Identifiers & Concurrency Guard:** Replaced timestamp-only IDs with `createUniqueRuleId()` (`crypto.randomUUID()` with monotonic fallback), normalized duplicate rule IDs on JSON pack import, and added `validationRevisionRef` in `WorkspacePage.tsx` so stale or cancelled worker jobs cannot overwrite current results.
- **Rule Builder & Validation Lifecycle:** Separate minimum/maximum numeric inputs (`min <= max` validation), live AST expression syntax validation, dropdown-based `functional_dependency` dependent column selection, in-place `Edit Rule`, `Duplicate Rule`, `Delete Rule` with `Undo Delete`, inline pack-replacement confirmation, and explicit `not_assessed` / `running` / `completed` / `stale` / `failed` states.
- **Dataset Replacement Retention:** Retaining rules across dataset changes revalidates schema compatibility, preserves incompatible rules for correction, and clears stale scores.
- **Schema Baseline Persistence:** Schema contract baseline and drift diff survive tab navigation within the session.

## Verification Evidence
- `pnpm lint`: Passed (`eslint . --max-warnings=0`).
- `pnpm typecheck`: Passed across all 8 workspace projects.
- `pnpm test`: **50 passed**, **1 skipped** (`benchmark350k.test.ts` — requires private owner fixture).
- `pnpm build`: Passed (21 pre-rendered public SEO routes + `build-info.json`).
- `pnpm --filter @dataverity/web test:e2e --workers=4`: **45 passed** across Chromium, Firefox, and WebKit (including `rule-state-persistence.spec.ts`, `alpha3-integrity.spec.ts`, `profiling-ux.spec.ts`, `privacy-canary.spec.ts`, `ingestion-matrix.spec.ts`, and `axe-core` accessibility scans).
- `pnpm sbom`: Generated CycloneDX SBOM (`15` production components) at `docs/release/sbom.cdx.json`.
- `pnpm audit --prod`: `No known vulnerabilities found`.

## Known Limitations & Upgrade Considerations
- Owner-provided banking QA fixtures (`01_clean_loans_2000.csv`, `02_corrupted_loans_250k.csv`, `07_functional_dependency.csv`, `08_precision.csv`, `09_overlap.csv`, `11_rare_failure_105k.csv`, `12_type_conflicts.csv`, and `EXPECTED_RESULTS.txt`) are not stored in this repository and remain **pending manual acceptance**.
- Ephemeral sessions intentionally clear dataset and rule state on browser reload unless the user explicitly opts into OPFS storage.
