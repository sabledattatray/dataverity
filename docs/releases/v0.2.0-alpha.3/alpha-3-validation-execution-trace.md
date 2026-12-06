# DataVerity v0.2.0-alpha.3 — Validation Execution Trace (§4 Investigation)

## Investigation Question
Verify whether validation (`RUN_RULES`) auto-re-executes on tab navigation, rule deletion, industry rule remapping, or rule pack imports.

## Findings
Static inspection of `apps/web/src/pages/WorkspacePage.tsx` and `apps/web/src/components/RulesAndScorecardPanel.tsx` confirms:
1. **Single `RUN_RULES` Call Site:** `RUN_RULES` is dispatched exclusively inside `WorkspacePage.handleRunRulePack` (`WorkspacePage.tsx:421`), triggered only by explicit user click on the **Run Validation** button (`RulesAndScorecardPanel.tsx`).
2. **Stale Lifecycle Guard:** `WorkspacePage.handleRulePackChange` increments `validationRevisionRef.current`, cancels any in-flight `running` job, updates `rulePack`, and sets `validationState = 'stale'` whenever prior results (`runSnapshot` or `scorecard`) exist.
3. **No Implicit Auto-Re-Run:** Switching tabs, deleting/toggling rules, applying Industry Pack rules, or importing a rule pack JSON marks prior validation results as `stale` rather than silently re-running `RUN_RULES`.
4. **In-Flight Race Protection:** `handleRunRulePack` captures `jobRevision = validationRevisionRef.current` before dispatching to the Web Worker and discards results if `validationRevisionRef.current !== jobRevision` upon completion.
