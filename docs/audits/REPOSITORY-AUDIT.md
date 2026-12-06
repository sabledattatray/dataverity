# Repository Audit — DataVerity

**Audit Date:** 2026-12-06  
**Scope:** Monorepo structure, package scripts, branding consistency, governance files, and CI workflows.

## Findings

| ID | Severity | Finding | Affected Files | Evidence & Impact | Recommended Remediation & Verification |
|---|---|---|---|---|---|
| **REPO-01** | **High** | Branding casing & PRD filename mismatch (`DataVerity` / `DataVerity-Master-PRD.md` vs. official `DataVerity` / `DataVerity-Master-PRD.md`) | `DataVerity-Master-PRD.md`, `README.md`, `apps/web/**`, `packages/**`, `docs/**` | Official product name is `DataVerity` with tagline `"Trust your data. Trust your decisions."` | Rename `DataVerity-Master-PRD.md` to `DataVerity-Master-PRD.md` and standardize `DataVerity` across all docs, UI, and packages. Verify via repository grep and full build/E2E. |
| **REPO-02** | **Medium** | `lint` script aliases `tsc --noEmit` without dedicated ESLint rules; `pnpm -r --if-present` can hide missing scripts | `package.json`, `apps/*/package.json`, `packages/*/package.json` | Every package defines `lint`, but static style/a11y/security lint rules are not enforced separately from `tsc`. | Keep explicit `lint` and `typecheck` scripts on every package; document ESLint adoption in roadmap or add strict checks. Verify `pnpm lint` exits `0` across all 8 workspace packages. |
| **REPO-03** | **Medium** | Missing GitHub community & governance templates (`CITATION.cff`, `CODEOWNERS`, Dependabot, Issue/PR templates, release workflow) | `.github/` | Open-source contributors lack structured bug/feature templates, automated dependency update PRs, and citation metadata. | Add `CITATION.cff`, `.github/CODEOWNERS`, `.github/dependabot.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/*`, and `.github/workflows/release.yml`. |
| **REPO-04** | **Low** | Root `apps/web` chunk size warning (`~992 kB` JS bundle) and missing `packages/ui` unit tests | `apps/web/src/pages/WorkspacePage.tsx`, `packages/ui/package.json` | Eagerly importing all workspace panels inflates initial landing-page JS payload. | Lazy-load heavy workspace panels (`WorkspacePage`, `ReconciliationPanel`, `ReportsPanel`) via `React.lazy` and verify `dist/` chunk splitting. |
