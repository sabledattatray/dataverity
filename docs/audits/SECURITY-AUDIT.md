# Security & Privacy Audit — DataVerity

**Audit Date:** 2026-12-06  
**Scope:** Local-first network isolation, file parsing safety, formula/XSS/ReDoS defenses, CSP, storage deletion, and dependency/SBOM posture.

## Findings

| ID | Severity | Finding | Affected Files | Evidence & Impact | Recommended Remediation & Verification |
|---|---|---|---|---|---|
| **SEC-01** | **Low (Verified Control)** | Zero external network transmission in local workspace mode | `apps/web/tests/phase1.spec.ts`, `apps/web/tests/phase2.spec.ts`, `apps/web/src/workers/analytics.worker.ts` | Playwright network listeners assert `externalRequests === []`; DuckDB-Wasm `.wasm` and `.worker.js` are self-hosted via Vite `?url` imports. | Maintain network-interception assertions in CI E2E suite. |
| **SEC-02** | **Low (Verified Control)** | XLSX ZIP-bomb & macro-enabled workbook protections | `packages/connectors/src/detect.ts`, `packages/connectors/src/xlsx.ts`, `packages/connectors/src/__tests__/formats.test.ts` | `.xlsm`/`.xlsb`/`.xls` rejected; `fflate` header inspection blocks `>100:1` ratio and `>250 MB` expansion before decompression. | Keep `formats.test.ts` ZIP-bomb regression test in CI. |
| **SEC-03** | **Low (Verified Control)** | CSV formula injection & ReDoS protections | `packages/engine/src/csvExport.ts`, `packages/engine/src/rules/evaluate.ts`, `packages/engine/src/__tests__/rules.test.ts` | `re2js` evaluates regex in linear time (`<100ms` on `(a+)+$`); CSV exports neutralize `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, and full-width triggers by default. | Keep `profiler.prop.test.ts` and `rules.test.ts` in CI. |
| **SEC-04** | **Medium** | No automated secret scanning or Dependabot schedule configured in `.github/` | `.github/workflows/ci.yml`, `.github/dependabot.yml` | Dependency CVEs (`pnpm audit`) are checked in CI, but automated Dependabot PRs and workflow permission hardening (`permissions: contents: read`) were missing. | Add `.github/dependabot.yml`, set explicit least-privilege `permissions` in CI/release workflows, and run `pnpm audit --prod --audit-level=high` + `pnpm sbom`. |
| **SEC-05** | **Low** | CSP `_headers` file targets Cloudflare/Netlify static hosts; Nginx/other hosts require equivalent config | `apps/web/scripts/postbuild-seo.mjs`, `docs/operations/deployment-and-rollback.md` | `dist/_headers` enforces `connect-src 'self'`, `object-src 'none'`, `'wasm-unsafe-eval'`, `nosniff`, and `application/wasm`. | Document host-specific header verification in post-deploy smoke checklist. |
