# Accessibility Audit — DataVerity

**Audit Date:** 2026-12-06  
**Target:** WCAG 2.2 AA (non-certification engineering target)  
**Scope:** Color contrast, semantic landmarks, keyboard navigation, reduced motion, charts, and screen-reader readiness.

## Findings

| ID | Severity | Finding | Affected Files | Evidence & Impact | Recommended Remediation & Verification |
|---|---|---|---|---|---|
| **A11Y-01** | **Low (Verified)** | Automated `@axe-core/playwright` scans pass with 0 violations on `/` and analyzed `/workspace` | `apps/web/tests/phase1.spec.ts`, `packages/ui/src/styles/tokens.css` | Initial Phase 1 scan caught `#64748B` muted text contrast (`4.34:1`); remediated to `#475569` (`> 6.5:1`). | Keep `@axe-core/playwright` assertions in CI E2E suite. |
| **A11Y-02** | **Low (Verified)** | Status badges, charts, skip link, focus-visible, and reduced-motion implemented | `packages/ui/src/components/Status.tsx`, `packages/ui/src/components/BarChart.tsx`, `apps/web/src/components/Layout.tsx` | `Status` pairs icon + label; `BarChart` includes `View as table` toggle; `:focus-visible` and `prefers-reduced-motion` global rules active. | Maintain in all future UI components. |
| **A11Y-03** | **Medium** | Manual NVDA/VoiceOver screen-reader & 200% zoom UAT not yet completed | `docs/requirements/traceability.md` | Automated `axe-core` covers ~30–40% of WCAG criteria; human screen-reader verification is required before final v1.0 sign-off. | Complete manual NVDA/VoiceOver walkthrough during preview UAT (`DT-A11Y-01`). |
| **A11Y-04** | **Low** | `DataGrid` column visibility dropdown closes only via button click (no `Escape` key handler) | `packages/ui/src/components/DataGrid.tsx` | Keyboard users can tab/toggle checkboxes, but pressing `Escape` should also close the column menu. | Add `Escape` key handler to close `showColMenu`. |
