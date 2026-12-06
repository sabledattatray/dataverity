# DataVerity — Rule Builder & State Persistence Regression Report

**Branch:** `fix/rule-state-persistence-and-validation`  
**Verification Date:** 2026-12-06

## 1. Rule Builder & Lifecycle Improvements Verified
- **Separate Min / Max Numeric Bounds:** `numeric_range` uses separate `#rule-min` and `#rule-max` inputs with `min <= max` validation (`validateRuleDraft`).
- **Visible Saved Parameters:** Rule list displays formatted parameters (`min: 0, max: 10000000`, expressions, functional dependencies, regex, accepted values) via `formatRuleParameters`.
- **Edit / Duplicate / Delete + Undo:** In-place rule editing by `rule.id`, unique ID duplication via `createUniqueRuleId()`, and reversible deletion with `Undo Delete`.
- **Expression & FD Validation:** Live AST syntax validation via `parseExpression` + `collectExpressionColumns` and dropdown-based dependent column selection (`#rule-dependent-col`) preventing self-referential dependencies.
- **Validation Result Lifecycle:** Explicit `not_assessed`, `running`, `completed`, `stale`, and `failed` states; modifying rules or schema marks prior scores as stale (`Validation Results Stale — Re-run Required`) and prevents stale scores from rendering in UI or `ReportsPanel`.

## 2. Automated Verification Results
- `pnpm lint`: Passed (`eslint . --max-warnings=0`).
- `pnpm typecheck`: Passed across all 8 workspace projects.
- `pnpm test`: Passed across all 6 tested workspace suites, including `apps/web/src/utils/__tests__/rulePackHelpers.test.ts` (4 tests).
- `pnpm --filter @dataverity/web build`: Passed (`vite build` + 21 pre-rendered SEO routes).
- `pnpm --filter @dataverity/web test:e2e --workers=4`: **45 passed** across Chromium, Firefox, and WebKit, including `apps/web/tests/rule-state-persistence.spec.ts`:
  - 11 banking rules configured (including `numeric_range` and `cross_column_expression` coexisting on `Outstanding`).
  - Tab navigation across `Profile Summary`, `Reconciliation`, `Schema Contract`, `Reports & Export`, `Data Explorer`, and back to `Rules & Quality Score` preserves all 11 rules.
  - Switching profiling modes (`10000`, `50000`, `250000`, `exact`) preserves all 11 rules and parameters.
  - Rule pack export, malformed JSON rejection without wiping state, and reimport verified.
  - Clean banking fixture execution passes with `0 / 0` critical/error failures.
  - Rule toggle triggers `Validation Results Stale — Re-run Required`.
  - Loading a corrupted partial dataset retains the 11 rules and flags `Schema Compatibility Warning`.
  - Ephemeral `page.reload()` clears dataset and rule state.

## 3. Remaining Limitations
- Manual production QA screenshots of `https://dataverity.dattasable.com/workspace` are not captured here because production deployment is withheld pending owner authorization.
