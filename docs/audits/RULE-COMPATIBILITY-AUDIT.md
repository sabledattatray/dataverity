# DataVerity — Rule Compatibility & Validation Integrity Audit (Alpha.3)

**Branch:** `chore/workspace-and-evidence-reporting-upgrade`  
**Component:** `apps/web/src/components/RulesAndScorecardPanel.tsx`

## 1. Pre-Upgrade Findings
1. `RulesAndScorecardPanel` previously initialized its state unconditionally with `STARTER_RULE_PACKS[0]` (`Sales Orders Starter Pack (Synthetic)`), even when the loaded dataset schema did not contain `order_id`, `customer_name`, `order_date`, `quantity`, or `currency`.
2. Parameter inputs in the `Add Rule` form were hidden for `cross_column_expression` and `functional_dependency`.
3. When no rule pack had been executed (`scorecard === null`), the panel rendered nothing in the scorecard region rather than explicitly stating `Quality Score: Not Assessed`.

## 2. Implemented Controls
- **Compatibility Assessment (`assessRuleCompatibility`):** Inspects `rule.columns`, AST-referenced columns via `collectExpressionColumns(parseExpression(...))`, and `functional_dependency` determinant/dependent columns against the active dataset schema. Each rule is classified as `Compatible`, `Requires mapping`, `Missing column`, or `Disabled`.
- **Safe Default Pack Selection:** Initializes with `STARTER_RULE_PACKS[0]` only when `isPackFullyCompatible` returns `true` for the active schema; otherwise defaults to `EMPTY_CUSTOM_PACK` (`Custom Rule Pack`).
- **Safe Case-Insensitive Mapping (`applySafeMapping`):** Offered as an explicit user action when a rule references a column that has a unique normalized match (case/underscore/space/hyphen-insensitive) in the dataset schema. Never mutates or guesses ambiguous matches.
- **Full Builder & Portability:** Added parameter inputs for `cross_column_expression` and `functional_dependency`, per-rule `Duplicate` and `Delete` actions, and Zod-validated JSON `Export Pack` / `Import Pack` (`RulePackSchema`).
- **Explicit Unassessed State:** Renders `Quality Score: Not Assessed` whenever `scorecard === null`.
