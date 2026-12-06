# Performance & Scalability Audit — DataVerity

**Audit Date:** 2026-12-06  
**Scope:** Main-thread responsiveness, Web Worker offloading, virtualization, resource budgets, and measured benchmarks.

## Findings

| ID | Severity | Finding | Affected Files | Evidence & Impact | Recommended Remediation & Verification |
|---|---|---|---|---|---|
| **PERF-01** | **Medium** | Main JS bundle (`index-*.js`, `~992 kB` raw / `~350 kB` gzip) includes all workspace tabs and `pdf-lib` on public landing routes | `apps/web/src/App.tsx`, `apps/web/src/pages/WorkspacePage.tsx` | Increases initial parse/download cost on `/` and `/docs`. | Lazy-load `WorkspacePage` via `React.lazy` + `Suspense` so public routes stay small. Verify split chunk sizes in `vite build`. |
| **PERF-02** | **Low (Verified)** | Profiling & rule evaluation offloaded to Web Worker with `@tanstack/react-virtual` grid | `apps/web/src/workers/analytics.worker.ts`, `packages/ui/src/components/DataGrid.tsx` | Main thread remains responsive; DOM only materializes visible rows (`overscan: 12`). | Maintain worker-only analytics execution. |
| **PERF-03** | **Low (Verified)** | 10k, 100k, and 1M-row engine benchmarks measured in Vitest | `packages/engine/src/__tests__/benchmark.test.ts` | Measured (`3 cols`, Node v24): 10k=`38.4 ms`, 100k=`142.9 ms` (`EXACT`), 1M=`549.0 ms` (`SAMPLED` 100k). | Record browser-side Lighthouse lab scores after preview deployment. |
| **PERF-04** | **Low** | Configurable resource budgets (`150 MB` CSV/NDJSON/Parquet, `50 MB` compressed XLSX, `250 MB` uncompressed XLSX, `32` JSON depth) enforced | `packages/connectors/src/csv.ts`, `packages/connectors/src/xlsx.ts`, `packages/connectors/src/json.ts` | Prevents unbounded OOM crashes; large datasets gracefully return `RESOURCE_LIMIT`. | Disclose exact browser memory boundaries in `KNOWN-LIMITATIONS.md`. |
