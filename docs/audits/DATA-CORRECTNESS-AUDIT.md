# DataVerity — Data Correctness Audit (Phase 0)

- **Branch:** `chore/analytical-engine-reliability-upgrade`
- **Scope:** Ingestion accounting, identifier preservation, date/boolean normalization, sampling determinism, and duplicate semantics.

## Audit Findings

| ID | Area | Finding | Classification | Severity |
|---|---|---|---|---|
| DC-01 | Ingestion Accounting | `parseCsvText()` tracks `acceptedCount`, `rejectedCount`, and `rejectedSamples` (with 1-based `sourceRowNumber`), but `ParsedTable` does not expose explicit `totalLogicalRecords` or `skippedCount` conservation fields (`total = accepted + rejected + skipped`). | Partially implemented | **P1** |
| DC-02 | Identifier Preservation | `inferSchema()` detects leading-zero IDs (`/^0\d+$/`) and integers outside `Number.isSafeInteger()` (`> 9007199254740991`), preserving them as `string` with warnings. | Already implemented and verified | **—** |
| DC-03 | Date Validation | `isValidIsoCalendarDate()` validates leap years (`2024-02-29` valid, `2025-02-29` rejected) using `Date.UTC` round-trip. Non-ISO regional formats (`DD/MM/YYYY`, `MM/DD/YYYY`) are treated as `string` rather than guessed. | Already implemented and verified | **—** |
| DC-04 | Boolean Normalization | `infer.ts` and `evaluate.ts` accept `true/false/yes/no/0/1` (case-insensitive), but `profiler.ts` tracks raw string frequencies without normalized `trueCount`/`falseCount`/`invalidBooleanCount` breakdown. | Partially implemented | **P1** |
| DC-05 | Sampling Reproducibility | `mulberry32` + seeded reservoir sampling in `sampling.ts` is deterministic for fixed `rows`, `sampleLimit`, and `seed`, and emits `SamplingInfo` (`EXACT` vs `SAMPLED`, `seed`, `method`, `limitations`). | Already implemented and verified | **—** |
| DC-06 | Duplicate & Candidate Key Semantics | `profiler.ts` computes `duplicateRowGroups` and `excessDuplicateRows` on `evaluatedRows` and per-column `distinctCount`/`uniquenessRatio`, but does not explicitly label high-uniqueness columns on sampled profiles as *"Potential candidate key — requires full-dataset verification"*. | Partially implemented | **P1** |
| DC-07 | 350k Benchmark Reproduction Policy | Owner observed `ecommerce_analytics_350k.csv` (350,000 rows, 36 cols, 100k sample, seed `20261204`, `3,538 ms`). Original CSV is not in the repository; synthetic deterministic 350k generator must be clearly labeled synthetic and never claimed to reproduce the private file. | Requires owner clarification | **P2** |
