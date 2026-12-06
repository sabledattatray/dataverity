import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  RulePackSchema,
  type Column,
  type QualityScorecard,
  type Rule,
  type RuleOperator,
  type RulePack,
  type RuleSeverity,
  type RunSnapshot,
} from '@dataverity/contracts';
import {
  compareRuleEquivalence,
  deduplicateCanonicalRules,
  formatQualityScore,
  getDimensionFailedCount,
  getTotalFailedEvaluations,
} from '@dataverity/engine';
import { STARTER_RULE_PACKS } from '@dataverity/fixtures';
import { Alert, Button, MetricCard, Status } from '@dataverity/ui';
import {
  EMPTY_CUSTOM_PACK,
  assessRuleCompatibility,
  createUniqueRuleId,
  formatRuleParameters,
  validateRuleDraft,
} from '../utils/rulePackHelpers.js';

export type ValidationLifecycleState =
  | 'not_assessed'
  | 'running'
  | 'completed'
  | 'stale'
  | 'failed';

export interface RulesAndScorecardPanelProps {
  schema: Column[];
  pack: RulePack;
  onPackChange: (nextPack: RulePack) => void;
  onResetPackToDefault: () => void;
  validationState: ValidationLifecycleState;
  validationError?: string | null;
  datasetChangeNotice?: string | null;
  onDismissDatasetNotice?: () => void;
  onRunRulePack: (pack: RulePack) => Promise<void>;
  runSnapshot: RunSnapshot | null;
  scorecard: QualityScorecard | null;
  busy: boolean;
}

const SIMPLE_OPERATORS: Array<{ value: RuleOperator; label: string }> = [
  { value: 'not_null', label: 'Not Null' },
  { value: 'not_blank', label: 'Not Blank' },
  { value: 'unique_key', label: 'Unique Key' },
  { value: 'numeric_range', label: 'Numeric Range (min/max)' },
  { value: 'regex', label: 'Regex (RE2-safe)' },
  { value: 'accepted_values', label: 'Accepted Values (comma-sep)' },
  { value: 'type_check', label: 'Type Check' },
  { value: 'cross_column_expression', label: 'Cross-Column Expression (AST)' },
  { value: 'functional_dependency', label: 'Functional Dependency (A -> B)' },
];

export function RulesAndScorecardPanel({
  schema,
  pack,
  onPackChange,
  onResetPackToDefault,
  validationState,
  validationError,
  datasetChangeNotice,
  onDismissDatasetNotice,
  onRunRulePack,
  runSnapshot,
  scorecard,
  busy,
}: RulesAndScorecardPanelProps) {
  const schemaNames = useMemo(() => schema.map((c) => c.name), [schema]);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleNameInput, setRuleNameInput] = useState('');
  const [newCol, setNewCol] = useState(schema[0]?.name ?? '');
  const [newOp, setNewOp] = useState<RuleOperator>('not_null');
  const [newSeverity, setNewSeverity] = useState<RuleSeverity>('error');
  const [minStr, setMinStr] = useState('');
  const [maxStr, setMaxStr] = useState('');
  const [newParam, setNewParam] = useState('');
  const [toleranceStr, setToleranceStr] = useState('0.01');
  const [dependentCol, setDependentCol] = useState(schema[1]?.name ?? schema[0]?.name ?? '');
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const [packNotice, setPackNotice] = useState<string | null>(null);
  const [pendingPackReplace, setPendingPackReplace] = useState<RulePack | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ rule: Rule; index: number } | null>(null);
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (schema.length > 0 && !schema.some((c) => c.name === newCol)) {
      setNewCol(schema[0]!.name);
    }
    if (schema.length > 0 && !schema.some((c) => c.name === dependentCol)) {
      setDependentCol(schema[1]?.name ?? schema[0]!.name);
    }
  }, [schema, newCol, dependentCol]);

  const ruleCompatibilities = useMemo(
    () => new Map(pack.rules.map((r) => [r.id, assessRuleCompatibility(r, schemaNames)])),
    [pack.rules, schemaNames],
  );

  const preflightDuplicateCount = useMemo(
    () => deduplicateCanonicalRules(pack.rules.filter((r) => r.enabled)).removedCount,
    [pack.rules],
  );

  const hasMappableRules = useMemo(
    () => Array.from(ruleCompatibilities.values()).some((c) => c.mappableColumns.length > 0),
    [ruleCompatibilities],
  );

  const incompatibleEnabledCount = useMemo(
    () =>
      pack.rules.filter((r) => {
        const c = ruleCompatibilities.get(r.id);
        return r.enabled && c && (c.status === 'Missing column' || c.status === 'Requires mapping');
      }).length,
    [pack.rules, ruleCompatibilities],
  );

  const resetForm = () => {
    setEditingRuleId(null);
    setRuleNameInput('');
    setMinStr('');
    setMaxStr('');
    setNewParam('');
    setToleranceStr('0.01');
    setBuilderError(null);
  };

  const handleSelectStarter = (packId: string) => {
    setPackError(null);
    const targetPack =
      packId === EMPTY_CUSTOM_PACK.id
        ? structuredClone(EMPTY_CUSTOM_PACK)
        : STARTER_RULE_PACKS.find((p) => p.id === packId);
    if (!targetPack) return;

    if (pack.rules.length > 0 && pack.id !== targetPack.id) {
      setPendingPackReplace(structuredClone(targetPack));
      return;
    }
    onPackChange(structuredClone(targetPack));
    resetForm();
  };

  const confirmPackReplace = () => {
    if (!pendingPackReplace) return;
    onPackChange(structuredClone(pendingPackReplace));
    setPendingPackReplace(null);
    resetForm();
  };

  const applySafeMapping = () => {
    onPackChange({
      ...pack,
      isSyntheticStarter: false,
      rules: pack.rules.map((r) => {
        const compat = assessRuleCompatibility(r, schemaNames);
        if (compat.mappableColumns.length === 0) return r;
        const mapByFrom = new Map(compat.mappableColumns.map((m) => [m.from, m.to]));
        const nextParams = { ...r.params };
        if (nextParams.determinantColumns) {
          nextParams.determinantColumns = nextParams.determinantColumns.map(
            (c) => mapByFrom.get(c) ?? c,
          );
        }
        if (nextParams.dependentColumn) {
          nextParams.dependentColumn =
            mapByFrom.get(nextParams.dependentColumn) ?? nextParams.dependentColumn;
        }
        return {
          ...r,
          columns: r.columns.map((c) => mapByFrom.get(c) ?? c),
          params: nextParams,
        };
      }),
    });
  };

  const exportPackJson = () => {
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.id || 'dataverity-rule-pack'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportPack = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const validated = RulePackSchema.safeParse(parsed);
      if (!validated.success) {
        setPackError(
          `Invalid rule pack JSON: ${validated.error.issues[0]?.message ?? 'schema mismatch'}`,
        );
        return;
      }
      setPackError(null);
      const seenIds = new Set<string>();
      const idNormalized = validated.data.rules.map((r) => {
        if (seenIds.has(r.id)) {
          const freshId = createUniqueRuleId();
          seenIds.add(freshId);
          return { ...r, id: freshId };
        }
        seenIds.add(r.id);
        return r;
      });
      const { rules: dedupedRules, removedCount } = deduplicateCanonicalRules(idNormalized);
      if (removedCount > 0) {
        setPackNotice(
          `Excluded ${removedCount} exact canonical duplicate rule(s) during JSON import; all distinct constraints and policies were preserved.`,
        );
      } else {
        setPackNotice(null);
      }
      const normalizedPack: RulePack = {
        ...validated.data,
        rules: dedupedRules,
      };
      onPackChange(normalizedPack);
      resetForm();
    } catch (err) {
      setPackError(err instanceof Error ? err.message : 'Failed to parse rule pack JSON');
    }
  };

  const startEditRule = (rule: Rule) => {
    setBuilderError(null);
    setEditingRuleId(rule.id);
    setRuleNameInput(rule.name);
    setNewOp(rule.operator);
    setNewSeverity(rule.severity);
    const col = rule.columns[0] ?? schema[0]?.name ?? '';
    setNewCol(col);
    setMinStr(rule.params.min !== undefined ? String(rule.params.min) : '');
    setMaxStr(rule.params.max !== undefined ? String(rule.params.max) : '');
    setToleranceStr(rule.params.tolerance ?? '0.01');
    if (rule.operator === 'regex') {
      setNewParam(rule.params.pattern ?? '');
    } else if (rule.operator === 'accepted_values') {
      setNewParam((rule.params.values ?? []).join(', '));
    } else if (rule.operator === 'cross_column_expression') {
      setNewParam(rule.params.expression ?? '');
    } else {
      setNewParam('');
    }
    if (rule.operator === 'functional_dependency') {
      setNewCol(rule.params.determinantColumns?.[0] ?? col);
      setDependentCol(rule.params.dependentColumn ?? schema[1]?.name ?? col);
    }
  };

  const duplicateRule = (rule: Rule) => {
    onPackChange({
      ...pack,
      isSyntheticStarter: false,
      rules: [
        ...pack.rules,
        {
          ...structuredClone(rule),
          id: createUniqueRuleId(),
          name: `${rule.name} (Copy)`,
        },
      ],
    });
  };

  const deleteRule = (ruleId: string) => {
    const idx = pack.rules.findIndex((r) => r.id === ruleId);
    if (idx === -1) return;
    const deleted = pack.rules[idx]!;
    setLastDeleted({ rule: deleted, index: idx });
    if (editingRuleId === ruleId) resetForm();
    onPackChange({
      ...pack,
      isSyntheticStarter: false,
      rules: pack.rules.filter((r) => r.id !== ruleId),
    });
  };

  const undoDelete = () => {
    if (!lastDeleted) return;
    const nextRules = [...pack.rules];
    nextRules.splice(Math.min(lastDeleted.index, nextRules.length), 0, lastDeleted.rule);
    onPackChange({
      ...pack,
      isSyntheticStarter: false,
      rules: nextRules,
    });
    setLastDeleted(null);
  };

  const toggleRule = (ruleId: string) => {
    onPackChange({
      ...pack,
      rules: pack.rules.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r)),
    });
  };

  const handleSubmitRule = (e: React.FormEvent) => {
    e.preventDefault();
    const draft = validateRuleDraft({
      operator: newOp,
      primaryColumn: newCol,
      schema,
      minStr,
      maxStr,
      paramText: newParam,
      dependentColumn: dependentCol,
      toleranceStr,
    });

    if (!draft.valid) {
      setBuilderError(draft.error ?? 'Invalid rule configuration.');
      return;
    }

    setBuilderError(null);
    const trimmedName = ruleNameInput.trim();

    if (editingRuleId) {
      const existingTarget = pack.rules.find((r) => r.id === editingRuleId);
      if (existingTarget) {
        const editedRule: Rule = {
          ...existingTarget,
          name: trimmedName || draft.defaultName,
          columns: draft.columns,
          operator: newOp,
          params: draft.params,
          severity: newSeverity,
        };
        const equivalence = compareRuleEquivalence(
          editedRule,
          pack.rules.filter((r) => r.id !== editingRuleId),
        );
        if (equivalence.state === 'exact_equivalent') {
          setBuilderError(
            equivalence.reason ??
              'An equivalent rule with the same target columns, parameters, and policy already exists in this pack.',
          );
          return;
        }
      }
      onPackChange({
        ...pack,
        isSyntheticStarter: false,
        rules: pack.rules.map((r) =>
          r.id === editingRuleId
            ? {
                ...r,
                name: trimmedName || draft.defaultName,
                columns: draft.columns,
                operator: newOp,
                params: draft.params,
                severity: newSeverity,
              }
            : r,
        ),
      });
      resetForm();
      return;
    }

    const rule: Rule = {
      id: createUniqueRuleId(),
      name: trimmedName || draft.defaultName,
      description: 'User-defined rule',
      columns: draft.columns,
      operator: newOp,
      params: draft.params,
      severity: newSeverity,
      nullPolicy: 'fail_on_null',
      enabled: true,
      threshold: { maxFailureCount: 0 },
      version: '1.0.0',
    };

    const equivalence = compareRuleEquivalence(rule, pack.rules);
    if (equivalence.state === 'exact_equivalent') {
      setBuilderError(
        equivalence.reason ??
          'An equivalent rule with the same target columns and parameters already exists in this pack.',
      );
      return;
    }

    onPackChange({
      ...pack,
      isSyntheticStarter: false,
      rules: [...pack.rules, rule],
    });
    resetForm();
  };

  return (
    <div className="space-y-6">
      {datasetChangeNotice ? (
        <Alert tone="info" title="Session Rules Retained for New Dataset">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{datasetChangeNotice}</span>
            <div className="flex items-center gap-2">
              {onDismissDatasetNotice ? (
                <Button variant="secondary" size="sm" onClick={onDismissDatasetNotice}>
                  Keep Current Rules
                </Button>
              ) : null}
              <Button variant="ghost" size="sm" onClick={onResetPackToDefault}>
                Reset to Default Pack
              </Button>
            </div>
          </div>
        </Alert>
      ) : null}

      {/* Rule Pack Controls */}
      <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="starter-pack" className="text-xs font-medium text-[var(--color-text-secondary)]">
              Rule Pack:
            </label>
            <select
              id="starter-pack"
              value={pack.id}
              onChange={(e) => handleSelectStarter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
            >
              <option value={EMPTY_CUSTOM_PACK.id}>{EMPTY_CUSTOM_PACK.name}</option>
              {STARTER_RULE_PACKS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {pack.isSyntheticStarter ? (
              <Status tone="info" label="Synthetic Starter Pack" />
            ) : null}
            {hasMappableRules ? (
              <Button variant="secondary" size="sm" onClick={applySafeMapping}>
                <Wand2 className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Apply Safe Case-Insensitive Mapping</span>
              </Button>
            ) : null}
            <Button variant="secondary" size="sm" onClick={exportPackJson}>
              <Download className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Export Pack</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => importInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Import Pack</span>
            </Button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportPack(e)}
              className="hidden"
              aria-label="Import Rule Pack JSON"
            />
          </div>

          <Button
            onClick={() => void onRunRulePack(pack)}
            disabled={busy || pack.rules.filter((r) => r.enabled).length === 0}
          >
            <Play className="w-4 h-4" aria-hidden={true} />
            <span>Run Rules ({pack.rules.filter((r) => r.enabled).length} active)</span>
          </Button>
        </div>

        {packNotice ? (
          <Alert tone="info" title="Duplicate Rule Import Notice">
            {packNotice}
          </Alert>
        ) : null}

        {preflightDuplicateCount > 0 ? (
          <Alert tone="warning" title="Validation Preflight: Canonical Duplicates Detected">
            {preflightDuplicateCount} enabled rule(s) in this pack are exact canonical duplicates of
            another rule (identical target, parameters, severity, null policy, and threshold). User
            rules are preserved; review or disable duplicates before running if unintended.
          </Alert>
        ) : null}

        {pendingPackReplace ? (
          <Alert tone="warning" title="Confirm Rule Pack Replacement">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                Switching to <strong>{pendingPackReplace.name}</strong> will replace your{' '}
                {pack.rules.length} current rule(s).
              </span>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={confirmPackReplace}>
                  Confirm Replace
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPendingPackReplace(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {packError ? (
          <Alert tone="danger" title="Rule Pack Error">
            {packError}
          </Alert>
        ) : null}

        {incompatibleEnabledCount > 0 ? (
          <Alert tone="warning" title="Schema Compatibility Warning">
            {incompatibleEnabledCount} active rule(s) reference columns not found verbatim in the
            current dataset schema. Use Safe Case-Insensitive Mapping or edit/disable incompatible
            rules before running.
          </Alert>
        ) : null}

        {lastDeleted ? (
          <Alert tone="info" title="Rule Deleted">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                Removed <strong>{lastDeleted.rule.name}</strong>.
              </span>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={undoDelete}>
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>Undo Delete</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setLastDeleted(null)}>
                  Dismiss
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {/* Add / Edit Custom Rule */}
        <form
          onSubmit={handleSubmitRule}
          className="flex flex-wrap items-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]"
        >
          <div className="space-y-1 min-w-[160px]">
            <label htmlFor="rule-name" className="block text-[11px] text-[var(--color-text-muted)]">
              Rule Name (optional)
            </label>
            <input
              id="rule-name"
              type="text"
              value={ruleNameInput}
              onChange={(e) => setRuleNameInput(e.target.value)}
              placeholder="Auto-generated if blank"
              className="w-full px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="rule-col" className="block text-[11px] text-[var(--color-text-muted)]">
              {newOp === 'functional_dependency' ? 'Determinant (A)' : 'Column'}
            </label>
            <select
              id="rule-col"
              value={newCol}
              onChange={(e) => setNewCol(e.target.value)}
              className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
            >
              {schema.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="rule-op" className="block text-[11px] text-[var(--color-text-muted)]">
              Operator
            </label>
            <select
              id="rule-op"
              value={newOp}
              onChange={(e) => {
                setNewOp(e.target.value as RuleOperator);
                setBuilderError(null);
              }}
              className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
            >
              {SIMPLE_OPERATORS.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="rule-sev" className="block text-[11px] text-[var(--color-text-muted)]">
              Severity
            </label>
            <select
              id="rule-sev"
              value={newSeverity}
              onChange={(e) => setNewSeverity(e.target.value as RuleSeverity)}
              className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
            >
              <option value="info">info</option>
              <option value="warning">warning</option>
              <option value="error">error</option>
              <option value="critical">critical</option>
            </select>
          </div>

          {newOp === 'numeric_range' ? (
            <>
              <div className="space-y-1 w-28">
                <label htmlFor="rule-min" className="block text-[11px] text-[var(--color-text-muted)]">
                  Minimum
                </label>
                <input
                  id="rule-min"
                  type="number"
                  step="any"
                  value={minStr}
                  onChange={(e) => setMinStr(e.target.value)}
                  placeholder="e.g. 0"
                  className="w-full px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
                />
              </div>
              <div className="space-y-1 w-28">
                <label htmlFor="rule-max" className="block text-[11px] text-[var(--color-text-muted)]">
                  Maximum
                </label>
                <input
                  id="rule-max"
                  type="number"
                  step="any"
                  value={maxStr}
                  onChange={(e) => setMaxStr(e.target.value)}
                  placeholder="e.g. 1000"
                  className="w-full px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
                />
              </div>
            </>
          ) : null}

          {newOp === 'functional_dependency' ? (
            <div className="space-y-1">
              <label
                htmlFor="rule-dependent-col"
                className="block text-[11px] text-[var(--color-text-muted)]"
              >
                Dependent (B)
              </label>
              <select
                id="rule-dependent-col"
                value={dependentCol}
                onChange={(e) => setDependentCol(e.target.value)}
                className="px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              >
                {schema.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {newOp === 'regex' ||
          newOp === 'accepted_values' ||
          newOp === 'cross_column_expression' ? (
            <div className="space-y-1 flex-1 min-w-[220px]">
              <label htmlFor="rule-param" className="block text-[11px] text-[var(--color-text-muted)]">
                {newOp === 'regex'
                  ? 'Pattern'
                  : newOp === 'accepted_values'
                    ? 'Values (comma-separated)'
                    : 'Expression (e.g. Total == Qty * Price)'}
              </label>
              <input
                id="rule-param"
                type="text"
                value={newParam}
                onChange={(e) => setNewParam(e.target.value)}
                placeholder={
                  newOp === 'cross_column_expression'
                    ? 'e.g. Total_Amount == Quantity * Unit_Price'
                    : newOp === 'regex'
                      ? 'e.g. ^[A-Z]{2}-\\d+$'
                      : 'e.g. USD, EUR, INR'
                }
                className="w-full px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              />
            </div>
          ) : null}

          {newOp === 'cross_column_expression' ? (
            <div className="space-y-1 w-24">
              <label
                htmlFor="rule-tolerance"
                className="block text-[11px] text-[var(--color-text-muted)]"
              >
                Tolerance
              </label>
              <input
                id="rule-tolerance"
                type="number"
                step="any"
                min="0"
                value={toleranceStr}
                onChange={(e) => setToleranceStr(e.target.value)}
                className="w-full px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              />
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Button type="submit" variant="secondary" size="sm">
              {editingRuleId ? (
                <>
                  <Save className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>Save Rule</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>Add Rule</span>
                </>
              )}
            </Button>
            {editingRuleId ? (
              <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
                <X className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Cancel</span>
              </Button>
            ) : null}
          </div>
        </form>

        {builderError ? (
          <Alert tone="danger" title="Invalid Rule Configuration">
            {builderError}
          </Alert>
        ) : null}

        {/* Rule List */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
              <tr>
                <th className="px-2 py-1.5">Enabled</th>
                <th className="px-2 py-1.5">Rule</th>
                <th className="px-2 py-1.5">Columns</th>
                <th className="px-2 py-1.5">Operator</th>
                <th className="px-2 py-1.5">Parameters</th>
                <th className="px-2 py-1.5">Severity</th>
                <th className="px-2 py-1.5">Compatibility</th>
                <th className="px-2 py-1.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pack.rules.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-4 text-center text-[var(--color-text-muted)]">
                    No rules in this pack yet. Add a custom rule above, import a JSON pack, or
                    select a starter pack.
                  </td>
                </tr>
              ) : (
                pack.rules.map((r) => {
                  const compat = ruleCompatibilities.get(r.id);
                  const compatTone =
                    compat?.status === 'Compatible'
                      ? 'success'
                      : compat?.status === 'Requires mapping'
                        ? 'warning'
                        : compat?.status === 'Missing column'
                          ? 'danger'
                          : 'info';
                  return (
                    <tr key={r.id} className="border-b border-[var(--color-border-subtle)]">
                      <td className="px-2 py-1.5">
                        <input
                          type="checkbox"
                          aria-label={`Enable ${r.name}`}
                          checked={r.enabled}
                          onChange={() => toggleRule(r.id)}
                        />
                      </td>
                      <td className="px-2 py-1.5 font-medium">{r.name}</td>
                      <td className="px-2 py-1.5 font-mono">
                        {r.operator === 'cross_column_comparison' &&
                        r.params.otherColumn &&
                        !r.columns.includes(r.params.otherColumn)
                          ? [...r.columns, r.params.otherColumn].join(', ')
                          : r.columns.join(', ') || 'dataset'}
                      </td>
                      <td className="px-2 py-1.5 font-mono">{r.operator}</td>
                      <td className="px-2 py-1.5 font-mono text-[11px] text-[var(--color-text-secondary)]">
                        {formatRuleParameters(r)}
                      </td>
                      <td className="px-2 py-1.5 font-mono">{r.severity}</td>
                      <td className="px-2 py-1.5">
                        <Status tone={compatTone} label={compat?.status ?? 'Compatible'} />
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditRule(r)}
                            aria-label={`Edit ${r.name}`}
                            title="Edit rule"
                            className="p-1 rounded hover:bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden={true} />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateRule(r)}
                            aria-label={`Duplicate ${r.name}`}
                            title="Duplicate rule"
                            className="p-1 rounded hover:bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)]"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden={true} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRule(r.id)}
                            aria-label={`Delete ${r.name}`}
                            title="Delete rule"
                            className="p-1 rounded hover:bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Validation Lifecycle & Quality Scorecard */}
      {validationState === 'running' ? (
        <Alert tone="info" title="Validation Running">
          Evaluating {pack.rules.filter((r) => r.enabled).length} active rule(s) across the full
          dataset in the local Web Worker...
        </Alert>
      ) : validationState === 'failed' ? (
        <Alert tone="danger" title="Validation Failed">
          {validationError || 'Rule validation did not complete.'} Your configured rules have been
          preserved.
        </Alert>
      ) : validationState === 'stale' ? (
        <Alert tone="warning" title="Validation Results Stale — Re-run Required">
          Rule configuration or schema changed after the previous run. Click Run Rules to compute an
          updated Quality Score. Previous results are hidden so stale scores are never presented as
          current.
        </Alert>
      ) : !scorecard ? (
        <Alert tone="info" title="Quality Score: Not Assessed">
          No validation rule pack has been executed on this dataset yet. Profiling alone does not
          generate a quality score — add or select compatible rules above and click Run Rules.
        </Alert>
      ) : null}

      {validationState === 'completed' && scorecard ? (
        <div className="space-y-4">
          {scorecard.releaseBlocked ? (
            <div
              role="alert"
              className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-bg)] p-3 text-xs text-[var(--color-danger)] flex items-center gap-2 font-medium"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden={true} />
              <span>
                Release Blocked: {scorecard.failedSeverityCounts.critical} critical rule failure(s)
                detected.
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <MetricCard
              label="Composite Score"
              value={formatQualityScore(
                scorecard.compositeScore,
                getTotalFailedEvaluations(scorecard),
              )}
              sublabel={`Formula v${scorecard.formulaVersion} (heuristic equal weights)`}
            />
            <MetricCard
              label="Dimension Coverage"
              value={`${scorecard.assessedDimensions} / ${scorecard.totalDimensions}`}
              sublabel={`${Math.round(scorecard.coverageRatio * 100)}% assessed`}
            />
            <MetricCard
              label="Critical / Error Failures"
              value={`${scorecard.failedSeverityCounts.critical} / ${scorecard.failedSeverityCounts.error}`}
              sublabel={`${scorecard.failedSeverityCounts.warning} warning(s)`}
            />
            <MetricCard
              label="Run Status"
              value={runSnapshot?.status ?? 'N/A'}
              {...(runSnapshot
                ? {
                    sublabel: `${runSnapshot.durationMs} ms · ${
                      runSnapshot.sampling.exactness === 'EXACT' ? '100% Full Dataset' : 'Sampled'
                    } (${runSnapshot.sampling.sampleSize.toLocaleString()} rows) · ${
                      runSnapshot.distinctAffectedRows ?? 0
                    } distinct rows / ${runSnapshot.totalViolationEvents ?? 0} events`,
                  }
                : {})}
            />
          </div>

          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
                <tr>
                  <th className="px-3 py-2">Dimension</th>
                  <th className="px-3 py-2 text-right">Score</th>
                  <th className="px-3 py-2 text-right">Passed / Evaluated</th>
                  <th className="px-3 py-2 text-right">Failed</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {scorecard.dimensions.map((d) => {
                  const failed = getDimensionFailedCount(d);
                  return (
                    <tr key={d.dimension} className="border-b border-[var(--color-border-subtle)]">
                      <td className="px-3 py-2 font-medium capitalize">{d.dimension}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatQualityScore(d.score, failed)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {d.numerator.toLocaleString()} / {d.denominator.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {d.assessed ? failed.toLocaleString() : '—'}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-text-secondary)]">
                        {d.exclusionNotes}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Immutable Run Results */}
      {validationState === 'completed' && runSnapshot ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
              <tr>
                <th className="px-3 py-2">Rule</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Severity</th>
                <th className="px-3 py-2 text-right">Passed / Evaluated</th>
                <th className="px-3 py-2 text-right">Failed</th>
                <th className="px-3 py-2">Reason</th>
              </tr>
            </thead>
            <tbody>
              {runSnapshot.results.map((res) => (
                <React.Fragment key={res.ruleId}>
                  <tr
                    onClick={() =>
                      setExpandedRuleId((prev) => (prev === res.ruleId ? null : res.ruleId))
                    }
                    className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-muted)]/50 cursor-pointer"
                  >
                    <td className="px-3 py-2 font-medium">{res.ruleName}</td>
                    <td className="px-3 py-2">
                      <Status
                        tone={
                          res.status === 'PASS'
                            ? 'success'
                            : res.status === 'SKIPPED'
                              ? 'info'
                              : res.status === 'ERROR'
                                ? 'warning'
                                : 'danger'
                        }
                        label={res.status}
                      />
                    </td>
                    <td className="px-3 py-2 font-mono">{res.severity}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {res.passedCount} / {res.evaluatedCount}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{res.failedCount}</td>
                    <td className="px-3 py-2 text-[var(--color-text-secondary)]">{res.reason}</td>
                  </tr>
                  {expandedRuleId === res.ruleId && res.failureSamples.length > 0 ? (
                    <tr className="bg-[var(--color-bg-muted)]/40">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="text-[11px] font-semibold mb-1.5">
                          Failure Samples (bounded)
                        </div>
                        <ul className="space-y-1 font-mono text-[11px]">
                          {res.failureSamples.map((fs, i) => (
                            <li key={i}>
                              Row #{fs.rowNumber}: {JSON.stringify(fs.values)} — {fs.reason}
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
