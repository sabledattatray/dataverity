import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Play, Plus, ShieldAlert, Trash2, Upload, Wand2 } from 'lucide-react';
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
import { collectExpressionColumns, parseExpression } from '@dataverity/engine';
import { STARTER_RULE_PACKS } from '@dataverity/fixtures';
import { Alert, Button, MetricCard, Status } from '@dataverity/ui';

export interface RulesAndScorecardPanelProps {
  schema: Column[];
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

const EMPTY_CUSTOM_PACK: RulePack = {
  schemaVersion: '1.0.0',
  id: 'custom-pack',
  name: 'Custom Rule Pack',
  description: 'User-defined custom rule pack',
  version: '1.0.0',
  isSyntheticStarter: false,
  rules: [],
};

type RuleCompatibilityStatus = 'Compatible' | 'Requires mapping' | 'Missing column' | 'Disabled';

interface RuleCompatibility {
  status: RuleCompatibilityStatus;
  referencedColumns: string[];
  missingColumns: string[];
  mappableColumns: Array<{ from: string; to: string }>;
}

function normalizeColKey(name: string): string {
  return name.toLowerCase().replace(/[\s_-]+/g, '');
}

function getRuleReferencedColumns(rule: Rule): string[] {
  const cols = new Set<string>(rule.columns);
  if (rule.operator === 'cross_column_expression' && rule.params.expression) {
    try {
      for (const c of collectExpressionColumns(parseExpression(rule.params.expression))) {
        cols.add(c);
      }
    } catch {
      // Invalid expression is reported during execution; keep explicit rule.columns
    }
  }
  if (rule.operator === 'functional_dependency') {
    for (const c of rule.params.determinantColumns ?? []) cols.add(c);
    if (rule.params.dependentColumn) cols.add(rule.params.dependentColumn);
  }
  return Array.from(cols);
}

function assessRuleCompatibility(rule: Rule, schemaNames: string[]): RuleCompatibility {
  const referencedColumns = getRuleReferencedColumns(rule);
  const missingColumns: string[] = [];
  const mappableColumns: Array<{ from: string; to: string }> = [];

  for (const col of referencedColumns) {
    if (schemaNames.includes(col)) continue;
    const norm = normalizeColKey(col);
    const matches = schemaNames.filter((s) => normalizeColKey(s) === norm);
    if (matches.length === 1) {
      mappableColumns.push({ from: col, to: matches[0]! });
    } else {
      missingColumns.push(col);
    }
  }

  let status: RuleCompatibilityStatus = 'Compatible';
  if (!rule.enabled) {
    status = 'Disabled';
  } else if (missingColumns.length > 0) {
    status = 'Missing column';
  } else if (mappableColumns.length > 0) {
    status = 'Requires mapping';
  }

  return { status, referencedColumns, missingColumns, mappableColumns };
}

function isPackFullyCompatible(candidate: RulePack, schemaNames: string[]): boolean {
  return candidate.rules.every((r) => {
    const compat = assessRuleCompatibility(r, schemaNames);
    return compat.status === 'Compatible' || compat.status === 'Disabled';
  });
}

export function RulesAndScorecardPanel({
  schema,
  onRunRulePack,
  runSnapshot,
  scorecard,
  busy,
}: RulesAndScorecardPanelProps) {
  const schemaNames = useMemo(() => schema.map((c) => c.name), [schema]);
  const [pack, setPack] = useState<RulePack>(() => {
    const starter = STARTER_RULE_PACKS[0];
    if (starter && isPackFullyCompatible(starter, schema.map((c) => c.name))) {
      return structuredClone(starter);
    }
    return structuredClone(EMPTY_CUSTOM_PACK);
  });
  const [newCol, setNewCol] = useState(schema[0]?.name ?? '');
  const [newOp, setNewOp] = useState<RuleOperator>('not_null');
  const [newSeverity, setNewSeverity] = useState<RuleSeverity>('error');
  const [newParam, setNewParam] = useState('');
  const [packError, setPackError] = useState<string | null>(null);
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (schema.length > 0 && !schema.some((c) => c.name === newCol)) {
      setNewCol(schema[0]!.name);
    }
  }, [schema, newCol]);

  const ruleCompatibilities = useMemo(
    () => new Map(pack.rules.map((r) => [r.id, assessRuleCompatibility(r, schemaNames)])),
    [pack.rules, schemaNames],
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

  const handleSelectStarter = (packId: string) => {
    setPackError(null);
    if (packId === EMPTY_CUSTOM_PACK.id) {
      setPack(structuredClone(EMPTY_CUSTOM_PACK));
      return;
    }
    const found = STARTER_RULE_PACKS.find((p) => p.id === packId);
    if (found) setPack(structuredClone(found));
  };

  const applySafeMapping = () => {
    setPack((prev) => ({
      ...prev,
      isSyntheticStarter: false,
      rules: prev.rules.map((r) => {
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
    }));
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
        setPackError(`Invalid rule pack JSON: ${validated.error.issues[0]?.message ?? 'schema mismatch'}`);
        return;
      }
      setPackError(null);
      setPack(validated.data);
    } catch (err) {
      setPackError(err instanceof Error ? err.message : 'Failed to parse rule pack JSON');
    }
  };

  const duplicateRule = (rule: Rule) => {
    setPack((prev) => ({
      ...prev,
      isSyntheticStarter: false,
      rules: [
        ...prev.rules,
        {
          ...structuredClone(rule),
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: `${rule.name} (Copy)`,
        },
      ],
    }));
  };

  const deleteRule = (ruleId: string) => {
    setPack((prev) => ({
      ...prev,
      isSyntheticStarter: false,
      rules: prev.rules.filter((r) => r.id !== ruleId),
    }));
  };

  const toggleRule = (ruleId: string) => {
    setPack((prev) => ({
      ...prev,
      rules: prev.rules.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r)),
    }));
  };

  const addCustomRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCol) return;
    const params: Rule['params'] = {};
    if (newOp === 'regex' && newParam) params.pattern = newParam;
    if (newOp === 'numeric_range' && newParam) {
      const [minS, maxS] = newParam.split(',').map((s) => s.trim());
      if (minS !== undefined && minS !== '' && !Number.isNaN(Number(minS))) params.min = Number(minS);
      if (maxS !== undefined && maxS !== '' && !Number.isNaN(Number(maxS))) params.max = Number(maxS);
    }
    if (newOp === 'accepted_values' && newParam) {
      params.values = newParam.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (newOp === 'type_check') {
      const colObj = schema.find((c) => c.name === newCol);
      params.targetType = colObj?.logicalType ?? 'string';
    }
    let ruleColumns: string[] = [newCol];
    if (newOp === 'cross_column_expression' && newParam) {
      params.expression = newParam;
      params.tolerance = '0.01';
      try {
        const exprCols = Array.from(collectExpressionColumns(parseExpression(newParam)));
        if (exprCols.length > 0) ruleColumns = exprCols;
      } catch {
        // Let rule engine report parse error on execution
      }
    }
    if (newOp === 'functional_dependency' && newParam) {
      params.determinantColumns = [newCol];
      params.dependentColumn = newParam.trim();
      ruleColumns = [newCol, newParam.trim()];
    }

    const rule: Rule = {
      id: `custom-${Date.now()}`,
      name: `${ruleColumns.join(', ')}: ${newOp}`,
      description: 'User-defined rule',
      columns: ruleColumns,
      operator: newOp,
      params,
      severity: newSeverity,
      nullPolicy: 'fail_on_null',
      enabled: true,
      threshold: { maxFailureCount: 0 },
      version: '1.0.0',
    };

    setPack((prev) => ({
      ...prev,
      isSyntheticStarter: false,
      rules: [...prev.rules, rule],
    }));
    setNewParam('');
  };

  return (
    <div className="space-y-6">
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

        {/* Add Custom Rule */}
        <form onSubmit={addCustomRule} className="flex flex-wrap items-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
          <div className="space-y-1">
            <label htmlFor="rule-col" className="block text-[11px] text-[var(--color-text-muted)]">
              Column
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
              onChange={(e) => setNewOp(e.target.value as RuleOperator)}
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

          {newOp === 'regex' ||
          newOp === 'numeric_range' ||
          newOp === 'accepted_values' ||
          newOp === 'cross_column_expression' ||
          newOp === 'functional_dependency' ? (
            <div className="space-y-1 flex-1 min-w-[200px]">
              <label htmlFor="rule-param" className="block text-[11px] text-[var(--color-text-muted)]">
                {newOp === 'regex'
                  ? 'Pattern'
                  : newOp === 'numeric_range'
                    ? 'Min, Max (e.g. 0, 100)'
                    : newOp === 'accepted_values'
                      ? 'Values (comma-separated)'
                      : newOp === 'cross_column_expression'
                        ? 'Expression (e.g. Total == Qty * Price)'
                        : 'Dependent Column (B in A -> B)'}
              </label>
              <input
                id="rule-param"
                type="text"
                value={newParam}
                onChange={(e) => setNewParam(e.target.value)}
                placeholder={
                  newOp === 'cross_column_expression'
                    ? 'e.g. Total_Amount == Quantity * Unit_Price'
                    : newOp === 'functional_dependency'
                      ? 'e.g. Product_Name'
                      : ''
                }
                className="w-full px-2 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              />
            </div>
          ) : null}

          <Button type="submit" variant="secondary" size="sm">
            <Plus className="w-3.5 h-3.5" aria-hidden={true} />
            <span>Add Rule</span>
          </Button>
        </form>

        {/* Rule List */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
              <tr>
                <th className="px-2 py-1.5">Enabled</th>
                <th className="px-2 py-1.5">Rule</th>
                <th className="px-2 py-1.5">Columns</th>
                <th className="px-2 py-1.5">Operator</th>
                <th className="px-2 py-1.5">Severity</th>
                <th className="px-2 py-1.5">Compatibility</th>
                <th className="px-2 py-1.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pack.rules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-center text-[var(--color-text-muted)]">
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
                      <td className="px-2 py-1.5 font-mono">{r.columns.join(', ') || 'dataset'}</td>
                      <td className="px-2 py-1.5 font-mono">{r.operator}</td>
                      <td className="px-2 py-1.5 font-mono">{r.severity}</td>
                      <td className="px-2 py-1.5">
                        <Status tone={compatTone} label={compat?.status ?? 'Compatible'} />
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        <div className="inline-flex items-center gap-1">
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

      {/* Quality Scorecard */}
      {!scorecard ? (
        <Alert tone="info" title="Quality Score: Not Assessed">
          No validation rule pack has been executed on this dataset yet. Profiling alone does not
          generate a quality score — add or select compatible rules above and click Run Rules.
        </Alert>
      ) : null}
      {scorecard ? (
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
              value={scorecard.compositeScore !== null ? `${scorecard.compositeScore}%` : 'N/A'}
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
                  <th className="px-3 py-2 text-right">Numerator / Denominator</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {scorecard.dimensions.map((d) => (
                  <tr key={d.dimension} className="border-b border-[var(--color-border-subtle)]">
                    <td className="px-3 py-2 font-medium capitalize">{d.dimension}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {d.score !== null ? `${d.score}%` : 'N/A'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {d.numerator.toLocaleString()} / {d.denominator.toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-[var(--color-text-secondary)]">
                      {d.exclusionNotes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Immutable Run Results */}
      {runSnapshot ? (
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
