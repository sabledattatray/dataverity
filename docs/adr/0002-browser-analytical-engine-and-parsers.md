# ADR-0002: Browser Analytical Engine, Parsers, and Report Exporters

**Status:** Proposed (Phase 0 Gate)  
**Date:** 2026-12-04  
**Context:** PRD §11, §13, §15, §17, §21, §23, §31

## Decision

1. **Analytical SQL & Parquet Engine:** `@duckdb/duckdb-wasm` (`1.33.1-dev57.0`, MIT) + `apache-arrow` (`21.2.0`, Apache-2.0), executed inside a dedicated Web Worker with self-hosted WASM/worker assets.
2. **CSV/TSV Parsing:** `papaparse` (`5.7.1`, MIT) in streaming/chunked worker mode for preview, delimiter/encoding inspection, and row-level error tracking, feeding validated batches into DuckDB-Wasm or typed columnar buffers.
3. **XLSX Parsing:** `fflate` (`0.8.3`, MIT) for pre-parse ZIP header inspection (decompression ratio and entry limits) followed by `read-excel-file` (`9.3.20`, MIT). Cached formula values only; macros/scripts never executed. `xlsx@0.18.5` is explicitly banned due to CVEs.
4. **JSON / NDJSON Parsing:** Streaming line-by-line parser for NDJSON and depth-bounded parser for JSON arrays/explicit nested paths.
5. **Regex Evaluation:** `re2js` (`2.10.0`, MIT) for linear-time regex matching to eliminate ReDoS risk in user-supplied rules.
6. **Exact Financial Arithmetic:** `decimal.js` (`10.6.0`, MIT) for monetary/decimal reconciliation tolerances and exact comparisons.
7. **PDF Generation:** `pdf-lib` (`1.17.1`, MIT) for A4 portrait executive PDFs with selectable text, dynamic pagination, repeating table headers, vector charts, and consistent metadata.

## Consequences

- Every core computation runs 100% locally in the browser with zero external API dependencies.
- Worker cancellation terminates long-running operations safely and releases DuckDB tables/buffers.
