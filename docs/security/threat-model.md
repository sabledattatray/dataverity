# Dataverity Security Threat Model

**Version:** 1.0 (Phase 0 Baseline)  
**Scope:** Browser-local MVP (P0) and planned local DB agent / CLI (P1+)  
**References:** PRD §11, §12, §15, §27, §31; OWASP File Upload & CSV Injection Guidance.

## 1. Security Posture & Trust Boundaries

- **Untrusted Inputs:** All imported files (CSV, TSV, XLSX, JSON, NDJSON, Parquet), filenames, column headers, cell values, imported project manifests, and user-entered regex patterns are **untrusted data**, never executable instructions.
- **Trust Boundary 1 (Browser Sandbox):** Main thread UI vs. Web Worker / DuckDB-Wasm.
- **Trust Boundary 2 (Local Storage):** Ephemeral worker memory vs. IndexedDB / opt-in OPFS on shared devices.
- **Trust Boundary 3 (Future P1 Local Agent):** Browser UI vs. loopback-only local DB agent (`127.0.0.1`).

## 2. Threat Matrix & Mitigations

| ID | Threat | Attack Vector | Mitigation (P0/P1) | Verification |
|---|---|---|---|---|
| **SEC-01** | **Decompression / ZIP Bomb** | Crafted `.xlsx` or compressed payload expanding to gigabytes in memory | Pre-inspect ZIP central directory with `fflate` before parsing: enforce max compressed size, max uncompressed size (configurable budget, default 250 MB), max entry count, and max compression ratio (e.g., 100:1). | Unit & security tests with high-ratio ZIP fixture -> `RESOURCE_LIMIT`. |
| **SEC-02** | **CSV / Formula Injection** | Cell starting with `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, or full-width `＝`, `＋`, `－`, `＠` executed when exported CSV is opened in Excel/Sheets | Neutralize dangerous prefixes by default on all CSV exports (prepend `'` or space + quote escaping per OWASP), with documented explicit opt-out for trusted pipelines. | Unit tests for all trigger prefixes and full-width variants. |
| **SEC-03** | **XSS via Cell Values / Filenames** | `<script>`, `onerror=`, or SVG payloads in cell values, column names, or dataset names | Render all data values strictly via React text nodes (no `dangerouslySetInnerHTML`). Sanitize any permitted HTML/Markdown in docs. Enforce strict CSP. | Playwright security test with XSS payload cells. |
| **SEC-04** | **ReDoS (Regex Denial of Service)** | Catastrophic backtracking regex in user-defined or imported rule packs | Evaluate all regex rules with `re2js` (linear-time RE2 engine) rather than native `RegExp`, plus worker timeout/cancellation. | Unit test with classic ReDoS pattern `(a+)+$` completing in <10ms. |
| **SEC-05** | **Macro / Script Execution in XLSX** | `.xlsm` or `.xlsx` containing VBA macros or formula evaluation | Reject `.xlsm` / macro-enabled formats; use `read-excel-file` which reads cached values only and never evaluates formulas or scripts. | Security test with macro/formula fixture. |
| **SEC-06** | **Nested JSON / Billion Laughs / Prototype Pollution** | Deeply nested JSON or `__proto__` / `constructor` keys in JSON or manifests | Enforce max JSON nesting depth (default 32), validate manifests with `zod` (stripping unknown keys), use `Object.create(null)` or `Map` for key-value lookups. | Unit tests for deep nesting and `__proto__` keys. |
| **SEC-07** | **Worker Resource Exhaustion** | Huge file or unbounded cardinality causing browser tab OOM | Enforce configurable row/memory/cardinality budgets, stream/chunk where supported, bound top-K and failure sample counts, release tables on cancel/delete. | Worker cancellation & resource-limit tests. |
| **SEC-08** | **SQL Injection in DuckDB-Wasm** | Malicious column/table names (`"; DROP TABLE ...`) | Use parameterized queries for values; strictly quote/escape all SQL identifiers (`"` doubled) and never interpolate raw user SQL in MVP. | Unit tests with adversarial column names. |
| **SEC-09** | **Unauthorized Network Exfiltration** | Telemetry, CDN assets, or third-party scripts leaking local data | Self-host all fonts, JS, and DuckDB-Wasm `.wasm`/`.worker.js` files. Zero network calls in local mode; CSP `connect-src 'self'`. | Playwright network-interception test asserting 0 external requests. |
| **SEC-10** | **Local Storage Exposure** | Sensitive data persisting on shared machines | Raw data is ephemeral in memory by default; OPFS persistence is opt-in with clear warning. Project deletion purges IndexedDB, OPFS, and worker state. | E2E test verifying delete removes all stored objects. |
| **SEC-11** | **Dependency Compromise** | Vulnerable or malicious npm packages (e.g., `xlsx@0.18.5`) | Ban `xlsx@0.18.5`, pin lockfile, run `pnpm audit` in CI (zero unresolved critical/high production advisories), generate SBOM on release. | CI `pnpm audit` gate. |
| **SEC-12** | **SSRF / Credential Leakage (P1 Local Agent)** | Malicious web page calling local DB agent or leaking DB passwords | Deferred to P1: bind `127.0.0.1` only, require origin allowlist + per-session token, OS secret store, read-only DB role, block writes/DDL. | P1 agent security suite. |

## 3. Content Security Policy (Baseline)

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
```
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
