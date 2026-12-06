# DataVerity Documentation Index

**Status:** Authoritative  
**Current Release:** `v0.2.0-alpha.3` (`daf9881`)  
**Last Reviewed:** 2026-12-06

## Directory Structure

| Directory | Purpose | Status |
| :--- | :--- | :--- |
| [`adr/`](./adr/) | Architecture Decision Records (`0001`–`0003`) | Authoritative |
| [`architecture/`](./architecture/) | System and industry rule-pack architecture | Authoritative |
| [`audits/`](./audits/README.md) | Current authoritative engineering audits | Authoritative |
| [`releases/`](./releases/README.md) | Version-specific release notes, readiness, and verification evidence | Versioned Evidence |
| [`testing/`](./testing/README.md) | Centralized UAT tracker and manual verification checklists | Active Tracker |
| [`benchmarks/`](./benchmarks/) | Performance benchmarks and scale baselines | Current / Pending 350k |
| [`design/`](./design/design-system.md) | Precision Blue design system specification | Authoritative |
| [`operations/`](./operations/deployment-and-rollback.md) | Deployment and rollback runbook | Authoritative |
| [`security/`](./security/threat-model.md) | Threat model and privacy controls | Authoritative |
| [`requirements/`](./requirements/traceability.md) | Core requirement traceability | Authoritative |
| [`roadmap/`](./roadmap/) | Planned post-alpha feature designs | Planned |
| [`archive/`](./archive/README.md) | Superseded historical snapshots and completed phase trackers | Archived (Read-Only) |

## Core Root Documents

| Document | Purpose | Version Scope | Status |
| :--- | :--- | :--- | :--- |
| [README.md](../README.md) | Repository overview, quickstart, and feature summary | `v0.2.0-alpha.3` | Current |
| [CHANGELOG.md](../CHANGELOG.md) | Keep-a-Changelog release history | `v0.1.0` – `v0.2.0-alpha.3` | Current |
| [KNOWN-LIMITATIONS.md](./KNOWN-LIMITATIONS.md) | Browser memory, codec, and manual UAT envelope | `v0.1.0-alpha.1`+ | Authoritative (referenced by web UI) |
| [METHODOLOGY-AND-LIMITATIONS.md](./METHODOLOGY-AND-LIMITATIONS.md) | Analytical engine methodology, sampling, and scoring math | Engine `0.1.0` | Authoritative |
| [FEATURE-MATURITY-MATRIX.md](./FEATURE-MATURITY-MATRIX.md) | Feature implementation vs verification status | `v0.2.0-alpha.3` | Current |
| [roadmap.md](./roadmap.md) | Planned P1/P2 product roadmap | Post-alpha | Planned |
| [references.md](./references.md) | External standards and technical references | All | Reference |
| [release/sbom.cdx.json](./release/sbom.cdx.json) | CycloneDX 1.5 production SBOM (15 components; kept at canonical CI/web path) | `v0.2.0-alpha.3` | Generated Artifact |
