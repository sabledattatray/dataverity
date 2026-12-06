# DataVerity Roadmap

**Baseline:** [DataVerity-Master-PRD.md](../DataVerity-Master-PRD.md)  
**Current Version:** `0.1.0-alpha.0`

## Completed (Verified on `chore/enterprise-audit-and-dataverity-polish`)
- **Phase 0 (Foundation):** ADRs (`0001`–`0003`), threat model, design tokens (`tokens.css`), monorepo, CI baseline.
- **Phase 1 (Core Workbench):** Magic-byte detection, CSV/TSV streaming parser, Welford profiler, `mulberry32` deterministic sampling, virtualized `DataGrid` (with column visibility), synthetic `retail_orders` golden fixture.
- **Phase 2 (Formats, Rules & Scoring):** XLSX (`fflate` + `read-excel-file`), JSON/NDJSON, Parquet (`PAR1` + self-hosted DuckDB-Wasm), 15 rule operators (`re2js` + `decimal.js`), quality scorecard (`N/A` on zero denominator, critical release blocker).
- **Phase 3 (Reconciliation, Schema & Persistence):** Source-to-target exact-decimal reconciliation, baseline schema diff, IndexedDB (`dataverity_db`), opt-in OPFS (`dataverity_projects`), SHA-256-signed `.dataverity.json` manifests.
- **Phase 4 (Reports, SEO & Hardening):** A4 PDF (`pdf-lib`), JSON, formula-safe CSV, Markdown, HTML reports; per-route SEO/canonical/OG/JSON-LD, `sitemap.xml`, `robots.txt`, `_headers` CSP; 10k/100k/1M benchmarks.
- **Phase 5 (Release Readiness):** CycloneDX 1.5 SBOM, Deployment & Rollback Runbook, Release Evidence Report.
- **Phase 6 (P1 CLI & Anomaly/Freshness):** `apps/cli` (`profile`, `validate`, `reconcile`, `schema diff`, `report`) + IQR/MAD outlier detection & freshness SLA.

## Next (P1 Increments — Planned)
- **Non-Destructive Transformation Recipes (`DT-FIX-01`):** Trim, case normalization, explicit type conversion, null replacement, deterministic deduplication preview.
- **Local Read-Only Database Agent (`DT-DB-01`):** Loopback-bound (`127.0.0.1`) PostgreSQL and SQL Server read-only connector with OS secret store.
- **v1.0.0 Release Gate:** Manual NVDA/VoiceOver accessibility UAT, Lighthouse lab run on preview host, and owner approval to tag `v1.0.0`.

## Future (P2 Increments — Deferred)
- **Observability & Scheduling (`DT-MON-01`):** Self-hosted scheduler, historical snapshots, alerting, tenant isolation.
- **Microsoft Fabric & Power BI (`DT-FAB-01`):** Read-only Fabric SQL/OneLake validation workflows.
- **Scoped MCP Tools (`DT-MCP-01`):** Explicit-consent local dataset analysis tools.
