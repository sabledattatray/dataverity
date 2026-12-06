# DataVerity Technical Architecture

**Version:** 1.0 (Phase 0 Baseline)  
**Target Stack:** TypeScript (strict), React 19, Vite 8, Tailwind CSS v4, DuckDB-Wasm, Apache Arrow, Web Workers, IndexedDB + opt-in OPFS.

## 1. Architectural Principles

1. **Local-First & Zero Server Dependency (MVP):** All parsing, profiling, rule evaluation, reconciliation, schema diffing, and report generation run inside the user's browser. No raw data or file metadata is transmitted over the network.
2. **Strict Separation of Concerns:**
   - `packages/contracts`: Zod-validated runtime schemas, TypeScript types, error codes, and versioned manifest/report contracts.
   - `packages/connectors`: Format detection (extension + magic bytes), resource budget guards, and streaming/bounded parsers (CSV/TSV, XLSX, JSON/NDJSON, Parquet).
   - `packages/engine`: Pure analytical core—profiling, quality score math, rule evaluation (`re2js`), reconciliation (`decimal.js`), and schema diffing. Runs inside Web Workers and Node/Vitest for golden parity.
   - `packages/reports`: Deterministic exporters (A4 PDF via `pdf-lib`, JSON, formula-safe CSV, Markdown, accessible HTML) consuming a single validated result model.
   - `packages/ui`: Design tokens (`tokens.css`) and accessible React primitives (Button, Input, Select, Dialog, Tabs, DataGrid, Chart, MetricCard, Status, Toast, ErrorBoundary).
   - `packages/fixtures`: Deterministic synthetic datasets with seeds, data dictionaries, and independent golden expected results.
   - `apps/web`: Public prerendered site + local-first workspace shell + Web Worker coordinator + IndexedDB/OPFS persistence.
3. **Non-Blocking UI:** Main thread owns React rendering and user interaction. CPU-intensive ingestion and analytics execute in dedicated Web Workers.

## 2. Worker Execution Protocol

```
Main Thread (UI)                         Analytical Web Worker
      |                                            |
      |--- START(jobId, operation, config) ------->|
      |                                            | (validate config, check budgets)
      |<-- PROGRESS(jobId, phase, done?, total?) --|
      |                                            | (stream/compute in DuckDB-Wasm / JS)
      |<-- RESULT(jobId, validatedResult) ---------|
      |   OR                                       |
      |<-- ERROR(jobId, errorCode, safeMessage) ---|
      |                                            |
      |--- CANCEL(jobId) ------------------------->| (abort stream / terminate & release)
```

- **Typed Error Codes (`packages/contracts`):** `INVALID_FORMAT`, `RESOURCE_LIMIT`, `SCHEMA_MISMATCH`, `CANCELLED`, `STORAGE_QUOTA`, `UNSUPPORTED_BROWSER`, `RULE_ERROR`.
- **Stale Job Protection:** Every message carries `jobId`; UI ignores messages for cancelled or superseded jobs.
- **Cancellation:** Long-running operations expose phase, measurable progress (never fabricated percentages), elapsed time, and a Cancel button. Hard cancellation terminates/restarts the worker if cooperative abort does not complete promptly, releasing DuckDB tables and transferred buffers.
- **SQL Safety:** All DuckDB-Wasm queries use parameterized bindings and explicit identifier quoting (`"col"` with `""` escaping); untrusted user input is never concatenated into SQL.

## 3. Data Flow

1. **Ingestion (`DT-ING`):** User selects file → magic-byte + extension check → resource budget check (size, ZIP expansion ratio, JSON depth) → preview bounded rows → schema inference with confidence/ambiguity warnings → user confirms types, null tokens, locale, and dataset name.
2. **Storage (`DT-WS`):** Metadata saved to IndexedDB (`dataverity_db`). Raw data stays in worker memory/DuckDB table (ephemeral) unless user explicitly opts into OPFS persistence.
3. **Profiling (`DT-PRO`):** Worker computes exact or deterministic-seeded sample statistics, distinguishing exact vs. approximate algorithms and returning `N/A` for inapplicable types.
4. **Rules & Scoring (`DT-RUL`, `DT-RUN`, `DT-SCO`):** Rules execute against the dataset snapshot, producing an immutable `Run` record (`PASS`/`FAIL`/`SKIPPED`/`ERROR`/`CANCELLED`). Quality dimensions compute explicit denominators; zero denominators yield `N/A`.
5. **Reconciliation (`DT-REC`):** Source and target datasets are checked for duplicate/null keys before join. Exact decimal arithmetic (`decimal.js`) and explicit tolerance/grain policies produce reconciled totals (`matched + unmatched + excluded = total` on each side).
6. **Reporting (`DT-RPT`):** Single validated `Report` model drives PDF, JSON, CSV (formula-injection escaped by default), Markdown, and accessible HTML outputs.

## 4. Future Phase Extensibility (P1/P2)

- `apps/cli` (P1) and `apps/agent` (P1 local read-only DB agent) will import `packages/contracts` and `packages/engine` directly so CLI/browser results match golden fixtures identically.
- Enterprise monitoring, Fabric integration, and MCP tools (P2) remain gated behind explicit feature/deployment flags and separate security reviews.
