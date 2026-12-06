# Dataverity

**Trust your data before trusting your dashboards.**

Dataverity is an independent, local-first, open-source Data Quality, Profiling, Reconciliation, and Observability Workbench. Inspect datasets, detect structural defects, run reproducible validation rules, reconcile sources, and export evidence reports directly in your browser without uploading data or creating an account.

> **Project Status:** Phase 0 (Architecture, Threat Model, Traceability, Design Tokens & CI Baseline). Implementation is proceeding incrementally per `docs/plan/phased-implementation-plan.md`.

## Planned & In-Progress Capabilities

- **Local-First Ingestion:** CSV/TSV, XLSX (cached values only, no macros), JSON/NDJSON, and Parquet via self-hosted DuckDB-Wasm.
- **Explainable Profiling:** Exact and deterministic-seeded sample statistics with explicit exactness labeling.
- **Reproducible Rules & Quality Scoring:** Typed rule builder, ReDoS-safe regex (`re2js`), immutable run snapshots, and transparent denominators (`N/A` on zero denominator).
- **Source-to-Target Reconciliation:** Exact decimal arithmetic (`decimal.js`), duplicate/null key pre-checks, and count/sum conservation.
- **Evidence Exports:** A4 PDF, JSON, formula-safe CSV, Markdown, and accessible HTML from a single validated result model.

## Architecture & Documentation

- [Master PRD](./Dataverity-Master-PRD.md)
- [Technical Architecture](./docs/architecture/technical-architecture.md)
- [Requirements Traceability Matrix](./docs/requirements/traceability.md)
- [Security Threat Model](./docs/security/threat-model.md)
- [Design System](./docs/design/design-system.md)
- [Phased Implementation Plan](./docs/plan/phased-implementation-plan.md)
- [Reference Verification & Dependencies](./docs/references.md)

## Development Setup

Prerequisites: Node.js `>= 22`, pnpm `>= 10`.

```bash
pnpm install
pnpm typecheck
pnpm test
```

## Independent Status

Dataverity is an independent open-source project and is not affiliated with, endorsed by, or certified by Microsoft or any third-party vendor.

## License

MIT — see [LICENSE](./LICENSE).
