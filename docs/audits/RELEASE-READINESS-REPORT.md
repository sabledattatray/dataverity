# Release Readiness Report — DataVerity `v0.1.0-alpha.1`

**Date:** 2026-12-06  
**Branch:** `main`  
**Target Version:** `0.1.0-alpha.1` (Alpha release deployed to `https://dataverity.dattasable.com/`; `v1.0.0` gated on manual screen-reader UAT)

## Gate Summary

| Gate | Status | Evidence |
|---|---|---|
| Frozen Lockfile Install | PASS | `pnpm install --frozen-lockfile` |
| Genuine ESLint (TS, React Hooks, JSX-a11y) | PASS | `pnpm lint` & `pnpm -r lint` (`0` errors, `0` warnings) |
| TypeScript Strict Typecheck | PASS | `pnpm typecheck` (`8` packages, `0` errors) |
| Unit, Golden, Property, Worker & CLI Tests | PASS | `pnpm test` (`40` tests across `15` files) |
| Cross-Browser E2E (Chromium, Firefox, WebKit) | PASS | `33/33` passed (`30.0 s`), including Parquet, XLSX, zero-network & `axe-core` |
| Production Build & Pre-Rendered SEO | PASS | `pnpm build` (10 pre-rendered routes, `og-image.png`, `sitemap.xml`, `robots.txt`, `404.html`, `_headers`, `.htaccess`) |
| Lighthouse Lab (Local Preview) | PASS | Mobile `100/100/100/100`; Desktop `100/100/100/100` (live `hcdn` edge returned `403` to Lighthouse `HeadlessChrome` probe) |
| Prod & Dev Dependency Audit | PASS | `pnpm audit --prod --audit-level=high` & `pnpm audit --audit-level=high` (`0` vulnerabilities) |
| CycloneDX 1.5 SBOM | PASS | `docs/release/sbom.cdx.json` (15 prod components incl. `hyparquet@1.34.1`) |
| Live Production Hosting Verification | PASS | `https://dataverity.dattasable.com/` — `200 OK` on 10 routes + `/workspace`, `404` on unknown routes, security headers, live worker & JSON/PDF export |
| Manual Screen-Reader UAT (NVDA/VoiceOver/Narrator) | PENDING | See `docs/testing/MANUAL-UAT-CHECKLIST.md` |

## Release Recommendation
- **`v0.1.0-alpha.1`:** **GO** (all automated engineering, security, cross-browser, and SEO gates pass).
- **`v1.0.0`:** **CONDITIONAL GO** — gated on completing manual screen-reader UAT and verifying live hosting headers/MIME types on the preview deployment URL.
