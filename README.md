# DataVerity

**Trust your data. Trust your decisions.**

**DataVerity — The Open-Source, Privacy-First Data Quality & Reliability Engineering Workbench**

Profile, validate, reconcile, and verify datasets directly in your browser—without complex infrastructure or uploading raw datasets for remote processing.

No installation. No subscription. Browser-local data processing.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Version: 0.2.0-alpha.3](https://img.shields.io/badge/Version-0.2.0--alpha.3-slate.svg)](./package.json)
[![Node >= 22](https://img.shields.io/badge/Node-%3E%3D22-green.svg)](./package.json)

- **Live Workbench:** [https://dataverity.dattasable.com/](https://dataverity.dattasable.com/)
- **Interactive Synthetic Demo:** [Run `retail_orders_synthetic.csv` in Browser](https://dataverity.dattasable.com/workspace?demo=retail-orders)
- **Sample Dataset & Expected Results:** [`retail_orders_synthetic.csv`](./apps/web/public/samples/retail_orders_synthetic.csv) · [`expected-results.md`](./apps/web/public/samples/expected-results.md)
- **Comparison Guide:** [https://dataverity.dattasable.com/compare](https://dataverity.dattasable.com/compare)
- **Documentation:** [https://dataverity.dattasable.com/docs](https://dataverity.dattasable.com/docs)
- **Contributing & Rule Packs:** [CONTRIBUTING.md](./CONTRIBUTING.md)
- **Repository:** [https://github.com/sabledattatray/dataverity](https://github.com/sabledattatray/dataverity)

---

## Product Screenshot

| Landing & Privacy Overview | Local Workbench — Profile Summary | Rules & Transparent Quality Scorecard |
|---|---|---|
| ![DataVerity Home](./docs/assets/home.png) | ![DataVerity Profile Summary](./docs/assets/workbench-profile.png) | ![DataVerity Rules & Scorecard](./docs/assets/workbench-rules.png) |

---

## Why DataVerity?

DataVerity is designed for **data analysts, Power BI developers, MIS professionals, data engineers, finance teams, and BI consultants** who need practical data quality verification without provisioning cloud infrastructure.

1. **Privacy-First Data Validation:** Validate datasets using browser-local processing without uploading raw records to a remote processing service. Imported rows remain in tab memory by default; OPFS project persistence is strictly opt-in. See [Privacy Architecture](https://dataverity.dattasable.com/privacy) and [Security Model](./SECURITY.md).
2. **Zero Installation:** Start using the browser workbench immediately without installing Python, Docker, Spark, database servers, or cloud pipelines.
3. **Free and Open Source (MIT):** Inspect the source code, contribute improvements, or self-host static builds and CLI checks subject to the MIT License (self-hosting or CI runners still entail normal infrastructure costs).
4. **High-Performance Browser Processing:** Dataset parsing, Welford profiling, rule evaluation, and reconciliation run off the main UI thread in browser Web Workers.
5. **Unified Data Quality Workbench:** Combines ingestion, schema inference, profiling, 17 validation rule operators, reusable JSON rule packs, quality scorecards, exact-decimal financial reconciliation, schema contracts & drift detection, data exploration, and PDF/JSON/CSV/HTML/Markdown exports.
6. **Business-Critical Quality Gates:** High composite scores do not automatically indicate release readiness. Critical rule failures block dataset release even when the overall quality score remains above 99%.

---

## Core Capabilities

| Capability | Status | Details |
|---|---|---|
| **CSV / TSV Ingestion** | Verified Complete | Streaming `papaparse`, BOM stripping, multiline fields, 1-based rejected row refs, leading-zero & `> MAX_SAFE_INTEGER` string preservation |
| **XLSX Safe Ingestion** | Verified Complete | `fflate` ZIP-bomb header inspection (`>100:1` ratio blocked) + `read-excel-file` cached values only; `.xlsm`/`.xls` rejected |
| **JSON / NDJSON Ingestion** | Verified Complete | Explicit nested path resolution, depth limit (`32`), prototype-pollution key filtering, line-level NDJSON errors |
| **Parquet Ingestion** | Verified Complete | PAR1 magic-byte check + zero-network pure-JS `hyparquet` in Web Worker and CLI (Chromium, Firefox, WebKit E2E verified) |
| **Profiling Engine** | Verified Complete | Welford-stable mean/stddev, quantiles (`p25`/`median`/`p75`), histograms, null vs. blank separation, `EXACT` vs. seeded `SAMPLED` |
| **Virtualized Data Explorer** | Verified Complete | `@tanstack/react-virtual` grid, column visibility (`Escape` to close), search, sort, row inspector, formula-safe CSV export |
| **17 Rule Operators & Scorecard** | Verified Complete | `re2js` linear-time regex, AST expressions, functional dependencies, `decimal.js` aggregates, adaptive precision (`100%` reserved for 0 failures), `N/A` zero-denominator scoring, critical `releaseBlocked` |
| **Exact-Decimal Reconciliation** | Verified Complete | Duplicate/null key pre-checks, 1:1 ambiguity blocking (`aggregate_sum`/`first_occurrence`), tolerances, count conservation, mismatch CSV export |
| **Schema Contracts & Drift** | Verified Complete | Baseline capture, JSON baseline import/export, deterministic diff (`added`/`removed`/`type_changed`/`nullability`/`reordered`), impacted rules |
| **Evidence Reports** | Verified Complete | Single `ReportModel` → A4 PDF (`pdf-lib`, Precision Blue, sequential sections, masked samples), JSON (raw precision), formula-safe CSV, Markdown, HTML |
| **Local Persistence & Bundles** | Verified Complete | IndexedDB (`dataverity_db`), opt-in OPFS (`dataverity_projects`), SHA-256 integrity-verified `.dataverity.json` manifests |
| **CLI & Anomaly/Freshness** | Verified Complete | `@dataverity/cli` (`profile`, `validate`, `reconcile`, `schema diff`, `report`) with exit codes `0`/`1`/`2`; IQR & MAD outlier detection |

---

## Observed Synthetic Validation Evidence (v0.1.0-alpha.4)

### Why a 99.98% Quality Score Can Still Fail
An aggregate quality score can conceal a small number of serious business-critical defects. DataVerity separates quality scoring from release governance so critical failures cannot be ignored simply because the overall score is high.

### Observed Manual Alpha.4 Synthetic Banking Results

| Metric | Clean Banking Dataset (`01_clean_loans_2000.csv`) | Corrupted Banking Dataset (`02_corrupted_loans_250k.csv`) |
|---|---|---|
| **Rows** | 2,000 | 250,000 |
| **Active rules** | 11 | 11 |
| **Rule-row evaluations** | 22,000 | 2,750,000 |
| **Execution time** | 12.4 ms | 1,758 ms |
| **Passed / Failed rules** | 11 passed / 0 failed | 5 passed / 6 failed (3 critical, 3 error) |
| **Distinct affected rows / Violation events** | 0 / 0 | 236 / 236 |
| **Composite score** | 100% | 99.98% |
| **Dataset / Dimension coverage** | 100% | 100% dataset / 4 of 6 dimensions |
| **Run status & Release decision** | `PASS` (Allowed) | `FAIL` (**Blocked**) |

*Methodology & limitations:* These are observed manual Alpha.4 synthetic-data test results, not independently certified benchmarks. Execution times vary depending on hardware, browser, dataset characteristics, and validation complexity. Complete defect-detection accuracy is not claimed until compared against the original expected-results manifest, and results should not be extrapolated to unlimited dataset sizes.

---

## Competitive Positioning

**How DataVerity Fits Into the Data Quality Ecosystem** *(last reviewed: 2026-12-06)*

DataVerity complements established data quality and engineering tools. It is not intended to replace every enterprise data observability, governance, or orchestration platform.

| Existing solution | Primary approach | DataVerity's potential advantage | Official docs |
|---|---|---|---|
| **Great Expectations** | Programmatic and managed data validation workflows | Visual browser-local validation for ad hoc datasets | [docs.greatexpectations.io](https://docs.greatexpectations.io/) |
| **Soda Core** | Configuration-driven data quality checks | Lower initial setup requirements for local analysis | [docs.soda.io](https://docs.soda.io/) |
| **AWS Deequ** | Spark-based data quality validation | No Spark infrastructure required for the browser workbench | [pydeequ.readthedocs.io](https://pydeequ.readthedocs.io/) |
| **Monte Carlo** | Enterprise data observability | Lightweight local-first ad hoc validation | [docs.montecarlodata.com](https://docs.montecarlodata.com/) |
| **Microsoft Purview** | Enterprise data governance and discovery | Standalone dataset-level quality verification | [learn.microsoft.com/purview](https://learn.microsoft.com/en-us/purview/) |
| **OpenRefine** | Interactive data cleaning and transformation | Dedicated business rule validation and quality gates | [openrefine.org/docs](https://openrefine.org/docs) |
| **Excel / Power Query** | Spreadsheet analysis and transformation | Reusable validation packs and dedicated quality scoring | [learn.microsoft.com/power-query](https://learn.microsoft.com/en-us/power-query/) |
| **Python / Pandas** | Programmatic data analysis and validation | Visual configuration without custom scripts for supported rules | [pandas.pydata.org/docs](https://pandas.pydata.org/docs/) |

See the full [DataVerity vs Traditional Data Quality Tools](https://dataverity.dattasable.com/compare) guide for architectural tradeoffs and scope boundaries.

---

## Target Users & Practical Use Cases

- **Data Analysts:** Validate unfamiliar CSV and spreadsheet datasets before performing analysis.
- **Power BI Developers:** Check source data quality, duplicate keys, and stripped leading zeros before creating semantic models and dashboards.
- **MIS Professionals:** Identify missing identifiers, duplicate records, and inconsistent operational reporting data.
- **Data Engineers:** Verify schemas, baseline validation contracts, and Parquet/NDJSON staging files.
- **Finance & Banking Teams:** Evaluate financial balances, loan records, date sequences, and exact-decimal reconciliation results.
- **Logistics Teams:** Validate shipment records, identifiers, status values, and numeric fields using custom reusable rule packs.
- **BI Consultants:** Perform repeatable client dataset assessments using portable JSON rule packs and exportable reports.

---

## Getting Started

1. Open [https://dataverity.dattasable.com/workspace](https://dataverity.dattasable.com/workspace) (or load the built-in synthetic demo at `/workspace?demo=retail-orders`).
2. Drop a local CSV, TSV, XLSX, JSON, NDJSON, or Parquet file.
3. Confirm inferred column types and run browser-local profiling (`EXACT` or `SAMPLED`).
4. Configure or import a JSON rule pack, execute full-dataset validation, inspect failures, reconcile against a target file, or export A4 PDF/JSON/CSV/Markdown/HTML reports.

### CLI Usage Examples

```bash
dataverity profile orders.csv --format json
dataverity validate orders.csv --rules sales_rules.json --format human
dataverity reconcile source.csv target.csv --source-key id --target-key id --value-col amount --policy block
dataverity schema diff baseline.json current.csv
dataverity report orders.csv --rules sales_rules.json --out report.pdf --type pdf
```

---

## Supported File Formats

- **CSV / TSV:** Streaming `papaparse`, BOM stripping, multiline fields, leading-zero & large-integer string preservation.
- **XLSX:** `fflate` ZIP-bomb protection (`>100:1` ratio blocked) + `read-excel-file` cached cell values only (`.xlsm`/`.xlsb`/`.xls` rejected).
- **JSON / NDJSON:** Explicit nested path extraction, depth cap (`32`), prototype-pollution guard, line-level NDJSON error tracking.
- **Parquet:** `PAR1` magic-byte check + pure-JS `hyparquet` (`UNCOMPRESSED` and `SNAPPY` codecs).

---

## Validation Engine Capabilities

- **17 Deterministic Operators:** `not_null`, `not_blank`, `unique_key`, `accepted_values`, `numeric_range`, `date_range`, `regex` (`re2js`), `type_check`, `length_range`, `cross_column_comparison`, `cross_column_expression` (AST + `decimal.js`), `functional_dependency`, `conditional_required`, `row_count_bounds`, `duplicate_rows`, `foreign_key`, `aggregate_reconciliation`.
- **Transparent Quality Scoring:** Reserves `100%` exclusively for zero failed evaluations with adaptive decimal precision, reports `N/A` for unassessed dimensions, preserves raw numeric precision in JSON exports, and blocks release on critical failures.

---

## Privacy & Security Architecture

- **Browser-Local Raw Data Processing:** File parsing, Web Worker profiling, rule evaluation, reconciliation, and client-side PDF generation run in browser memory.
- **Temporary In-Memory Session State:** Imported rows and custom rules stay in session memory and clear on tab reload or close.
- **Optional Local Persistence:** Project metadata uses IndexedDB (`dataverity_db`); raw file persistence in OPFS (`dataverity_projects`) is strictly opt-in and user-deletable.
- **Application Asset Requests & External Links:** Static JS/CSS/WASM assets load from the hosting origin under strict CSP (`connect-src 'self'`, `object-src 'none'`); outbound documentation/GitHub links open external URLs only when clicked.
- **Exported Reports & Bundles:** PDFs and issue CSVs mask sample values by default; CSV exports neutralize formula-injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`, `\n`).
- **Self-Hosting Considerations:** Self-hosting requires standard static web hosting and appropriate HTTP security headers (`_headers` / `.htaccess` included).

*Note: DataVerity provides documented engineering controls and transparent metrics; it does not claim absolute security or regulatory certification.*

---

## Technical Architecture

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

## Local Development & Self-Hosting

**Prerequisites:** Node.js `>= 22`, pnpm `>= 10`.

```bash
pnpm install --frozen-lockfile
pnpm --filter @dataverity/web dev
```

---

## Testing & Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm sbom
pnpm --filter @dataverity/web test:e2e
pnpm audit --prod --audit-level=high
```

---

## Known Limitations & Alpha Status

DataVerity (`v0.2.0-alpha.3`) is an **alpha prerelease**:
- Browser memory is bounded (`150 MB` CSV/NDJSON/Parquet, `50 MB` compressed / `250 MB` uncompressed XLSX, `32` JSON depth).
- Parquet supports `UNCOMPRESSED` and `SNAPPY` codecs only; XLSX reads cached values only.
- Manual screen-reader UAT (NVDA, VoiceOver, Narrator), private 250,000-row banking regression, and remaining manual UAT steps (`Step 34+`) remain pending before `v1.0.0`.
- See [docs/KNOWN-LIMITATIONS.md](./docs/KNOWN-LIMITATIONS.md) and [docs/testing/UAT-TRACKER.md](./docs/testing/UAT-TRACKER.md) for full details.

---

## Documentation

- **Documentation Index:** [docs/README.md](./docs/README.md)
- **Authoritative Audits:** [docs/audits/README.md](./docs/audits/README.md)
- **Versioned Release Evidence:** [docs/releases/README.md](./docs/releases/README.md)
- **Centralized UAT Tracker:** [docs/testing/UAT-TRACKER.md](./docs/testing/UAT-TRACKER.md)
- **Historical Archive:** [docs/archive/README.md](./docs/archive/README.md)

---

## Roadmap

See [docs/roadmap.md](./docs/roadmap.md) and [https://dataverity.dattasable.com/roadmap](https://dataverity.dattasable.com/roadmap) for planned P1/P2 capabilities (`DT-FIX-01` transformation recipes, `DT-DB-01` local read-only DB agent, `DT-MON-01`, `DT-FAB-01`, `DT-MCP-01`).

---

## Contribution Guidelines

Read [CONTRIBUTING.md](./CONTRIBUTING.md), [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), and [SECURITY.md](./SECURITY.md) before opening issues or pull requests.

---

## License

Licensed under the **MIT License** — see [LICENSE](./LICENSE).

---

## Author & Maintainer

Created and maintained by **Datta Sable** as an independent open-source project (not affiliated with or endorsed by Microsoft or any third-party vendor).  
Website: [https://dattasable.com/](https://dattasable.com/)
