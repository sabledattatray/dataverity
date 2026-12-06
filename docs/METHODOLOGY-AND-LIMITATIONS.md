# DataVerity — Analytical Methodology & Known Limitations

- **Engine Version:** `0.1.0`
- **Applies to:** `@dataverity/connectors`, `@dataverity/engine`, `@dataverity/reports`, Web Workbench, CLI

## 1. Ingestion & Row Conservation
- CSV/TSV parsing counts logical records (`totalLogicalRecords = acceptedCount + rejectedCount + skippedCount`).
- UTF-8 BOM is stripped cleanly; leading-zero identifiers (`/^0\d+$/`) and integers outside `Number.isSafeInteger()` are preserved as `string`.
- XLSX workbooks never execute macros or formulas (cached values only, bounded ZIP limits).

## 2. Schema Inference Scope & Type Match Rate
- CSV/TSV schema inference inspects up to `10,000` accepted rows (`inferenceScope: 'full'` when `<= 10,000` rows, `'sample'` otherwise).
- Displayed percentages represent **type match rate** over inspected non-null values (`inspectedCount`), not a guarantee of business-rule validity.

## 3. Sampling vs Full-Dataset Validation
- **Profiling:** Supports user-selectable **Exact (100% Full Scan)** and **Sampled** (`10k`, `25k`, `50k`, `100k`, `250k`) modes using deterministic `mulberry32` reservoir sampling with explicit `seed` and `coverageRatio`.
- **Business-Rule Validation (P0):** Defaults to **100% of accepted dataset rows** (`sampling.exactness === 'EXACT'`), preventing rare failures outside a profiling sample from going undetected.

## 4. Statistical & Financial Precision
- Mean and sample/population standard deviation use Welford's online algorithm.
- Financial comparisons, `aggregate_reconciliation`, and `cross_column_expression` arithmetic use `decimal.js` (arbitrary precision) rather than binary floating-point.
- Cross-column expressions are parsed by a strict recursive-descent AST evaluator (`ABS`, `ROUND`, `+`, `-`, `*`, `/`, comparisons, `AND`, `OR`, `NOT`) with zero `eval()` or `new Function()`.

## 5. Known Limitations
- Browser-local processing is bounded by available browser/tab memory.
- Parquet files with deeply nested structs/lists are stringified or unsupported depending on logical type.
- SHA-256 dataset fingerprints verify content integrity, not asymmetric cryptographic authorship.
