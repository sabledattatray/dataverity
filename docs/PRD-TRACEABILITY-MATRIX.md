# PRD Traceability Matrix — DataVerity

This document maps [DataVerity-Master-PRD.md](../DataVerity-Master-PRD.md) requirements to atomic implementation paths, tests, and maturity classifications. The full granular table is maintained in [docs/requirements/traceability.md](./requirements/traceability.md).

## Summary by Acceptance Gate

| Gate ID | Priority | Scope | Maturity | Primary Evidence |
|---|---|---|---|---|
| `DT-WS-01` | P0 | Local projects, IndexedDB, opt-in OPFS, signed manifests | **Verified Complete** | `manifest.test.ts`, `phase3.spec.ts` |
| `DT-ING-01` | P0 | CSV, TSV, XLSX, JSON, NDJSON, Parquet (all browser E2E verified) | **Verified Complete** | `connectors.test.ts`, `formats.test.ts`, `phase1.spec.ts`, `phase2.spec.ts`, `ingestion-matrix.spec.ts` |
| `DT-EXP-01` | P0 | Virtualized DataGrid, search, sort, column visibility, safe CSV | **Verified Complete** | `phase1.spec.ts`, `profiler.prop.test.ts` |
| `DT-PRO-01` | P0 | Exact/sampled profiling, Welford math, golden fixtures | **Verified Complete** | `profiler.golden.test.ts`, `profiler.prop.test.ts` |
| `DT-SCO-01` | P0 | Dimensions, `N/A` zero-denominator, coverage, critical block | **Verified Complete** | `scoring.test.ts`, `phase2.spec.ts` |
| `DT-RUL-01` | P0 | 15 P0 rule operators, `re2js` ReDoS guard, starter packs | **Verified Complete** | `rules.test.ts`, `phase2.spec.ts` |
| `DT-RUN-01` | P0 | Immutable run snapshots, distinct statuses, bounded samples | **Verified Complete** | `rules.test.ts`, `phase2.spec.ts` |
| `DT-REC-01` | P0 | `decimal.js` reconciliation, ambiguity block, conservation | **Verified Complete** | `reconcile.test.ts` |
| `DT-SCH-01` | P0 | Baseline schema capture & deterministic diff | **Verified Complete** | `schemaDiff.test.ts` |
| `DT-RPT-01` | P0 | Single-model A4 PDF, JSON, CSV, Markdown, HTML | **Verified Complete** | `reports.test.ts`, `phase4.spec.ts` |
| `DT-SEC-01` | P0 | Zero network exfiltration, CSP, ZIP/CSV/ReDoS/XSS guards | **Verified Complete** | `phase1.spec.ts`, `phase2.spec.ts`, `formats.test.ts`, `rules.test.ts` |
| `DT-A11Y-01` | P0 | `axe-core` 0 violations; manual screen-reader UAT pending | **Implemented — Verification Pending** | `phase1.spec.ts` |
| `DT-PERF-01` | P0 | 10k/100k/1M engine benchmarks + local Lighthouse `100/100/100/100` | **Verified Complete** (Live host Lighthouse pending deploy) | `benchmark.test.ts`, `RELEASE-READINESS-REPORT.md` |
| `DT-SEO-01` | P0 | Canonical, OG, JSON-LD, `sitemap.xml`, `robots.txt`, `404.html` | **Verified Complete** | `phase1.spec.ts`, `phase4.spec.ts` |
| `DT-REL-01` | P0 | CI, `build-info.json`, SBOM, `pnpm audit`, rollback guide | **Verified Complete** | `.github/workflows/ci.yml`, `sbom.cdx.json` |
| `DT-ANO-01` | P1 | IQR / MAD anomaly detection & freshness SLA | **Verified Complete** | `anomaly.test.ts` |
| `DT-CLI-01` | P1 | CLI (`profile`, `validate`, `reconcile`, `schema diff`, `report`) | **Verified Complete** | `cli.test.ts` |
| `DT-FIX-01`, `DT-DB-01` | P1 | Transformation recipes & local read-only DB agent | **Planned** | — |
| `DT-MON-01`, `DT-FAB-01`, `DT-MCP-01` | P2 | Scheduler, Fabric integration, scoped MCP tools | **Deferred** | — |
