# ADR-0003: Local Persistence, Privacy Mode, and Portable Bundles

**Status:** Proposed (Phase 0 Gate)  
**Date:** 2026-12-04  
**Context:** PRD §10, §25, §31

## Decision

1. **Metadata Storage (Default):** Store project metadata, dataset schemas, rule packs, run summaries, reconciliation summaries, and report metadata in **IndexedDB** (`dataverity_db`, versioned schema with explicit migrations).
2. **Raw Dataset Persistence (Ephemeral by Default):** Raw imported dataset bytes/tables live in memory/worker storage for the active session by default, with clear UI disclosure that page reload clears ephemeral raw data.
3. **Opt-In Raw Persistence (OPFS):** Where the Origin Private File System (`navigator.storage.getDirectory`) is supported and the user explicitly opts in per project/dataset, raw files may be persisted locally in OPFS. Graceful fallback and clear messaging are provided in private browsing or unsupported browsers.
4. **Portable Project Bundles:** Export/import versioned JSON manifests (`schemaVersion`, SHA-256 checksums, path/size validation). Raw data inclusion is strictly opt-in. Incompatible major versions are rejected with actionable errors.
5. **Deletion:** Deleting a project removes its IndexedDB records, associated OPFS files (if any), and active worker tables, verified by automated tests.

## Consequences

- Minimizes sensitive data retention on shared devices by default while supporting full offline reproducibility when explicitly requested.
