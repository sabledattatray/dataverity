# Changelog

All notable changes to DataTrust will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added (Phase 1)
- Expanded `@datatrust/contracts` with `Dataset`, `Column`, `ImportConfig`, `Profile`, `ColumnProfile`, and `SamplingInfo` Zod schemas.
- Added `@datatrust/fixtures` with `retail_orders_synthetic.csv` and independently calculated golden expectations (`RETAIL_ORDERS_GOLDEN`).
- Added `@datatrust/connectors` with magic-byte format detection, CSV/TSV parsing (BOM, multiline, malformed row refs, `AbortSignal`, resource budgets), and schema inference (leading-zero and large-integer preservation).
- Added `@datatrust/engine` with Welford-stable profiling, deterministic reservoir sampling (`mulberry32`), and OWASP formula-injection-safe CSV export.
- Added `@datatrust/ui` accessible primitives (`Button`, `Status`, `MetricCard`, `ErrorBoundary`, `DataGrid` virtualizer, `BarChart` with table toggle).
- Added `@datatrust/web` public shell, Web Worker (`analytics.worker.ts`), and local workbench with Playwright + `axe-core` E2E verification.

### Added (Phase 0)
- Master PRD baseline and atomic requirements traceability matrix (`docs/requirements/traceability.md`).
- Technical architecture, ADRs (ADR-0001, ADR-0002, ADR-0003), threat model, design system specification, and phased implementation plan.
- Monorepo workspace (`pnpm`), strict TypeScript config, `packages/contracts` baseline error/worker schemas, `packages/ui` CSS design tokens, open-source governance files, and GitHub Actions CI workflow.
