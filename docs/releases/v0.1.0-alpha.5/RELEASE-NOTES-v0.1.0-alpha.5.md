# DataVerity v0.1.0-alpha.5 — Product Differentiation & Evidence Reporting Release

> **Alpha Prerelease Notice:** `v0.1.0-alpha.5` is a reviewed stabilization prerelease. Automated checks pass across Chromium, Firefox, and WebKit; owner-provided private banking QA fixtures and manual screen-reader UAT remain pending before `v1.0.0`.

## Highlights
- **Adaptive Completeness & Score Precision:** Preserves raw floating-point precision in JSON exports while applying adaptive decimal precision in the workbench UI, PDF, Markdown, and HTML reports (`99.997%` for 100 nulls / 3,000,000 cells; `100%` reserved exclusively for 0 failures; `>0%` guard for positive near-zero scores).
- **Enterprise PDF Evidence Report:** Added 4 Precision Blue executive KPI cards, `PASS` / `FAIL` / `RELEASE BLOCKED` gate highlights, vector dimension & severity violation bar charts, execution time & throughput metrics, full-row vs. business-key duplicate accounting, and deterministic remediation recommendations.
- **Product Positioning & Ecosystem Comparison:** Added `/compare` (*DataVerity vs Traditional Data Quality Tools*), upgraded `HomePage` with *Why DataVerity?*, *Why a 99.98% Quality Score Can Still Fail*, *Tested with Realistic Synthetic Data Workloads*, and *Built for Your Workflow*, and restructured `README.md`.
- **Rule State & Concurrency Stabilization:** Includes all `v0.1.0-alpha.4` session-level rule persistence, `validationRevisionRef` concurrency protection, and rule builder fixes.

## Breaking Changes
- None.

## Upgrade Considerations
- JSON report consumers now receive full unrounded floating-point values for `profile.completenessPercent`, `dimension.score`, and `scorecard.compositeScore` (preserving raw precision per Section 7). Human-readable displays continue formatting adaptively.
