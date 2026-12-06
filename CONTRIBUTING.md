# Contributing to Dataverity

Thank you for your interest in contributing to Dataverity!

## Principles
1. **Correctness & Evidence First:** Every calculation must be backed by unit/golden tests. Never fabricate metrics or placeholder results.
2. **Privacy & Security:** No telemetry or network calls in local mode. Treat all imported files and cell values as untrusted data.
3. **Accessibility:** All UI changes must meet WCAG 2.2 AA guidelines (keyboard navigation, focus management, contrast, accessible names).

## Workflow
1. Fork and create a feature branch from `main`.
2. Ensure `pnpm typecheck`, `pnpm lint`, and `pnpm test` pass with zero warnings/errors.
3. Update `docs/requirements/traceability.md` when implementing or verifying requirements.
