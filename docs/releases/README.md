# DataVerity Versioned Release Evidence

**Status:** Versioned Historical & Current Release Evidence  
**Latest Prerelease:** [`v0.2.0-alpha.3`](./v0.2.0-alpha.3/) (`daf9881`, deployed to production 2026-12-06)

> **Note on `docs/release/sbom.cdx.json`:** The generated CycloneDX 1.5 SBOM remains at [`../release/sbom.cdx.json`](../release/sbom.cdx.json) because `scripts/generate-sbom.mjs`, `.github/workflows/release.yml`, and public website pages reference that canonical path.

## Release Directories

| Version | Commit / Tag | Focus | Evidence Documents |
| :--- | :--- | :--- | :--- |
| **`v0.2.0-alpha.3`** | `daf9881` (`v0.2.0-alpha.3`) | UAT Stabilization (`DV-UAT-001`–`007`), canonical rule equivalence, distribution-aware recommendations | [Remediation Summary](./v0.2.0-alpha.3/alpha-3-uat-remediation-summary.md) · [Canonicalization Design](./v0.2.0-alpha.3/alpha-3-rule-canonicalization-design.md) · [Execution Trace](./v0.2.0-alpha.3/alpha-3-validation-execution-trace.md) · [Regression Report](./v0.2.0-alpha.3/alpha-3-regression-test-report.md) |
| **`v0.2.0-alpha.2`** | `dd0ee03` (`v0.2.0-alpha.2`) | Industry Intelligence, Smart Column Mapping & 6 Rule Pack Libraries | [Readiness](./v0.2.0-alpha.2/ALPHA2-RELEASE-READINESS.md) · [Baseline](./v0.2.0-alpha.2/industry-intelligence-baseline.md) · [PRD](./v0.2.0-alpha.2/INDUSTRY-INTELLIGENCE-PRD.md) · [Tracker](./v0.2.0-alpha.2/INDUSTRY-INTELLIGENCE-TASK-TRACKER.md) · [Traceability](./v0.2.0-alpha.2/INDUSTRY-INTELLIGENCE-TRACEABILITY-MATRIX.md) |
| **`v0.1.0-alpha.5`** | `9b72cf1` | Precision scoring, executive PDF reports, `/compare` positioning | [Release Notes](./v0.1.0-alpha.5/RELEASE-NOTES-v0.1.0-alpha.5.md) · [Independent Verification](./v0.1.0-alpha.5/ALPHA-5-INDEPENDENT-VERIFICATION.md) · [Report Verification](./v0.1.0-alpha.5/REPORT-VERIFICATION.md) |
| **`v0.1.0-alpha.4`** | — | Session-level rule persistence, concurrency guards, rule builder | [Release Notes](./v0.1.0-alpha.4/RELEASE-NOTES-v0.1.0-alpha.4.md) · [Regression Report](./v0.1.0-alpha.4/RULE-BUILDER-REGRESSION-REPORT.md) · [Persistence Audit](./v0.1.0-alpha.4/RULE-STATE-PERSISTENCE-AUDIT.md) |
| **`v0.1.0-alpha.3`** | — | Workspace validation integrity & report accuracy | [Readiness](./v0.1.0-alpha.3/ALPHA3-RELEASE-READINESS.md) · [Report Integrity](./v0.1.0-alpha.3/REPORT-INTEGRITY-AUDIT.md) · [Rule Compatibility](./v0.1.0-alpha.3/RULE-COMPATIBILITY-AUDIT.md) |
| **`v0.1.0-alpha.1`** | — | Initial alpha release & deployment verification | [Release Evidence](./v0.1.0-alpha.1/v1.0-release-evidence.md) · [Deployment Verification](./v0.1.0-alpha.1/DEPLOYMENT-VERIFICATION.md) · [Independent Report](./v0.1.0-alpha.1/INDEPENDENT-VERIFICATION-REPORT.md) · [Production Readiness](./v0.1.0-alpha.1/PRODUCTION-READINESS.md) |
