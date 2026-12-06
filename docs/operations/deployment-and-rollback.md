# DataVerity Static Deployment & Rollback Guide

**Target:** Static Hosting (Cloudflare Pages, Netlify, GitHub Pages, S3/CloudFront, or Nginx)  
**Artifact Directory:** `apps/web/dist/`

## 1. Pre-Deployment Verification Gates

Before promoting any build to preview or production:
1. `pnpm install --frozen-lockfile`
2. `pnpm typecheck` (0 errors across all 7 workspace packages)
3. `pnpm test` (all unit, golden, property, security, and benchmark tests pass)
4. `pnpm build` (produces `apps/web/dist/` including `sitemap.xml`, `robots.txt`, `404.html`, `build-info.json`, and `_headers`)
5. `pnpm sbom` (updates `docs/release/sbom.cdx.json`)
6. `pnpm --filter @dataverity/web test:e2e` (all Playwright + `axe-core` tests pass)
7. `pnpm audit --prod --audit-level=high` (zero unresolved critical/high production advisories)

## 2. Hosting Configuration Requirements

- **HTTPS:** Mandatory (required for Web Crypto SHA-256 and OPFS/IndexedDB origin isolation).
- **WASM MIME Type:** `.wasm` files in `dist/assets/*.wasm` MUST be served with `Content-Type: application/wasm`.
- **Caching:**
  - `dist/assets/*` (content-hashed JS/CSS/WASM): `Cache-Control: public, max-age=31536000, immutable`
  - `dist/index.html`, `dist/build-info.json`, `dist/sitemap.xml`: `Cache-Control: public, max-age=0, must-revalidate`
- **Security Headers (`dist/_headers`):**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Content-Security-Policy` allowing `'self'` + `'wasm-unsafe-eval'` for DuckDB-Wasm (no blanket `'unsafe-eval'`, `connect-src 'self'`).
- **Routing:**
  - Serve `dist/index.html` for `/workspace` and `/workspace/*` and `/datasets/*` client routes.
  - Serve `dist/404.html` with HTTP `404` status for unknown public paths (avoid SPA soft-404 on unknown public URLs).

## 3. Smoke Test Checklist (Preview & Post-Deploy)

1. `GET /build-info.json` returns `200` with expected `commit` and `version`.
2. `GET /sitemap.xml` returns `200` and does NOT list `/workspace` or `/datasets`.
3. `GET /robots.txt` returns `200` with `Disallow: /workspace`.
4. Open `/workspace?demo=retail-orders`, click **Confirm Schema & Profile**, verify `EXACT (100% Full Scan)`, and confirm **0 external network requests** in DevTools Network tab.
5. Download Executive PDF from **Reports & Export** tab and verify `%PDF-` opens cleanly.

## 4. Rollback Procedure

1. Retain the previous release's tagged `dist/` tarball (e.g., `dataverity-dist-vX.Y.Z.tar.gz`) and `build-info.json` in durable release storage.
2. To roll back, re-publish the previous versioned `dist/` artifact (or revert the static host deployment pointer to the previous immutable deployment ID).
3. Verify `GET /build-info.json` reflects the rolled-back `commit` and `version`, then re-run the Smoke Test Checklist above.
