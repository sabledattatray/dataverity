# DataVerity — JavaScript Bundle Regression Analysis

## Measured Bundle Comparison (`apps/web/dist/assets`)

| Asset | Pre-Precision-Blue Baseline | Current Build | Delta | Cause |
|---|---:|---:|---:|---|
| Public `index-*.js` | `380.03 KB` | `444.26 KB` (`127.67 KB` gzip) | `+64.23 KB` | Precision Blue shared `@dataverity/ui` components (`BrandMark`, `Badge`, `Card`, `Alert`, `Progress`, `Skeleton`, `EmptyState`), `Layout.tsx` navigation/footer icons, and 10-article SEO blog routes. Zero workspace/DuckDB/engine leakage on public routes. |
| Lazy `WorkspacePage-*.js` | `678.49 KB` | `647.80 KB` (`244.54 KB` gzip) | `-30.69 KB` | Workspace code-splitting preserved; `WorkspacePage` remains lazy-loaded via `React.lazy()`. |
| `analytics.worker-*.js` | `446.58 KB` | `468.80 KB` | `+22.22 KB` | Safe AST expression parser (`expression.ts`), functional dependency validation, and boolean/candidate-key profiling logic inside Web Worker (zero impact on initial public route load). |
| `index-*.css` | `35.99 KB` | `50.00 KB` (`9.27 KB` gzip) | `+14.01 KB` | Precision Blue `--dv-*` light/dark tokens, typography, and utility classes. |

## Conclusion
No analytical workspace bundle or DuckDB-Wasm asset leaks into the public marketing bundle (`index-*.js`). The `+64.23 KB` (`+16.9%`, `~15 KB` gzipped) increase on `index-*.js` is explained by public Precision Blue UI/SEO features, while `WorkspacePage` actually decreased by `30.69 KB`.
