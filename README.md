# Dataverity

**Trust your data before trusting your dashboards.**

Dataverity is an independent, local-first, open-source Data Quality, Profiling, Reconciliation, and Observability Workbench. Inspect datasets, detect structural defects, run reproducible validation rules, reconcile sources, and export evidence reports directly in your browser or via CLI without uploading data or creating an account.

- **Web Domain (Planned):** [https://dataverity.dattasable.com](https://dataverity.dattasable.com)
- **Repository:** [github.com/sabledattatray/dataverity](https://github.com/sabledattatray/dataverity)
- **Current Release State:** `v0.1.0-alpha` (Phases 0–5 P0 engineering complete + Phase 6 P1 CLI & Anomaly/Freshness engine)

---

## Core Capabilities

- **Local-First Ingestion (`@dataverity/connectors`):**
  - Magic-byte + extension verification (rejects `.xlsm`, legacy `.xls`, and binary payloads masquerading as text).
  - **CSV / TSV:** Streaming parsing via `papaparse`, BOM stripping, multiline fields, 1-based rejected row tracking, leading-zero and `> MAX_SAFE_INTEGER` string preservation.
  - **XLSX:** Pre-parse ZIP central directory inspection via `fflate` (blocks decompression bombs and `> 100:1` compression ratios) + `read-excel-file` (cached formula values only, no macro execution).
  - **JSON / NDJSON:** Explicit nested path resolution, max depth limit (`32`), prototype-pollution key filtering, and line-level NDJSON error tracking.
  - **Parquet:** `PAR1` header/footer validation and local execution via self-hosted `@duckdb/duckdb-wasm` in Web Workers (zero CDN requests).
- **Explainable Profiling (`@dataverity/engine`):**
  - Numerically stable Welford mean/stddev, exact quantiles (`p25`, `median`, `p75`), histograms, null vs. blank separation, and duplicate row group detection.
  - Explicit `EXACT` vs. deterministic `mulberry32` seeded `SAMPLED` labeling with seed, estimator, and limitations.
- **Virtualized Data Explorer (`@dataverity/ui`):**
  - `@tanstack/react-virtual` grid for large datasets, column visibility toggle, search, sort, type badges, null highlighting, row inspector, and OWASP formula-injection-safe CSV export.
- **Reproducible Rules & Quality Scoring:**
  - 15 P0 rule operators including ReDoS-safe `regex` (`re2js`), exact-decimal `aggregate_reconciliation` & `cross_column_comparison` (`decimal.js`), composite `unique_key`, `conditional_required`, `foreign_key`, `row_count_bounds`, and `duplicate_rows`.
  - Immutable `RunSnapshot` (`PASS` / `FAIL` / `SKIPPED` / `ERROR` / `CANCELLED`) and `QualityScorecard` returning `N/A` on zero denominators, renormalized composite scores over assessed dimensions, and `releaseBlocked` on critical failures.
- **Source-to-Target Reconciliation & Schema Contracts:**
  - Duplicate/null key pre-checks, 1:1 ambiguity blocking (`block` default, or opt-in `aggregate_sum` / `first_occurrence`), exact decimal tolerances, and count conservation.
  - Baseline schema capture and deterministic diff (`added`, `removed`, `type_changed`, `nullability_changed`, `reordered`, advisory `rename_suggestion`) with impacted rule IDs.
- **Evidence Reports (`@dataverity/reports`):**
  - Single validated `ReportModel` feeding **A4 Executive PDF** (`pdf-lib`, selectable text, dynamic pagination, repeating table headers, page numbers, masked samples by default), **JSON**, **formula-safe CSV**, **Markdown**, and **accessible HTML**.
- **Local Persistence & Portable Bundles:**
  - Versioned IndexedDB (`dataverity_db`), explicit opt-in OPFS raw-file persistence (`dataverity_projects`), and SHA-256-signed `.dataverity.json` manifests with major-version compatibility checks.
- **CLI & Anomaly/Freshness (`@dataverity/cli`):**
  - `dataverity profile`, `validate`, `reconcile`, `schema diff`, and `report` sharing the same engine/contracts as the browser with deterministic seeds and exit codes `0` / `1` / `2`.
  - Transparent IQR & robust MAD z-score outlier detection and freshness SLA evaluation.

---

## Quick Start

**Prerequisites:** Node.js `>= 22`, pnpm `>= 10`.

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Start the local Web Workbench (http://127.0.0.1:5173)
pnpm --filter @dataverity/web dev

# 3. Run typecheck, unit/golden/benchmark tests, build, and Playwright E2E
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @dataverity/web test:e2e

# 4. Generate CycloneDX SBOM & run production dependency audit
pnpm sbom
pnpm audit --prod --audit-level=high
```

---

## Repository Structure

```text
apps/
  web/                  # Vite + React 19 workbench, Web Worker, SEO postbuild & Playwright E2E
  cli/                  # Node CLI (profile, validate, reconcile, schema diff, report)
packages/
  contracts/            # Zod runtime schemas, TypeScript types & signed manifest helpers
  connectors/           # Magic-byte detection, CSV/TSV, XLSX, JSON/NDJSON & Parquet adapters
  engine/               # Profiler, rules, scoring, reconciliation, schema diff & anomaly/freshness
  reports/              # A4 PDF, JSON, formula-safe CSV, Markdown & HTML exporters
  ui/                   # Design tokens (tokens.css) & accessible WCAG 2.2 AA components
  fixtures/             # Deterministic synthetic datasets & starter rule packs
docs/
  adr/                  # Architecture Decision Records (ADR-0001 to ADR-0003)
  architecture/         # Technical architecture specification
  design/               # Design system tokens & accessibility rules
  operations/           # Static deployment & rollback runbook
  plan/                 # Phased implementation plan & risk register
  release/              # CycloneDX SBOM & v1.0 release evidence report
  requirements/         # Atomic Requirements Traceability Matrix
  security/             # Security threat model & CSP baseline
```

---

## Privacy, Security & Honest Limitations

- **Zero Server Uploads in Local Mode:** All parsing, profiling, validation, reconciliation, and PDF generation run inside browser Web Workers with self-hosted WASM/assets and zero external network requests.
- **Ephemeral Raw Data by Default:** Imported raw files stay in memory during your session unless you explicitly opt into local OPFS persistence.
- **Known Limitations:**
  - Browser memory is bounded; Dataverity does not claim unlimited file sizes.
  - CLI (`apps/cli`) supports CSV, TSV, JSON, NDJSON, and XLSX; Parquet currently requires the browser DuckDB-Wasm runtime.
  - Manual NVDA/VoiceOver screen-reader UAT and Lighthouse lab runs on a preview host remain pending; P1/P2 items (`DT-FIX-01` remediation recipes, `DT-DB-01` local DB agent, `DT-MON-01`, `DT-FAB-01`, `DT-MCP-01`) are deferred per [traceability.md](./docs/requirements/traceability.md).

---

## Measured Profiling Benchmarks

Measured in local Vitest runs (`packages/engine/src/__tests__/benchmark.test.ts`, 3-column synthetic dataset):

| Dataset Size | Mode | Measured Time |
|---|---|---|
| 10,000 rows × 3 cols | `EXACT` | `38.4 ms` |
| 100,000 rows × 3 cols | `EXACT` | `142.9 ms` |
| 1,000,000 rows × 3 cols | `SAMPLED` (100k reservoir) | `549.0 ms` |

---

## Documentation

- [Master PRD (Historical Specification)](./DataTrust-Master-PRD.md)
- [Technical Architecture](./docs/architecture/technical-architecture.md)
- [Requirements Traceability Matrix](./docs/requirements/traceability.md)
- [Security Threat Model](./docs/security/threat-model.md)
- [Deployment & Rollback Guide](./docs/operations/deployment-and-rollback.md)
- [v1.0 Release Evidence](./docs/release/v1.0-release-evidence.md)
- [Reference Verification & Dependencies](./docs/references.md)

---

## Contributing & Independent Status

See [CONTRIBUTING.md](./CONTRIBUTING.md), [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), and [SECURITY.md](./SECURITY.md).

Dataverity is an independent open-source project created by Datta Sable and is not affiliated with, endorsed by, or certified by Microsoft or any third-party vendor.

## License

MIT — see [LICENSE](./LICENSE).
