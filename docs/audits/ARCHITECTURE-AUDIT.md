# Architecture Audit — DataVerity

**Audit Date:** 2026-12-06  
**Scope:** Package boundaries, Web Worker protocol, DuckDB-Wasm lifecycle, storage keys, and CLI/browser parity.

## Findings

| ID | Severity | Finding | Affected Files | Evidence & Impact | Recommended Remediation & Verification |
|---|---|---|---|---|---|
| **ARCH-01** | **Medium** | DuckDB-Wasm singleton instance in `analytics.worker.ts` lacks explicit reset/termination on `CANCEL` | `apps/web/src/workers/analytics.worker.ts` | If a large Parquet query is cancelled, `duckDbPromise` remains allocated in worker memory until tab close. | Reset `duckDbPromise` and call `db.terminate()` on fatal worker errors or explicit worker reset; verify cancellation cleanly aborts active jobs. |
| **ARCH-02** | **Medium** | `WorkspacePage.tsx` eagerly bundles analytical panels into the main route chunk | `apps/web/src/App.tsx`, `apps/web/src/pages/WorkspacePage.tsx` | Public visitors on `/` download workspace panel code unnecessarily. | Wrap `WorkspacePage` in `React.lazy` + `Suspense` so public pages stay lightweight. Verify `vite build` emits separate workspace chunk. |
| **ARCH-03** | **Low** | Storage identifiers (`dataverity_db`, `dataverity_projects`, `dataverity-theme`) are already standardized | `apps/web/src/storage/idb.ts`, `apps/web/src/storage/opfs.ts`, `apps/web/src/components/Layout.tsx` | Audited storage keys: no legacy `datatrust_*` keys remain in code; IndexedDB schema is at `v1`. | Maintain `DB_VERSION = 1` and add explicit migration hooks before any `v2` schema change. |
| **ARCH-04** | **Low** | Browser Parquet E2E test relies on `PAR1` unit test + worker bundle verification rather than an in-browser `.parquet` upload fixture | `packages/connectors/src/__tests__/formats.test.ts`, `apps/web/tests/phase2.spec.ts` | DuckDB-Wasm `.wasm` and `.worker.js` are bundled locally, but full browser Parquet round-trip is marked partial. | Keep `DT-ING-01e` honestly classified as `Implemented — Verification Pending` for full browser E2E `.parquet` fixture. |
