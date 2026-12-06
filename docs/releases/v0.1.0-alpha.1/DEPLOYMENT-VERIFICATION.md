# Deployment Verification Checklist — DataVerity

**Target Origin:** `https://dataverity.dattasable.com/`  
**Build Output:** `apps/web/dist/`

## Hosting Configuration (Hostinger LiteSpeed/Apache + `_headers`)
`apps/web/scripts/postbuild-seo.mjs` generates both `_headers` (for Cloudflare/Netlify) and `.htaccess` (for Apache/LiteSpeed, including Hostinger) so `ErrorDocument 404 /404.html`, `/workspace` & `/datasets` SPA rewrites with `X-Robots-Tag: noindex, nofollow`, WASM MIME types, immutable asset caching, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, `Content-Security-Policy`) are enforced automatically.

## Live Production Verification Results (`2026-12-06`)
1. **HTTPS & Security Headers (`curl.exe -sI https://dataverity.dattasable.com/`):**
   - Confirmed `HTTP/1.1 200 OK`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, and strict `Content-Security-Policy`.
2. **Pre-Rendered Public Routes (No JS Required):**
   - Confirmed `200 OK` with unique `<title>` and `<link rel="canonical">` across all 10 routes (`/`, `/features/`, `/tools/`, `/docs/`, `/privacy/`, `/security/`, `/about/`, `/changelog/`, `/roadmap/`, `/licenses/`), plus `SoftwareApplication` JSON-LD on `/`.
3. **Custom 404 Status:**
   - Confirmed `404` status serving `404 — Page Not Found | DataVerity` on `/nonexistent-404-check`.
4. **Workspace Route Isolation & Live Worker Execution:**
   - Confirmed `/workspace` returns `200 OK` with `X-Robots-Tag: noindex, nofollow` and `/workspace?demo=retail-orders` runs Web Worker profiling and downloads `retail_orders_synthetic_report.json` and `retail_orders_synthetic_report.pdf` with `0` external network requests and `0` console errors.
5. **Lighthouse:**
   - Hostinger edge (`hcdn`) returned `403` to Lighthouse's `HeadlessChrome` probe; local production-bundle preview (`apps/web/dist`) scored **100 / 100 / 100 / 100** (Performance / Accessibility / Best Practices / SEO) on both mobile and desktop.
