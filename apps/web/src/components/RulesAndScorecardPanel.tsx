import React, { useState } from 'react';
import { Play, Plus, ShieldAlert } from 'lucide-react';
import type {
  Column,
  QualityScorecard,
  Rule,
  RuleOperator,
  RulePack,
  RuleSeverity,
  RunSnapshot,
} from '@dataverity/contracts';
import { STARTER_RULE_PACKS } from '@dataverity/fixtures';
import { Button, MetricCard, Status } from '@dataverity/ui';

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

export function RulesAndScorecardPanel({
  schema,
  onRunRulePack,
  runSnapshot,
  scorecard,
  busy,
}: RulesAndScorecardPanelProps) {
  const [pack, setPack] = useState<RulePack>(() => structuredClone(STARTER_RULE_PACKS[0]!));
  const [newCol, setNewCol] = useState(schema[0]?.name ?? '');
  const [newOp, setNewOp] = useState<RuleOperator>('not_null');
  const [newSeverity, setNewSeverity] = useState<RuleSeverity>('error');
  const [newParam, setNewParam] = useState('');
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);

  const handleSelectStarter = (packId: string) => {
    const found = STARTER_RULE_PACKS.find((p) => p.id === packId);
    if (found) setPack(structuredClone(found));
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
    if (newOp === 'cross_column_expression' && newParam) {
      params.expression = newParam;
      params.tolerance = '0.01';
    }
    if (newOp === 'functional_dependency' && newParam) {
      params.determinantColumns = [newCol];
      params.dependentColumn = newParam.trim();
    }

    const rule: Rule = {
      id: `custom-${Date.now()}`,
      name: `${newCol}: ${newOp}`,
      description: 'User-defined rule',
      columns: [newCol],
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
              {STARTER_RULE_PACKS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {pack.isSyntheticStarter ? (
              <Status tone="info" label="Synthetic Starter Pack" />
            ) : null}
          </div>

          <Button onClick={() => void onRunRulePack(pack)} disabled={busy}>
            <Play className="w-4 h-4" aria-hidden={true} />
            <span>Run Rules ({pack.rules.filter((r) => r.enabled).length} active)</span>
          </Button>
        </div>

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

          {newOp === 'regex' || newOp === 'numeric_range' || newOp === 'accepted_values' ? (
            <div className="space-y-1 flex-1 min-w-[160px]">
              <label htmlFor="rule-param" className="block text-[11px] text-[var(--color-text-muted)]">
                {newOp === 'regex'
                  ? 'Pattern'
                  : newOp === 'numeric_range'
                    ? 'Min, Max (e.g. 0, 100)'
                    : 'Values (comma-separated)'}
              </label>
              <input
                id="rule-param"
                type="text"
                value={newParam}
                onChange={(e) => setNewParam(e.target.value)}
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
              </tr>
            </thead>
            <tbody>
              {pack.rules.map((r) => (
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quality Scorecard */}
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
