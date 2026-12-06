# Roadmap Spec (P1): Intelligent Rule Recommendations (Phase 5)

- **Target Branch:** Separate feature branch after `v0.1.0-alpha.5` stabilization.
- **Privacy Architecture:** Deterministic browser-local heuristics by default; zero external LLM/AI calls.
- **Scope:** Profile-driven rule discovery (identifier candidate uniqueness, email/regex, date/boolean/numeric type & range observations, low-cardinality accepted values, composite keys, cross-column financial/chronological pairs) with explainable confidence, evidence, analysis scope, limitations, and explicit user accept/reject/edit workflow before activation.
