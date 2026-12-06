# ADR-0001: Frontend Framework, Routing, and Static Deployment Strategy

**Status:** Proposed (Phase 0 Gate)  
**Date:** 2026-12-04  
**Context:** PRD §6, §23, §34, §36

## Context

DataVerity requires:
1. Prerendered, SEO-ready public pages (`/`, `/features`, `/tools/*`, `/docs/*`, `/blog/*`, `/about`, `/privacy`, `/security`, `/changelog`, `/roadmap`, `/contribute`, `/contact`, `/licenses`) with unique metadata, canonical URLs, `sitemap.xml`, `robots.txt`, and real HTTP 404 behavior (no SPA soft-404 on unknown public routes).
2. Client-side local workspace routes (`/workspace`, `/workspace/:id/overview`, `/datasets/:id/profile`, `/rules`, `/runs`, `/reconciliation`, `/schema`, `/reports`, `/settings`) where `:id` is a user-generated local UUID stored in IndexedDB—unknown at build time.
3. Heavy Web Worker + WebAssembly (`@duckdb/duckdb-wasm`) execution with self-hosted `.wasm` and `.worker.js` assets and zero third-party network calls.
4. Static hosting compatibility for MVP with no mandatory backend server.

## Options Considered

### Option A: Next.js 16 (`output: 'export'`)
- **Pros:** Built-in SSG for public pages and `generateStaticParams` for `/docs/[slug]`.
- **Cons:**
  - `output: 'export'` requires every dynamic segment (`/workspace/[id]/overview`, `/datasets/[id]/profile`) to be known at build time via `generateStaticParams()`. Arbitrary runtime UUIDs from IndexedDB either fail routing or force query-parameter workarounds (`/workspace/overview?id=...`), breaking clean URL structure.
  - Next.js Webpack/Turbopack static export requires custom rules for `.wasm` and module Web Workers, and RSC payload fetching can break on client-only dynamic paths.

### Option B: Vite 8 + React 19 + React Router + Build-Time Public Prerendering
- **Pros:**
  - Native ES module Web Workers (`new Worker(new URL(..., import.meta.url), { type: 'module' })`) and first-class `.wasm` asset bundling with content-hashed filenames.
  - Clean client-side routing for `/workspace/:id/overview` and `/datasets/:id/profile` backed by IndexedDB, marked `noindex` via `<meta name="robots" content="noindex, nofollow">` and excluded from `sitemap.xml`.
  - A deterministic build-time prerender step renders all known public routes to static HTML (`dist/index.html`, `dist/features/index.html`, `dist/docs/*/index.html`, `dist/404.html`, `sitemap.xml`, `robots.txt`), ensuring full SEO metadata, canonicals, and real 404s for unknown public paths while routing `/workspace/*` and `/datasets/*` to the app shell.
- **Cons:**
  - Requires maintaining a small, explicit public-route prerender script in the build pipeline (easy to test in CI).

## Decision

Adopt **Option B: Vite 8 + React 19 + TypeScript (strict) + React Router** with **build-time static prerendering for all public routes** and **self-hosted DuckDB-Wasm / Web Worker assets**.

## Consequences

- Zero runtime server required for MVP; deployable to any static host supporting `application/wasm` MIME types.
- CI will verify that every public route in `sitemap.xml` has prerendered HTML, unique title/description/canonical, and that unknown routes return 404.
- Dynamic workspace routes remain strictly client-side and `noindex`.
