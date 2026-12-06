# DataVerity v0.2.0-alpha.3 — Rule Canonicalization Design

## Problem
Prior to `v0.2.0-alpha.3`, rule deduplication relied on naive string-sorted `columns` comparisons:
- Rule Discovery emitted `cross_column_comparison` with `targetColumns: ['Due_Date', 'Disbursement_Date']`.
- Industry Compatibility emitted `cross_column_comparison` with `columns: ['Due_Date']` and `params.otherColumn: 'Disbursement_Date'`.
- Directional inversions (`Due_Date >= Disbursement_Date` vs `Disbursement_Date <= Due_Date`) were not recognized as equivalent.
- `findMatchingExistingRule` / `isEquivalentExistingRule` did not distinguish exact duplicates from parameter variations (`[1, 5]` vs `[1, 10]`) or disjoint conflicts (`[1, 5]` vs `[6, 10]`).

## Design (`packages/engine/src/rules/canonical.ts`)
1. **`getCanonicalColumns(rule)`**:
   - For `cross_column_comparison`, extracts `(left, right)` from `columns[0]` and `params.otherColumn ?? columns[1]`, orders lexicographically, and flips `comparisonOp` (`lt <-> gt`, `lte <-> gte`) when swapped.
   - For `functional_dependency`, normalizes sorted `determinantColumns` + `dependentColumn`.
   - For all other operators, deduplicates, trims, and sorts `columns`.
2. **`getCanonicalRuleKey(rule)`**:
   - Combines `operator` and `getCanonicalColumns(rule)` (plus `whenColumn` for `conditional_required`).
3. **`getCanonicalRuleSignature(rule)`**:
   - Appends normalized `getCanonicalParams(rule)` JSON (case-normalized/sorted `accepted_values`, whitespace-normalized `cross_column_expression`, etc.).
4. **`compareRuleEquivalence(candidate, existingRules)`**:
   - Returns `'exact_equivalent'` if `getCanonicalRuleSignature` matches.
   - Returns `'conflicting_constraint'` for disjoint numeric/date/length ranges, disjoint `accepted_values`, mismatched `type_check` types, or incompatible `cross_column_comparison` operators (`lt` vs `gt`, `eq` vs `neq`, etc.).
   - Returns `'different_parameters'` when the canonical target matches but parameters differ without disjoint conflict.
   - Returns `'new'` when no existing rule targets the same canonical key.
