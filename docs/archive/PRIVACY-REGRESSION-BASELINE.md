# DataVerity — Privacy & Security Regression Baseline (Phase 0)

- **Branch:** `chore/analytical-engine-reliability-upgrade`
- **Date:** 2026-12-06

## Verified Controls

1. **Zero External Network Requests During Dataset Workflows:**
   - Verified by Playwright E2E (`phase1.spec.ts` and `ingestion-matrix.spec.ts`) across Chromium, Firefox, and WebKit: synthetic demo, CSV ingestion, and DuckDB-Wasm Parquet ingestion emit `0` external network requests.
2. **Content Security Policy (`apps/web/scripts/postbuild-seo.mjs`):**
   - `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';`
3. **Regex Safety (`packages/engine/src/rules/evaluate.ts`):**
   - Uses `re2js` (linear-time RE2) instead of native backtracking `RegExp`, preventing ReDoS on untrusted patterns.
4. **CSV Formula Injection Protection (`packages/engine/src/csvExport.ts`):**
   - Exports neutralize leading `=`, `+`, `-`, `@` unless explicitly opted out.
5. **Opt-In Local Persistence:**
   - IndexedDB and OPFS persistence require explicit user action (`Save Project` / `Opt-in OPFS`).

## Gaps to Cover in Phase 6–7

- Add automated **canary-value network privacy regression test** inspecting outgoing request URLs, headers, and bodies during full ingestion, profiling, cross-column validation, reconciliation, and export workflows.
- Ensure any new cross-column expression parser uses a strict **tokenizing AST evaluator** with zero `eval()` / `new Function()` usage.
