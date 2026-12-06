# DataVerity — Synthetic 350K × 36 E-Commerce Benchmark

> **Notice:** This benchmark uses a deterministic synthetic 350,000-row × 36-column generator (`packages/engine/src/__tests__/benchmark350k.test.ts`, seed `20261204`) modeled on the schema in PRD §5. It is **not** a claim of reproducing the owner's private `ecommerce_analytics_350k.csv` file.

## Environment
- **Runtime:** Node.js `v24.15.0` (`win32 10.0.22631`)
- **CPU / RAM:** AMD Ryzen 7 3700X 8-Core Processor (16 logical cores), 16 GB RAM
- **Synthetic CSV Size:** `79.15 MB` (`350,000` rows × `36` columns = `12,600,000` cells)
- **Inferred Schema Distribution:** `18` string, `8` decimal, `7` integer, `2` date, `1` boolean (`36` total)

## Measured Timings (3 Repetitions)

| Stage | Min (ms) | Median (ms) | Max (ms) |
|---|---:|---:|---:|
| CSV Parse + 10k Schema Inference | `1,933.44` | `2,004.77` | `2,170.21` |
| Sampled Profiling (`100,000` / `350,000`, `28.57%`) | `2,616.82` | `2,694.42` | `3,190.99` |
| Exact Profiling (`350,000` / `350,000`, `100%`) | `5,048.62` | `5,068.60` | `5,174.45` |

## Corrupted Variant Full-Dataset Validation (`1,275` Disjoint Injected Events)
- **Scope:** `EXACT` (`350,000` rows evaluated)
- **Total Validation Compute Time (8 rules):** `2,389.65 ms`
- **Distinct Affected Rows:** `1,275` | **Total Violation Events:** `1,375` (`1,275` + `100` cascading profit formula failures on negative-sales rows)
- **Per-Rule Detection (`100%` of injected defects detected):**
  - `Customer_ID not blank`: `500` failed (`55.26 ms`)
  - `Order_ID unique`: `250` failed (`396.65 ms`)
  - `Age 0..120`: `150` failed (`60.76 ms`)
  - `Profit = Sales - Cost` (AST Decimal): `225` failed (`1,372.92 ms`)
  - `Sales >= 0`: `100` failed (`174.03 ms`)
  - `Order_Date valid ISO`: `75` failed (`230.07 ms`)
  - `Customer_Rating 1..5`: `50` failed (`56.48 ms`)
  - `Is_Returning_Customer boolean`: `25` failed (`40.56 ms`)
