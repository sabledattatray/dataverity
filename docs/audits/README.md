# DataVerity Authoritative Engineering Audits

**Status:** Authoritative  
**Last Reviewed:** 2026-12-06

This directory contains **current authoritative engineering audits** across DataVerity. Version-specific release readiness snapshots and regression reports have been organized under [`../releases/`](../releases/README.md), and superseded Phase 0 snapshots are preserved under [`../archive/`](../archive/README.md).

## Current Authoritative Audits

| Document | Scope | Applicable Version | Status |
| :--- | :--- | :--- | :--- |
| [MISSION-QUALITY-100-AUDIT.md](./MISSION-QUALITY-100-AUDIT.md) | Independent analytical, operator, financial & scale audit (17 operators, 114/115 templates) | `v0.2.0-alpha.2` baseline (`dd0ee03`) | Authoritative |
| [ANALYTICAL-ENGINE-AUDIT.md](./ANALYTICAL-ENGINE-AUDIT.md) | Analytical engine determinism, sampling, and `decimal.js` precision | Engine `0.1.0` | Authoritative |
| [DATA-CORRECTNESS-AUDIT.md](./DATA-CORRECTNESS-AUDIT.md) | Row conservation, null handling, and reconciliation correctness | Engine `0.1.0` | Authoritative |
| [SECURITY-AUDIT.md](./SECURITY-AUDIT.md) | Local-first isolation, XSS/ReDoS/formula-injection defenses, CSP, SBOM | `v0.1.0`–`v0.2.0-alpha.3` | Authoritative |
| [ACCESSIBILITY-AUDIT.md](./ACCESSIBILITY-AUDIT.md) | WCAG 2.2 AA target & automated `@axe-core/playwright` verification | Web Workbench | Authoritative (manual SR UAT pending) |
| [PERFORMANCE-AUDIT.md](./PERFORMANCE-AUDIT.md) | Web Worker offloading, virtualization, resource budgets | Web Workbench | Authoritative |
| [ARCHITECTURE-AUDIT.md](./ARCHITECTURE-AUDIT.md) | Monorepo package boundaries and dependency direction | All | Authoritative |
| [REPOSITORY-AUDIT.md](./REPOSITORY-AUDIT.md) | Repo hygiene, scripts, branding, CI workflows | All | Authoritative |
| [RELEASE-READINESS-REPORT.md](./RELEASE-READINESS-REPORT.md) | Initial `v0.1.0-alpha.1` readiness report (kept at this path for existing website link compatibility) | `v0.1.0-alpha.1` | Historical (Link-Preserved) |
