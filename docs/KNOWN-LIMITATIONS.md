# Known Limitations — DataVerity (`v0.1.0-alpha.1`)

1. **Browser Memory & File Size Envelope:** Browser tabs have finite heap memory. Configurable resource budgets (`150 MB` CSV/NDJSON/Parquet, `50 MB` compressed / `250 MB` uncompressed XLSX, JSON nesting depth `32`) prevent tab crashes and return `RESOURCE_LIMIT` when exceeded. DataVerity does not claim unlimited file sizes.
2. **Manual Screen-Reader UAT:** Automated `@axe-core/playwright` scans pass with 0 violations across Chromium, Firefox, and WebKit; manual NVDA, VoiceOver, and Narrator walkthroughs (`docs/testing/MANUAL-UAT-CHECKLIST.md`) remain pending human UAT before `v1.0.0`.
3. **Preview Hosting Verification:** Lighthouse (`100/100/100/100` mobile & desktop) was measured against a local `vite preview` server (`127.0.0.1:4175`). Live public CDN/TLS headers, custom `404` status, and field Core Web Vitals require verification after preview deployment (`docs/audits/DEPLOYMENT-VERIFICATION.md`).
4. **Non-Certification Notice:** Quality scores, starter rule packs, and security controls are engineering aids and do not constitute regulatory, legal, or compliance certification.
