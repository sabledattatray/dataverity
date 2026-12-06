# DataVerity

**Trust your data. Trust your decisions.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Version: 0.1.0-alpha.1](https://img.shields.io/badge/Version-0.1.0--alpha.1-slate.svg)](./package.json)
[![Node >= 22](https://img.shields.io/badge/Node-%3E%3D22-green.svg)](./package.json)

**DataVerity** is an independent, local-first, open-source Data Quality, Profiling, Reconciliation, and Schema-Contract Workbench. Inspect datasets, detect structural defects, run reproducible validation rules, reconcile sources, and export audit-ready evidence reports directly in your browser or via CLI—without uploading data or creating an account.

- **Website:** [https://dataverity.dattasable.com/](https://dataverity.dattasable.com/)
- **Repository:** [https://github.com/sabledattatray/dataverity](https://github.com/sabledattatray/dataverity)

---

## Screenshots (Real Application Captures)

| Landing & Privacy Overview | Local Workbench — Profile Summary | Rules & Transparent Quality Scorecard |
|---|---|---|
| ![DataVerity Home](./docs/assets/home.png) | ![DataVerity Profile Summary](./docs/assets/workbench-profile.png) | ![DataVerity Rules & Scorecard](./docs/assets/workbench-rules.png) |

---

## Verified Feature Matrix

| Capability | Status | Details |
|---|---|---|
| **CSV / TSV Ingestion** | Verified Complete | Streaming `papaparse`, BOM stripping, multiline fields, 1-based rejected row refs, leading-zero & `> MAX_SAFE_INTEGER` string preservation |
| **XLSX Safe Ingestion** | Verified Complete | `fflate` ZIP-bomb header inspection (`>100:1` ratio blocked) + `read-excel-file` cached values only; `.xlsm`/`.xls` rejected |
| **JSON / NDJSON Ingestion** | Verified Complete | Explicit nested path resolution, depth limit (`32`), prototype-pollution key filtering, line-level NDJSON errors |
| **Parquet Ingestion** | Verified Complete | PAR1 magic-byte check + zero-network pure-JS hyparquet in Web Worker and CLI (Chromium, Firefox, WebKit E2E verified) |
| **Profiling Engine** | Verified Complete | Welford-stable mean/stddev, quantiles (`p25`/`median`/`p75`), histograms, null vs. blank separation, `EXACT` vs. seeded `SAMPLED` |
| **Virtualized Data Explorer** | Verified Complete | `@tanstack/react-virtual` grid, column visibility (`Escape` to close), search, sort, row inspector, formula-safe CSV export |
| **15 Rule Operators & Scorecard** | Verified Complete | `re2js` linear-time regex, `decimal.js` aggregates, composite keys, `N/A` zero-denominator scoring, critical `releaseBlocked` |
| **Exact-Decimal Reconciliation** | Verified Complete | Duplicate/null key pre-checks, 1:1 ambiguity blocking (`aggregate_sum`/`first_occurrence`), absolute/relative tolerances, count conservation |
| **Schema Contracts & Drift** | Verified Complete | Baseline capture, deterministic diff (`added`/`removed`/`type_changed`/`nullability`/`reordered`/advisory rename), impacted rules |
| **Evidence Reports** | Verified Complete | Single `ReportModel` → A4 PDF (`pdf-lib`, repeating headers, page numbers, masked samples), JSON, formula-safe CSV, Markdown, HTML |
| **Local Persistence & Bundles** | Verified Complete | IndexedDB (`dataverity_db`), opt-in OPFS (`dataverity_projects`), SHA-256 integrity-verified `.dataverity.json` manifests |
| **CLI & Anomaly/Freshness** | Verified Complete | `dataverity` CLI (`profile`, `validate`, `reconcile`, `schema diff`, `report`) with exit codes `0`/`1`/`2`; IQR & MAD outlier detection |

See [docs/FEATURE-MATURITY-MATRIX.md](./docs/FEATURE-MATURITY-MATRIX.md) for full details.

---

## Architecture

```mermaid
flowchart LR
  User["Browser UI (@dataverity/web + @dataverity/ui)"] -->|START / CANCEL| Worker["Web Worker (analytics.worker.ts)"]
  Worker --> Connectors["@dataverity/connectors (CSV, XLSX, JSON, NDJSON, hyparquet)"]
  Worker --> Engine["@dataverity/engine (Profiler, Rules, Scorecard, Reconcile, Schema Diff, Anomaly)"]
  Engine --> Contracts["@dataverity/contracts (Zod Schemas & SHA-256 Manifests)"]
  User --> Reports["@dataverity/reports (Client-Side A4 PDF, JSON, CSV, MD, HTML)"]
  User --> Storage["IndexedDB (dataverity_db) + Opt-In OPFS (dataverity_projects)"]
  CLI["@dataverity/cli"] --> Connectors
  CLI --> Engine
  CLI --> Reports
```

---

## Privacy & Security Model

- **Local-First Processing (No Server Uploads):** File parsing, profiling, validation, and reconciliation run locally in browser Web Workers, and PDF generation (`pdf-lib`) runs client-side in your browser. Automated Playwright tests assert zero external network requests during local workspace analysis.
- **Self-Hosted Analytical Assets:** All parsers (`hyparquet`, `papaparse`, `fflate`, `read-excel-file`) and Web Workers are bundled locally—no third-party CDN or extension calls.
- **Ephemeral Raw Data by Default:** Imported rows stay in session memory and clear on reload unless you explicitly opt into local OPFS storage. Project deletion purges IndexedDB, OPFS, and active worker state.
- **Hardened Parsing & Exports:** Rejects `.xlsm`/`.xls`, inspects ZIP headers before XLSX decompression, evaluates regex via `re2js` (ReDoS-safe), neutralizes CSV formula-injection triggers (`=`, `+`, `-`, `@`, `\t`, `\r`, `\n`) by default, and enforces strict CSP (`connect-src 'self'`, `object-src 'none'`).

*Note: DataVerity provides engineering controls and transparent metrics; it does not claim regulatory or security certification.*

---

## Technology Stack

- **Frontend:** React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, React Router, `@tanstack/react-virtual`
- **Analytical Core:** `hyparquet`, `papaparse`, `fflate`, `read-excel-file`, `re2js`, `decimal.js`, `zod`
- **Reporting:** `pdf-lib`
- **Testing & Quality:** Vitest, Playwright, `@axe-core/playwright`, CycloneDX SBOM (`scripts/generate-sbom.mjs`)

---

## Installation & Quick Start

**Prerequisites:** Node.js `>= 22`, pnpm `>= 10`.

```bash
# Install workspace dependencies
pnpm install --frozen-lockfile

# Start the local Web Workbench (http://127.0.0.1:5173)
pnpm --filter @dataverity/web dev

# Run all verification gates
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm sbom
pnpm --filter @dataverity/web test:e2e
pnpm audit --prod --audit-level=high
```

### CLI Usage Examples

```bash
dataverity profile orders.csv --format json
dataverity validate orders.csv --rules sales_rules.json --format human
dataverity reconcile source.csv target.csv --source-key id --target-key id --value-col amount --policy block
dataverity schema diff baseline.json current.csv
dataverity report orders.csv --rules sales_rules.json --out report.pdf --type pdf
```

---

## Verified Performance Benchmarks

Measured locally in Vitest (`packages/engine/src/__tests__/benchmark.test.ts`, Node.js `v24.15.0`, 3-column synthetic dataset):

| Dataset Size | Mode | Measured Duration |
|---|---|---|
| `10,000` rows × 3 cols | `EXACT` | `38.4 ms` |
| `100,000` rows × 3 cols | `EXACT` | `142.9 ms` |
| `1,000,000` rows × 3 cols | `SAMPLED` (`100,000` reservoir) | `549.0 ms` |

---

## Known Limitations & Roadmap

- Browser memory is bounded; resource limits (`150 MB` CSV/NDJSON/Parquet, `50 MB` compressed / `250 MB` uncompressed XLSX, `32` JSON depth) return `RESOURCE_LIMIT` rather than crashing the tab.
- Parquet supports `UNCOMPRESSED` and `SNAPPY` codecs natively via pure-JS `hyparquet` (`GZIP`/`ZSTD`/`BROTLI`/`LZ4` are not bundled in `v0.1.0-alpha.1`).
- Manual NVDA/VoiceOver/Narrator screen-reader walkthroughs and 200% zoom human UAT remain pending before `v1.0.0`.
- See [docs/KNOWN-LIMITATIONS.md](./docs/KNOWN-LIMITATIONS.md) and [docs/roadmap.md](./docs/roadmap.md) for P1/P2 planned work (`DT-FIX-01` transformation recipes, `DT-DB-01` local read-only DB agent, `DT-MON-01`, `DT-FAB-01`, `DT-MCP-01`).

---

## Audits & Governance

- **Technical Audits:** [Repository](./docs/audits/REPOSITORY-AUDIT.md) | [Architecture](./docs/audits/ARCHITECTURE-AUDIT.md) | [Security](./docs/audits/SECURITY-AUDIT.md) | [Performance](./docs/audits/PERFORMANCE-AUDIT.md) | [Accessibility](./docs/audits/ACCESSIBILITY-AUDIT.md) | [Production Readiness](./docs/audits/PRODUCTION-READINESS.md)
- **Contributing & Security Reporting:** See [CONTRIBUTING.md](./CONTRIBUTING.md), [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), and [SECURITY.md](./SECURITY.md).
- **Master Specification:** [DataVerity-Master-PRD.md](./DataVerity-Master-PRD.md)

---

## Author & License

Created by **Datta Sable** as an independent open-source project (not affiliated with or endorsed by Microsoft or any third-party vendor).  
Licensed under the **MIT License** — see [LICENSE](./LICENSE).
