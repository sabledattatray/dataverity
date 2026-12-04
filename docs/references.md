# Reference Verification Backlog & Dependency Inventory

**Last verified:** 2026-12-04  
**Verification method:** Live `npm view` registry queries and official documentation review.

## 1. Core Runtime Dependencies (P0)

| Package | Verified Version | License | Purpose | Security & Compatibility Notes |
|---|---|---|---|---|
| `@duckdb/duckdb-wasm` | `1.33.1-dev57.0` | MIT | In-browser analytical SQL & Parquet engine | Must self-host `.wasm` and `.worker.js` bundles (no CDN requests in local mode). Requires `application/wasm` MIME type. |
| `apache-arrow` | `21.2.0` | Apache-2.0 | Columnar interchange with DuckDB-Wasm | Pin exact compatible version with `@duckdb/duckdb-wasm`. |
| `react` / `react-dom` | `19.3.1` | MIT | UI rendering | Strict mode enabled. |
| `vite` | `8.4.1` | MIT | Build tool, Web Worker & WASM bundling | Native ES module Web Workers and local `.wasm` asset hashing. |
| `zod` | `4.6.7` | MIT | Runtime schema validation & TS inference | Validates all contracts, manifests, rule packs, and worker messages. |
| `papaparse` | `5.7.1` | MIT | Streaming CSV/TSV parser in Web Worker | Supports chunked streaming, custom delimiters, quotes, escapes, and abort/cancellation. |
| `read-excel-file` | `9.3.20` | MIT | Browser-safe XLSX reader | Replaces `xlsx@0.18.5` (rejected due to known CVEs and SheetJS license/maintenance split). Does not execute macros/formulas. |
| `fflate` | `0.8.3` | MIT | ZIP header inspection before XLSX parse | Enforces compressed-to-uncompressed expansion ratio and entry count limits to prevent ZIP bombs. |
| `re2js` | `2.10.0` | MIT | Linear-time RE2 regex engine | Mitigates ReDoS attacks in user-defined regex rules. |
| `decimal.js` | `10.6.0` | MIT | Arbitrary-precision decimal arithmetic | Prevents IEEE-754 floating-point drift in financial reconciliation and exact numeric checks. |
| `pdf-lib` | `1.17.1` | MIT | Client-side A4 PDF report generation | Produces selectable/searchable text and vector tables/charts with zero server calls. |
| `tailwindcss` | `4.3.5` | MIT | Utility CSS with CSS variable tokens | Paired with `tokens.css` for light/dark theme parity. |
| `lucide-react` | `1.87.0` | ISC | Accessible UI icons | Paired with `aria-hidden="true"` or accessible labels. |
| `@tanstack/react-table` | `9.3.1` | MIT | Headless table state management | Powers Data Explorer sorting, filtering, column visibility. |
| `@tanstack/react-virtual` | `3.14.32` | MIT | Virtualized grid rows/columns | Ensures bounded DOM nodes for 100k–1M+ row datasets. |

## 2. Development & Testing Dependencies

| Package | Verified Version | License | Purpose |
|---|---|---|---|
| `typescript` | Latest 5.x | Apache-2.0 | Strict static type checking (`strict: true`, `noUncheckedIndexedAccess: true`). |
| `vitest` | `5.1.2` | MIT | Unit, property, and worker contract tests. |
| `@playwright/test` | `1.65.2` | Apache-2.0 | End-to-end browser flows, offline/network assertions, PDF export verification. |
| `@axe-core/playwright` | `4.14.1` | MPL-2.0 | Automated WCAG 2.2 AA accessibility checks (dev-only). |

## 3. Rejected Dependencies

- **`xlsx` (`0.18.5`, Apache-2.0):** Rejected. The npm-published `0.18.5` release has unpatched prototype pollution and ReDoS advisories; newer SheetJS releases moved off npm under a custom source-available license.
- **CDN-hosted DuckDB-Wasm (e.g., jsDelivr):** Rejected for default local mode because external network calls violate the zero-telemetry/local-only privacy guarantee (PRD §31).

## 4. Standards & Official Guidance Referenced

- **WCAG 2.2 AA:** W3C Web Content Accessibility Guidelines 2.2 (focus appearance, target size, keyboard navigation, contrast >= 4.5:1 / 3:1).
- **OWASP CSV Injection (Formula Injection):** Neutralize leading `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, and full-width equivalents (`＝`, `＋`, `－`, `＠`) on CSV export by default, with explicit opt-out.
- **OWASP File Upload Security:** Validate file extension + magic-byte signature, enforce size/depth/expansion budgets, treat all cell content as untrusted text.
- **CSP for WebAssembly:** `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none';` (no blanket `'unsafe-eval'`).
