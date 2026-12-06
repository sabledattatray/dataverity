# Deployment Verification Checklist — DataVerity

**Target Origin:** `https://dataverity.dattasable.com/`  
**Build Output:** `apps/web/dist/`

## Important Hosting Note
`apps/web/dist/_headers` is generated in Cloudflare Pages / Netlify `_headers` format. **Do not assume** your hosting provider automatically reads `_headers` (e.g., Nginx, Apache, S3/CloudFront, and GitHub Pages ignore `_headers` and require explicit server/CDN header configuration).

## Pre-Production & Post-Deploy Verification Commands

Once deployed to a preview or production URL (`$ORIGIN`), verify:
1. **HTTPS & Security Headers:**
   - `curl -I $ORIGIN/` → confirm `200 OK`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Content-Security-Policy` (`connect-src 'self'`, `object-src 'none'`).
2. **Pre-Rendered Public Routes (No JS Required):**
   - `curl -s $ORIGIN/features` → confirm `<title>Features & Capabilities — DataVerity</title>` and `<link rel="canonical" href="https://dataverity.dattasable.com/features" />`.
3. **Custom 404 Status:**
   - `curl -I $ORIGIN/nonexistent-path-check` → confirm HTTP `404` serving `404.html` (no soft-404 `200` on unknown public routes).
4. **Workspace Route Isolation & SPA Fallback:**
   - Open `$ORIGIN/workspace?demo=retail-orders` in browser → confirm `<meta name="robots" content="noindex, nofollow">`, `0` external network requests in DevTools, and full Web Worker execution.
5. **MIME Types & Caching:**
   - Confirm `dist/assets/*.js` serves `text/javascript` (or `application/javascript`) with `immutable` cache headers, and `dist/index.html` / `dist/build-info.json` use `max-age=0, must-revalidate`.
