# DataVerity — Performance Baseline (Phase 0)

- **Branch:** `chore/analytical-engine-reliability-upgrade`
- **Date:** 2026-12-06
- **Environment:** Windows, Node.js v24.15.0, Chromium/Firefox/WebKit Playwright 1.65.2

## 1. Current Bundle Sizes (`apps/web/dist/assets`)

| Asset | Baseline Size | Gzipped |
|---|---:|---:|
| `index-*.js` (Public + Router) | `444.26 KB` | `127.67 KB` |
| `WorkspacePage-*.js` (Lazy Workspace) | `644.46 KB` | `243.65 KB` |
| `analytics.worker-*.js` (Web Worker) | `457.29 KB` | — |
| `index-*.css` (Precision Blue CSS) | `49.90 KB` | `9.26 KB` |

## 2. Current Unit Benchmark Results (`packages/engine/src/__tests__/benchmark.test.ts`)

Measured via `pnpm test` (`vitest run`):
- **10k rows × 3 cols:** `46.6 ms`
- **100k rows × 3 cols:** `163.7 ms`
- **1M rows × 3 cols (Sampled 100k):** `545.1 ms`

## 3. Owner-Observed Workload Reference (External Observation)

- Dataset: `ecommerce_analytics_350k.csv` (`350,000` rows × `36` columns = `12,600,000` cells)
- Sampled profiling (`100,000` rows, seed `20261204`, coverage `28.5714%`): `3,538 ms` compute time (~`28,265` sampled rows/sec).
- Note: Original private CSV is not in the repo; Phase 6 will add a deterministic synthetic 350k × 36 benchmark script (`scripts/generate-quality-fixtures.*`) with clear synthetic labeling.
