# DataVerity v0.2.0-alpha.2 — Industry Intelligence, Smart Column Mapping & Reusable Rule Packs

Summary specification for the Alpha.2 release on `feat/industry-intelligence-rule-packs` (branched from `9843297`):
- 6 industry rule pack libraries: Banking & NBFC, Logistics & Supply Chain, E-commerce & Retail, HR & Payroll, Finance & Accounting, and Power BI & MIS Reporting.
- Smart deterministic column mapping with ambiguity detection and dataset grain confirmation.
- Guided 10-step Industry Rule Packs workflow inside `WorkspacePage` (`Industry Packs` tab), integrated with `RulePack` append/replace, deduplication, and stale mapping invalidation.
- Repository-safe synthetic clean + corrupted datasets and independent expected-results manifests for all 6 industries.
- Public `/industry-rule-packs` SSR page, homepage section, documentation, and full regression gates.
