# Changelog

All notable changes to DataVerity will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0-alpha.3] — 2026-12-06

### Fixed (Quality & Reliability Stabilization — Manual UAT Remediation)
- **Generated Rule Metadata Synchronization (`DV-UAT-001`):** Editing parameters on discovered rule recommendations (`RecommendationsPanel.tsx`) now automatically synchronizes generated rule names and descriptions unless manually renamed by the user, while preserving `originalRuleName` and `originalDescription`.
- **Banking Risk Rating Scale Compatibility (`DV-UAT-002`):** Updated `@dataverity/fixtures` (`banking.ts`) and `@dataverity/engine` (`compatibility.ts`) so `risk_rating` supports both categorical string scales (`bnk-risk-rating-values`) and numeric integer scales (`bnk-risk-rating-numeric-range`, default `[1, 5]`) with type-compatibility guards.
- **Cross-Column Comparison Parameter Visibility (`DV-UAT-003`):** Updated `formatRuleParameters` (`rulePackHelpers.ts`) and the Rules table (`RulesAndScorecardPanel.tsx`) to display both compared columns and the formatted comparison expression (e.g. `Due_Date >= Disbursement_Date`) instead of `—`.
- **Canonical Rule Identity & Duplicate Prevention (`DV-UAT-004`, `DV-UAT-005`):** Added `@dataverity/engine` `rules/canonical.ts` (`getCanonicalRuleKey`, `getCanonicalRuleSignature`, `compareRuleEquivalence`) to normalize `cross_column_comparison` (including directional flips like `A >= B` ≡ `B <= A`), `functional_dependency`, and other operators across Discovery, Industry Mapping, `WorkspacePage.handleAddApprovedRules`, and `RulesAndScorecardPanel.handleSubmitRule`, distinguishing `exact_equivalent`, `different_parameters`, `conflicting_constraint`, and `new`.
- **Brittle Constant Numeric Range Suppression (`DV-UAT-006`):** `discoverRecommendations` no longer emits narrow constant `[x, x]` `numeric_range` rules when all observed values in the evaluated sample are identical.
- **Reconciliation Orphan Raw Values & Tolerance Label (`DV-UAT-007`):** `reconcileDatasets` now populates `sourceRaw` for `source_only` and `targetRaw` for `target_only` examples, and `ReconciliationPanel.tsx` displays `Matched Within Tolerance` when `absTolerance > 0`.

## [0.2.0-alpha.2] — 2026-12-06

### Added (Industry Intelligence, Smart Column Mapping & Reusable Rule Packs — Alpha Prerelease)
- **Industry Template & Mapping Contracts (`@dataverity/contracts`):** Added `IndustryPackDefinitionSchema`, `IndustryRuleTemplateSchema`, `FieldMappingSuggestionSchema`, `DatasetGrainSchema`, `MappingConfidenceSchema`, and `TemplateCompatibilityStatusSchema` (`INDUSTRY_TEMPLATE_SCHEMA_VERSION = '1.0.0'`).
- **Smart Column Mapping & Compatibility Engine (`@dataverity/engine`):** Added `suggestColumnMappings`, `suggestDatasetGrains`, `evaluatePackCompatibility`, and `materializeIndustryRules` with alias/token/semantic/type matching, ambiguity blocking, grain confirmation enforcement, parameter validation, append/replace modes, duplicate prevention, and rule provenance (`owner: industry:<packId>:<templateId>@<version>`).
- **6 Industry Rule Pack Libraries & Synthetic Verification Library (`@dataverity/fixtures`):** Added reusable libraries for Banking & NBFC, Logistics & Supply Chain, E-commerce & Retail, HR & Payroll, Finance & Accounting, and Power BI & MIS Reporting, alongside clean & corrupted synthetic datasets and independent expected-results manifests.
- **Workbench Industry Packs UI & Public Route (`@dataverity/web`):** Added persistent `Industry Packs` tab in `WorkspacePage` with guided industry/category selection, grain confirmation, smart mapping table, compatibility preview, parameter configuration, stale mapping invalidation on dataset change, and the public `/industry-rule-packs` SSR route.

## [0.2.0-alpha.1] — 2026-12-06

### Added (Intelligent Data Quality & Rule Discovery — Alpha Prerelease)
- **Recommendation Contracts & Worker Operation (`@dataverity/contracts`):** Added `RuleRecommendationSchema`, `RecommendationRunResultSchema`, `SemanticColumnClassificationSchema`, 20 semantic column categories, 7 recommendation statuses, and `RECOMMEND_RULES` Web Worker operation.
- **Deterministic Browser-Local Recommendation Engine (`@dataverity/engine`):** Added `classifyColumns`, `computeConfidence`, `isRe2SafePattern`, and `discoverRuleRecommendations` covering completeness (`not_null`/`not_blank`), single & bounded composite candidate keys (`unique_key`), data types (`type_check` with leading-zero preservation), safe RE2 patterns (`regex`), outlier-aware numeric ranges (`numeric_range`), low-cardinality `accepted_values`, cross-column date/financial expressions, and non-tautological functional dependencies.
- **Workbench Recommendations Panel (`@dataverity/web`):** Added persistent `Recommendations` tab in `WorkspacePage` with `Discover Rules`, `Cancel Analysis`, `Regenerate`, search & filters (column, dimension, confidence, status), evidence & preview inspection, parameter/severity/null-policy editor, bulk/individual accept & reject, duplicate/already-configured protection, and stale invalidation on dataset change.
- **Public Documentation & Feature Page:** Added `/intelligent-rule-discovery` route and updated homepage & capability registry (`v0.2.0-alpha.1`).

## [0.1.0-alpha.7] — 2026-12-06

### Fixed & Hardened (Independent Audit Remediation, SSR Static Rendering & Capability Registry)
- **True Vite SSR Static Pre-Rendering & Hydration:** Replaced the hidden 1px SEO pre-render container (`deb7c06`) with real React `renderToString` SSR (`entry-server.tsx`) + `hydrateRoot` (`main.tsx`) for all 22 public routes and `404.html`, plus a clean `spa.html` shell (`data-spa-only="true"`) for `/workspace` and `/datasets/*` so refreshes have zero flicker and zero hidden focusable elements while keeping `WorkspacePage` lazy-loaded.
- **Centralized Capability Registry & Build Metadata:** Added `DATAVERITY_CAPABILITIES` in `@dataverity/contracts` (`17` validation operators, `6` file formats, `100,000`-row exact threshold, resource limits, known limitations) and updated `build-info.json` to emit full semantic `version`, `engineVersion`, `scoringFormulaVersion`, full `commit` SHA, `shortCommit`, and UTC `buildTimestamp`.
- **Technical SEO & Apache Trailing-Slash Canonicalization:** Switched pre-rendered routes to flat `.html` outputs with `.htaccess` `DirectorySlash Off` and extensionless rewrite rules (eliminating `/features` -> `/features/` 301 redirect mismatches against canonical URLs), removed `Disallow: /workspace` from `robots.txt` so search engines can read `X-Robots-Tag: noindex, nofollow`, added `BreadcrumbList` JSON-LD, cleaned `Organization.sameAs` to DataVerity's repository only, and synchronized `llms.txt` and `index.md` from `DATAVERITY_CAPABILITIES`.
- **Open-Source Adoption:** Added `CONTRIBUTING.md` and downloadable synthetic sample artifacts under `apps/web/public/samples/` (`retail_orders_synthetic.csv` and `expected-results.md`).

## [0.1.0-alpha.6] — 2026-12-06

### Fixed (PDF Evidence Report Quality & Throughput Accuracy — Alpha Prerelease)
- **Throughput Accuracy:** Removed the 1 ms `Math.max(0.001, ...)` duration clamp in `profiler.ts` and `pdf.ts`; added `formatThroughput()` returning `N/A (<1 ms; timer resolution insufficient)` for sub-millisecond durations and marking `<10 ms` runs as unstable estimates.
- **Non-Null vs. Non-Blank Completeness:** Preserved `completenessPercent` (`(totalCells - nullCells) / totalCells`) as **Non-Null Completeness** and added `computeNonBlankCompleteness()` as a separate **Non-Null & Non-Blank Completeness** metric across the workbench, PDF, Markdown, and HTML reports.
- **PDF Typography, Pagination, Remediation & Reproducibility:** Replaced `?`-rendered Unicode bullets with vector-drawn Precision Blue bullets, removed duplicate trailing periods, added continuation headings (`(continued)`) and repeating table headers across page breaks, added operator-specific remediation guidance, and added scoring formula version, rule pack version, and rule/violation counts to the reproducibility appendix.

## [0.1.0-alpha.5] — 2026-12-06

### Added & Hardened (Product Differentiation & Evidence Reporting Stabilization — Alpha Prerelease)
- **Adaptive Profiling Completeness Precision:** Preserved raw floating-point precision in `profile.completenessPercent` (`profiler.ts`) and JSON exports while formatting UI, PDF, Markdown, and HTML outputs adaptively (`99.997%` for 100 nulls / 3,000,000 cells; `100%` reserved exclusively for 0 null cells).
- **Enterprise-Grade PDF Evidence Report:** Added 4 Precision Blue Executive KPI Cards, `PASS` / `FAIL` / `RELEASE BLOCKED` status highlighting, vector Data Quality Dimension horizontal bar chart, Severity Violation Distribution bar chart, profiling & validation execution time + throughput (`rows/s`), full-row vs. business-key duplicate accounting, and deterministic remediation recommendations (`packages/reports/src/pdf.ts`).
- **Product Positioning & Ecosystem Comparison:** Added `/compare` (*DataVerity vs Traditional Data Quality Tools*) covering 8 tools with official documentation references, upgraded `HomePage` with *Why DataVerity?*, *Why a 99.98% Quality Score Can Still Fail*, *Tested with Realistic Synthetic Data Workloads*, and *Built for Your Workflow*, and restructured `README.md`.
- **Independent Stabilization & Governance:** Added `ALPHA-5-INDEPENDENT-VERIFICATION.md`, `CLAIM-VERIFICATION-MATRIX.md`, `REPORT-VERIFICATION.md`, and `v0.1.0-alpha.5` release notes & P1/P2 roadmap specifications.

## [0.1.0-alpha.4] — 2026-12-06

### Fixed & Hardened (Workspace Reliability & Rule Management Update — Alpha Prerelease)
- **P0 Session-Level Rule State Ownership:** Lifted `rulePack`, `validationState`, `validationError`, `schemaBaseline`, and `schemaDiff` into `WorkspacePage.tsx` and kept `RulesAndScorecardPanel` and `ReconciliationPanel` mounted across tab switches so custom rules, expressions, and configurations are never lost when navigating tabs or switching profiling modes (`Exact Full Scan` vs `Sampled`).
- **Stable Rule Identifiers & Concurrency Guard:** Replaced `Date.now()` rule IDs with `createUniqueRuleId()` (`crypto.randomUUID()` with monotonic fallback), normalized duplicate imported rule IDs, and added `validationRevisionRef` in `WorkspacePage.tsx` so stale or cancelled worker jobs cannot overwrite current results.
- **Rule Builder & Validation Lifecycle:** Added separate minimum/maximum numeric bounds inputs with `min <= max` validation, AST expression syntax validation, dropdown-based `functional_dependency` dependent column selection, in-place `Edit Rule`, `Duplicate Rule`, `Delete Rule` with `Undo Delete`, inline pack-replacement confirmation, and explicit `not_assessed` / `running` / `completed` / `stale` / `failed` lifecycle states.
- **Dataset Replacement Compatibility:** Retaining an active rule pack across dataset changes revalidates compatibility against the new schema, preserves incompatible rules for editing, and clears prior validation scores.

## [0.1.0-alpha.3] — 2026-12-06

### Added & Fixed
- **Workspace Shell & Evidence Reporting:** Separated `/workspace` and `/datasets` compact footer from public marketing pages; upgraded `pdf.ts` with Precision Blue palette, sequential section numbering, multi-line `wrapText()`, full 64-char SHA-256 fingerprints, and dynamic `package.json` versioning in `ReportsPanel` and CLI.
- **Rule Compatibility & Portability:** Added compatibility classification (`Compatible`, `Requires mapping`, `Missing column`, `Disabled`), `Apply Safe Case-Insensitive Mapping`, `Export Pack` / `Import Pack`, reconciliation `aggregateDiffs` + mismatch CSV export, and schema baseline JSON import/export.

## [0.1.0-alpha.2] — 2026-12-06

### Added
- **Precision Blue Design System (v1.0):** Centralized `--dv-*` light/dark tokens (`tokens.css`, `themes.css`, `typography.css`, `utilities.css`), CSP-safe `theme-init.js` anti-flicker loader, theme-matched Light/Dark Data Dashboard hero & workbench visuals, shared `@dataverity/ui` primitives (`BrandMark`, `Badge`, `Card`, `Alert`, `Progress`, `Skeleton`, `EmptyState`), and `docs/DESIGN-SYSTEM.md`.
- **Safe AST Cross-Column Expressions (`cross_column_expression`):** Recursive-descent AST parser and `decimal.js` evaluator (`ABS`, `ROUND`, `+`, `-`, `*`, `/`, comparisons, `AND`/`OR`/`NOT`, strict ISO calendar date validation) with length/token/depth/exponent limits and zero `eval()`/`new Function()`.
- **Functional Dependency Validation (`functional_dependency`):** Detects `Determinant -> Dependent` conflicts across datasets.
- **Selectable Profiling Modes:** Workspace selector for `Exact Full Scan` vs `Sampled` (`10k–250k`) with explicit coverage `%` and throughput (`rows/s`).
- **Privacy & Benchmark Evidence:** Added `privacy-canary.spec.ts` canary network regression test and `benchmark350k.test.ts` (350,000 × 36 synthetic benchmark & 1,275-error detection suite).

### Fixed
- **P0 Full-Dataset Validation Default:** `executeRulePack()` now evaluates `100%` of accepted rows by default instead of silently sampling at `100,000` rows.
- **P0 Schema Inference Scope:** Expanded CSV inspection window to `10,000` rows and labeled **Type Match Rate** with `inspectedCount` and `inferenceScope`.
- **P1 Overlapping Violation Accounting:** Fixed `distinctAffectedRows` & `totalViolationEvents` tracking across `unique_key`, `not_null`, `not_blank`, `conditional_required`, and `fail_on_null` rules.
- **P1 Scientific Notation `type_check`:** Aligned `evaluate.ts` decimal validation with `infer.ts`.

## [0.1.0-alpha.1] — 2026-12-06

### Fixed & Verified (Independent Stabilization)
- Implemented genuine flat ESLint (`eslint.config.mjs`) with `typescript-eslint`, `eslint-plugin-react-hooks`, and `eslint-plugin-jsx-a11y`, separating `lint` from `typecheck` across all 8 workspace packages.
- Eliminated external `extensions.duckdb.org` network fetch during Parquet ingestion by adopting pure-JS `hyparquet` in `@dataverity/connectors` (enabling zero-network Parquet in both browser and CLI).
- Extracted `WorkerJobCoordinator` (`apps/web/src/workers/workerClient.ts`) with full cancellation, stale-job, concurrent-job, and error-recovery tests.
- Added duplicate column name collision-free disambiguation (`id`, `id`, `id_2` -> `id`, `id_2`, `id_2_2`) in `inferSchema`.
- Pre-rendered all 10 public SEO routes in `postbuild-seo.mjs` with unique `<title>`, `<meta description>`, `<link rel="canonical">`, `SoftwareApplication` JSON-LD, `1200×630` `og-image.png`, `_headers`, and Hostinger/Apache `.htaccess`.
- Verified `40/40` unit/integration tests, `33/33` cross-browser Playwright E2E tests (Chromium, Firefox, WebKit), local Lighthouse `100/100/100/100` (mobile & desktop), and live production deployment at `https://dataverity.dattasable.com/`.
- Pinned GitHub Actions in `ci.yml` and `release.yml` to verified `v4` commit SHAs.

## [Unreleased]

### Added (P0 Close-Out)
- Added column visibility toggle (`Columns (X/Y)`) in `DataGrid`.
- Added opt-in OPFS raw-file persistence and deletion purge (`apps/web/src/storage/opfs.ts`).
- Added SVG favicon (`apps/web/public/favicon.svg`) and `/tools`, `/changelog`, `/roadmap`, `/licenses` public routes.
- Added 10k / 100k / 1M-row benchmarks (`38.4 ms` / `142.9 ms` / `549.0 ms`).

### Added (Phase 6 — P1 Increments)
- Added `apps/cli` (`dataverity` CLI with `profile`, `validate`, `reconcile`, `schema diff`, `report` commands, deterministic seed, JSON/human output, and stable exit codes `0`/`1`/`2`).
- Added P1 numeric anomaly detection (IQR & robust MAD z-score with zero-variance/min-sample guards) and freshness SLA evaluation (`DT-ANO-01`) in `@dataverity/engine`.

### Added (Phase 5)
- Added CycloneDX 1.5 SBOM generator (`scripts/generate-sbom.mjs`, `pnpm sbom` -> `docs/release/sbom.cdx.json`).
- Added static deployment & rollback runbook (`docs/operations/deployment-and-rollback.md`) and v1.0 release evidence report (`docs/release/v1.0-release-evidence.md`).

### Added (Phase 4)
- Added `ReportModel` contract in `@dataverity/contracts` and `@dataverity/reports` package (`generateExecutivePdf` A4 portrait via `pdf-lib` with dynamic pagination, repeating table headers, page numbers, WinAnsi safety, and masked samples by default; plus JSON, formula-safe CSV, Markdown, and accessible HTML exporters).
- Added `apps/web/scripts/postbuild-seo.mjs` generating `sitemap.xml`, `robots.txt`, `404.html`, `build-info.json`, and `_headers` (CSP + `application/wasm` MIME type).
- Added `ReportsPanel` tab in `@dataverity/web` and 100k-row profiling benchmark (`181.7 ms`).

### Added (Phase 3)
- Added `ReconcileConfig`, `ReconcileResult`, `SchemaBaseline`, `SchemaDiffResult`, `ProjectMetadata`, and SHA-256-signed `ProjectManifest` contracts in `@dataverity/contracts`.
- Added source-to-target reconciliation engine (`decimal.js` exact arithmetic, duplicate/null key pre-check, 1:1 ambiguity blocking, `aggregate_sum`/`first_occurrence`, conservation verified) and deterministic schema diff engine in `@dataverity/engine`.
- Added versioned IndexedDB persistence (`dataverity_db`), portable `.dataverity.json` bundle export/import, `ReconciliationPanel`, and `SchemaContractPanel` in `@dataverity/web` with Playwright E2E coverage.

### Added (Phase 2)
- Added `Rule`, `RulePack`, `RuleResult`, `RunSnapshot`, `DimensionScore`, and `QualityScorecard` schemas in `@dataverity/contracts`.
- Added ZIP-bomb-guarded XLSX (`fflate` + `read-excel-file`), depth/prototype-safe JSON & NDJSON, and `PAR1`-validated Parquet (self-hosted `@duckdb/duckdb-wasm`) adapters in `@dataverity/connectors`.
- Added all 15 P0 rule operators (`re2js` ReDoS-safe regex, `decimal.js` exact aggregate reconciliation, composite keys, cross-column, conditional required, FK, etc.), immutable run snapshots, and quality scorecard engine (`N/A` on zero denominator, critical release blocker) in `@dataverity/engine`.
- Added synthetic starter rule packs (`SALES_STARTER_RULE_PACK`, `FINANCE_STARTER_RULE_PACK`) in `@dataverity/fixtures`.
- Integrated multi-format upload and Rules & Quality Score workbench into `@dataverity/web` with Playwright E2E coverage.

### Added (Phase 1)
- Expanded `@dataverity/contracts` with `Dataset`, `Column`, `ImportConfig`, `Profile`, `ColumnProfile`, and `SamplingInfo` Zod schemas.
- Added `@dataverity/fixtures` with `retail_orders_synthetic.csv` and independently calculated golden expectations (`RETAIL_ORDERS_GOLDEN`).
- Added `@dataverity/connectors` with magic-byte format detection, CSV/TSV parsing (BOM, multiline, malformed row refs, `AbortSignal`, resource budgets), and schema inference (leading-zero and large-integer preservation).
- Added `@dataverity/engine` with Welford-stable profiling, deterministic reservoir sampling (`mulberry32`), and OWASP formula-injection-safe CSV export.
- Added `@dataverity/ui` accessible primitives (`Button`, `Status`, `MetricCard`, `ErrorBoundary`, `DataGrid` virtualizer, `BarChart` with table toggle).
- Added `@dataverity/web` public shell, Web Worker (`analytics.worker.ts`), and local workbench with Playwright + `axe-core` E2E verification.

### Added (Phase 0)
- Master PRD baseline and atomic requirements traceability matrix (`docs/requirements/traceability.md`).
- Technical architecture, ADRs (ADR-0001, ADR-0002, ADR-0003), threat model, design system specification, and phased implementation plan.
- Monorepo workspace (`pnpm`), strict TypeScript config, `packages/contracts` baseline error/worker schemas, `packages/ui` CSS design tokens, open-source governance files, and GitHub Actions CI workflow.
