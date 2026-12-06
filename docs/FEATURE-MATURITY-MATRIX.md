# Feature Maturity Matrix — DataVerity

**Classification Legend:** `Verified Complete` | `Implemented — Verification Pending` | `Experimental` | `In Development` | `Planned` | `Deferred`

| Feature | Maturity | Implementation | Verification Evidence |
|---|---|---|---|
| CSV / TSV Ingestion & Leading-Zero Preservation | **Verified Complete** | `packages/connectors/src/csv.ts`, `infer.ts` | `connectors.test.ts` + `phase1.spec.ts` |
| XLSX Safe Ingestion (ZIP-Bomb Guard, No Macros) | **Verified Complete** | `packages/connectors/src/xlsx.ts`, `detect.ts` | `formats.test.ts` |
| JSON / NDJSON Ingestion (Depth & Prototype Guard) | **Verified Complete** | `packages/connectors/src/json.ts` | `formats.test.ts` + `phase2.spec.ts` |
| Parquet Ingestion (Zero-Network `hyparquet`) | **Verified Complete** | `packages/connectors/src/parquet.ts`, `analytics.worker.ts`, `cli.ts` | `formats.test.ts` + `ingestion-matrix.spec.ts` (Chromium/Firefox/WebKit) |
| Welford Profiler & Deterministic Sampling | **Verified Complete** | `packages/engine/src/profiler.ts`, `sampling.ts` | `profiler.golden.test.ts`, `profiler.prop.test.ts`, `benchmark.test.ts` |
| Virtualized Data Explorer & CSV Injection Guard | **Verified Complete** | `packages/ui/src/components/DataGrid.tsx`, `csvExport.ts` | `phase1.spec.ts` + `profiler.prop.test.ts` |
| 15 P0 Rule Operators (`re2js`, `decimal.js`) | **Verified Complete** | `packages/engine/src/rules/evaluate.ts` | `rules.test.ts` + `phase2.spec.ts` |
| Quality Dimensions & Composite Scorecard (`N/A`) | **Verified Complete** | `packages/engine/src/scoring/scorecard.ts` | `scoring.test.ts` + `phase2.spec.ts` |
| Source-to-Target Exact-Decimal Reconciliation | **Verified Complete** | `packages/engine/src/reconcile/reconcile.ts` | `reconcile.test.ts` |
| Schema Contract Baseline & Deterministic Diff | **Verified Complete** | `packages/engine/src/schema/diff.ts` | `schemaDiff.test.ts` |
| IndexedDB + Opt-In OPFS + Signed Manifests | **Verified Complete** | `apps/web/src/storage/idb.ts`, `opfs.ts`, `project.ts` | `manifest.test.ts` + `phase3.spec.ts` |
| A4 PDF, JSON, CSV, Markdown, HTML Reports | **Verified Complete** | `packages/reports/src/pdf.ts`, `exporters.ts` | `reports.test.ts` + `phase4.spec.ts` |
| SEO (Pre-Rendered Routes, Canonical, OG PNG, JSON-LD, Sitemap, Robots, 404) | **Verified Complete** | `apps/web/src/components/Layout.tsx`, `postbuild-seo.mjs`, `og-image.png` | `phase1.spec.ts` + `phase4.spec.ts` (non-JS HTML verified) |
| WCAG 2.2 AA Accessibility | **Implemented — Verification Pending** | `packages/ui/`, `apps/web/` | `axe-core` 0 violations; manual NVDA/VoiceOver UAT pending |
| DataVerity CLI (`profile`, `validate`, `reconcile`, `schema diff`, `report`) | **Verified Complete** | `apps/cli/src/cli.ts` | `cli.test.ts` |
| Anomaly Detection (IQR / MAD) & Freshness SLA | **Verified Complete** | `packages/engine/src/anomaly/analyze.ts` | `anomaly.test.ts` |
| Non-Destructive Remediation Recipes (`DT-FIX-01`) | **Planned** | — | P1 roadmap |
| Local Read-Only DB Agent (`DT-DB-01`) | **Planned** | — | P1 roadmap |
| Scheduler/Monitoring (`DT-MON-01`), Fabric (`DT-FAB-01`), MCP (`DT-MCP-01`) | **Deferred** | — | P2 roadmap |
