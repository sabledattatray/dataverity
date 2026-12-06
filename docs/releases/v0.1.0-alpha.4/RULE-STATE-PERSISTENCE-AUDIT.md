# DataVerity — P0 Rule State Persistence Audit

**Branch:** `fix/rule-state-persistence-and-validation`  
**Severity:** P0 (Release-blocking usability & validation state integrity defect)  
**Affected Components:** `apps/web/src/pages/WorkspacePage.tsx`, `apps/web/src/components/RulesAndScorecardPanel.tsx`, `apps/web/src/components/SchemaContractPanel.tsx`, `apps/web/src/utils/rulePackHelpers.ts`

## 1. Reproduction & Confirmed Root Cause

### Observed Production Failure
1. User imported a dataset (`01_clean_loans_2000.csv`) and configured custom validation rules in `Rules & Quality Score`.
2. User switched to `Profile Summary`, changed profiling mode from `Sample 100,000` to `Exact Full Scan`, and returned to `Rules & Quality Score`.
3. All custom rules had disappeared (`Run Rules (0 active)`).

### Confirmed Root Causes (Code Inspection)
1. **Unmounting on Tab Switch (`WorkspacePage.tsx`):** `WorkspacePage` conditionally rendered `activeTab === 'rules' ? <RulesAndScorecardPanel ... /> : ...`. Navigating to `Profile Summary` (or any other tab) unmounted `RulesAndScorecardPanel`, `ReconciliationPanel`, and `SchemaContractPanel`.
2. **Transient Local Rule State (`RulesAndScorecardPanel.tsx`):** `RulesAndScorecardPanel` owned `const [pack, setPack] = useState<RulePack>(...)` internally. Unmounting on tab change permanently discarded the rule pack, custom rules, edits, and toggle states. Upon returning, remounting re-initialized `pack` to `EMPTY_CUSTOM_PACK`.
3. **Rule ID Collisions (`RulesAndScorecardPanel.tsx`):** Synchronous or rapid rule creation used `custom-${Date.now()}`, which risks ID collisions within the same millisecond.
4. **No Validation Lifecycle / Stale Result Guard:** Editing, toggling, or deleting rules did not invalidate or mark a prior `QualityScorecard` / `RunSnapshot` as stale.

### Secondary Suspected Issue (`Outstanding` Numeric Range Disappearance)
- Independent inspection of `RulesAndScorecardPanel.tsx` and `packages/engine/src/rules/evaluate.ts` confirmed that `executeRulePack` iterates `rulePack.rules` by `rule.id` and does **not** key or overwrite rules by column name.
- Adding a `cross_column_expression` rule on `Outstanding` does not overwrite a `numeric_range` rule on `Outstanding`; any loss observed during multi-tab or advanced configuration workflows traced to component unmounting on tab navigation (or `Date.now()` ID collision if created within 1 ms). Both are eliminated by lifting session state and using `createUniqueRuleId()` (`crypto.randomUUID()` with monotonic fallback).

## 2. Architectural Resolution
- **Single Authoritative Session State (`WorkspacePage.tsx`):**
  - Lifted `rulePack`, `validationState` (`not_assessed | running | completed | stale | failed`), `validationError`, `datasetChangeNotice`, `schemaBaseline`, and `schemaDiff` into `WorkspacePage`.
  - Kept `RulesAndScorecardPanel` and `ReconciliationPanel` mounted across tab switches (`hidden` CSS class when inactive) and made `RulesAndScorecardPanel` and `SchemaContractPanel` controlled by `WorkspacePage`.
  - `runProfile` (including switching between `Sample 100,000`, `10,000`, `50,000`, `250,000`, and `Exact Full Scan`) no longer touches `rulePack`, `runSnapshot`, `scorecard`, or `validationState`.
- **Dataset Replacement Retention (`WorkspacePage.tsx`):**
  - When a new dataset is ingested while `rulePack.rules.length > 0`, `WorkspacePage` retains the existing rules, revalidates compatibility against the new schema, invalidates prior `runSnapshot`/`scorecard` (`not_assessed`), and displays a retention banner with explicit `Keep Current Rules` or `Reset to Default Pack` actions.
- **Privacy Preservation:**
  - All lifted session state remains strictly ephemeral in-memory React state; reloading the browser clears raw data, rule packs, and expressions unless the user explicitly opts into OPFS project persistence.
