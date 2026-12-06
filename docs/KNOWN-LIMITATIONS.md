# Known Limitations — DataVerity (`v0.1.0-alpha.0`)

1. **Browser Memory & File Size Envelope:** Browser tabs have finite heap memory. Configurable resource budgets (`150 MB` CSV/NDJSON/Parquet, `50 MB` compressed / `250 MB` uncompressed XLSX, JSON nesting depth `32`) prevent tab crashes and return `RESOURCE_LIMIT` when exceeded. DataVerity does not claim unlimited file sizes.
2. **Parquet Browser E2E Coverage:** `PAR1` header/footer validation and self-hosted DuckDB-Wasm bundling are verified, and Parquet execution is wired in `analytics.worker.ts`; an automated Playwright E2E upload test using a real `.parquet` binary fixture is pending.
3. **CLI Format Scope:** `apps/cli` supports CSV, TSV, JSON, NDJSON, and XLSX. Parquet ingestion currently requires the browser DuckDB-Wasm runtime.
4. **Linting Scope:** Package `lint` scripts currently run strict TypeScript checking (`tsc --noEmit`). Dedicated ESLint plugin rules (e.g., `eslint-plugin-jsx-a11y`) are planned.
5. **Accessibility & Lighthouse UAT:** Automated `@axe-core/playwright` scans pass with 0 violations on `/` and analyzed `/workspace`; manual NVDA/VoiceOver screen-reader walkthroughs and Lighthouse lab scores on a preview URL remain pending before `v1.0.0`.
6. **Non-Certification Notice:** Quality scores, starter rule packs, and security controls are engineering aids and do not constitute regulatory, legal, or compliance certification.
