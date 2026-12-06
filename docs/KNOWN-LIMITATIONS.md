# Known Limitations — DataVerity (`v0.2.0-alpha.3`)

**Status:** Authoritative Current Product Limitations  
**Applies to:** `v0.2.0-alpha.3` (`daf9881`, deployed to https://dataverity.dattasable.com/)  
**Last Reviewed:** 2026-12-06

## Current Product Limitations

1. **Browser Memory & File Size Envelope:** Browser tabs have finite heap memory. Configurable resource budgets (`150 MB` CSV/NDJSON/Parquet, `50 MB` compressed / `250 MB` uncompressed XLSX, JSON nesting depth `32`) prevent tab crashes and return `RESOURCE_LIMIT` when exceeded. Exact profiling runs up to `100,000` rows; larger datasets use deterministic sampling with explicit disclosure. DataVerity does not claim unlimited file sizes.
2. **Parquet Compression Codecs:** Pure-JS `hyparquet` supports `UNCOMPRESSED` and `SNAPPY` Parquet files natively with zero external network requests. `GZIP`, `ZSTD`, `BROTLI`, and `LZ4` codecs are not bundled and reject with an explicit parse error rather than silently coercing or dropping values.
3. **Pending Manual UAT & Private Dataset Regression:** Automated `v0.2.0-alpha.3` engineering fixes (`DV-UAT-001`–`DV-UAT-007`) are verified against equivalent synthetic fixtures, but manual regression against the owner's private `250,000`-row banking datasets (`01_clean_loans_2000.csv`, `02_corrupted_loans_250k.csv`) and remaining manual UAT steps (resuming at **Step 34 — Schema Contract Testing**) remain **Pending** in [docs/testing/UAT-TRACKER.md](./testing/UAT-TRACKER.md).
4. **Skipped 350,000-Row Performance Benchmark:** [`packages/engine/src/__tests__/benchmark350k.test.ts`](../packages/engine/src/__tests__/benchmark350k.test.ts) remains skipped in standard `vitest run` (`1 skipped`) and requires explicit execution for scale sign-off.
5. **Manual Screen-Reader & Accessibility UAT:** Automated `@axe-core/playwright` scans pass with `0` violations across Chromium, Firefox, and WebKit; manual NVDA, VoiceOver, Narrator, and `200%` zoom walkthroughs ([docs/testing/MANUAL-UAT-CHECKLIST.md](./testing/MANUAL-UAT-CHECKLIST.md)) remain pending human UAT before `v1.0.0`.
6. **Multilingual PDF Rendering:** Executive PDF exports (`packages/reports/src/pdf.ts`) use standard PDF built-in fonts (Helvetica / WinAnsi encoding) for compact browser-local generation; non-Latin or complex multilingual Unicode scripts are not embedded with custom font subsets.
7. **Non-Certification Notice:** Quality scores, starter rule packs, and security controls are engineering aids and do not constitute regulatory, legal, or compliance certification.

## Historical Evidence (Preserved)

- **Live Hosting & Lighthouse (`v0.1.0-alpha.1` baseline vs `v0.2.0-alpha.3`):** On `v0.2.0-alpha.3`, all `24` SSR routes in `sitemap.xml` return `200 OK` on `https://dataverity.dattasable.com/`. In historical `v0.1.0-alpha.1` testing (`10` routes), Hostinger's `hcdn` edge returned `403` to Lighthouse's `HeadlessChrome` probe while local production-bundle preview (`apps/web/dist`) scored `100/100/100/100` on mobile and desktop.
