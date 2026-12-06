import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  HelpCircle,
  Info,
  RefreshCw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  RuleSchema,
  type Column,
  type NullPolicy,
  type QualityDimensionName,
  type RecommendationConfidence,
  type RecommendationRunResult,
  type RecommendationStatus,
  type Rule,
  type RuleParams,
  type RuleRecommendation,
  type RuleSeverity,
} from '@dataverity/contracts';
import { Alert, Badge, Button, Status } from '@dataverity/ui';
import { createUniqueRuleId } from '../utils/rulePackHelpers.js';

interface RecommendationsPanelProps {
  schema: Column[];
  existingRules: Rule[];
  recommendationState: 'idle' | 'running' | 'completed' | 'stale' | 'failed';
  recommendationError: string | null;
  result: RecommendationRunResult | null;
  busy: boolean;
  busyPhase: string | null;
  onDiscoverRules: () => void;
  onCancelDiscovery: () => void;
  onUpdateRecommendations: (updater: (prev: RecommendationRunResult) => RecommendationRunResult) => void;
  onAddApprovedRules: (rules: Rule[]) => void;
}

const CONFIDENCE_META: Record<
  RecommendationConfidence,
  { label: string; tone: 'success' | 'info' | 'warning'; icon: React.ReactNode }
> = {
  high: {
    label: 'High Evidence',
    tone: 'success',
    icon: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden={true} />,
  },
  medium: {
    label: 'Medium Evidence',
    tone: 'info',
    icon: <Info className="w-3.5 h-3.5" aria-hidden={true} />,
  },
  requires_business_confirmation: {
    label: 'Needs Confirmation',
    tone: 'warning',
    icon: <AlertTriangle className="w-3.5 h-3.5" aria-hidden={true} />,
  },
  low: {
    label: 'Low Evidence',
    tone: 'info',
    icon: <HelpCircle className="w-3.5 h-3.5" aria-hidden={true} />,
  },
};

function toExecutableRule(rec: RuleRecommendation): Rule | null {
  const candidate = {
    id: createUniqueRuleId('rec'),
    name: rec.ruleName,
    description: rec.description,
    dimension: rec.dimension,
    columns: rec.targetColumns,
    operator: rec.operator,
    params: rec.params,
    severity: rec.suggestedSeverity,
    nullPolicy: rec.suggestedNullPolicy,
    enabled: true,
    threshold: { maxFailureCount: 0 },
    version: '1.0.0',
  };
  const parsed = RuleSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

export function RecommendationsPanel({
  schema,
  existingRules,
  recommendationState,
  recommendationError,
  result,
  busy,
  busyPhase,
  onDiscoverRules,
  onCancelDiscovery,
  onUpdateRecommendations,
  onAddApprovedRules,
}: RecommendationsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [columnFilter, setColumnFilter] = useState('all');
  const [dimensionFilter, setDimensionFilter] = useState<'all' | QualityDimensionName>('all');
  const [confidenceFilter, setConfidenceFilter] = useState<'all' | RecommendationConfidence>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RecommendationStatus>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [showSemanticTable, setShowSemanticTable] = useState(false);
  const [expandedEvidenceIds, setExpandedEvidenceIds] = useState<Set<string>>(() => new Set());
  const [editingRec, setEditingRec] = useState<RuleRecommendation | null>(null);
  const [editName, setEditName] = useState('');
  const [editSeverity, setEditSeverity] = useState<RuleSeverity>('warning');
  const [editNullPolicy, setEditNullPolicy] = useState<NullPolicy>('fail_on_null');
  const [editMin, setEditMin] = useState('');
  const [editMax, setEditMax] = useState('');
  const [editPattern, setEditPattern] = useState('');
  const [editValues, setEditValues] = useState('');
  const [editExpression, setEditExpression] = useState('');

  const recs = useMemo(() => result?.recommendations ?? [], [result]);

  const counts = useMemo(() => {
    let pending = 0;
    let accepted = 0;
    let rejected = 0;
    let configured = 0;
    for (const r of recs) {
      if (r.status === 'pending' || r.status === 'modified') pending++;
      else if (r.status === 'accepted') accepted++;
      else if (r.status === 'rejected') rejected++;
      else if (r.status === 'already_configured') configured++;
    }
    return { total: recs.length, pending, accepted, rejected, configured };
  }, [recs]);

  const filteredRecs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recs.filter((r) => {
      if (columnFilter !== 'all' && !r.targetColumns.includes(columnFilter)) return false;
      if (dimensionFilter !== 'all' && r.dimension !== dimensionFilter) return false;
      if (confidenceFilter !== 'all' && r.confidence !== confidenceFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.ruleName} ${r.targetColumns.join(' ')} ${r.operator} ${r.explanation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recs, searchQuery, columnFilter, dimensionFilter, confidenceFilter, statusFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    const actionableIds = filteredRecs
      .filter((r) => r.status === 'pending' || r.status === 'modified')
      .map((r) => r.id);
    const allSelected = actionableIds.length > 0 && actionableIds.every((id) => selectedIds.has(id));
    setSelectedIds(allSelected ? new Set() : new Set(actionableIds));
  };

  const toggleEvidence = (id: string) => {
    setExpandedEvidenceIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const acceptRecommendations = (targetIds: string[]) => {
    const idSet = new Set(targetIds);
    const rulesToAdd: Rule[] = [];
    for (const r of recs) {
      if (!idSet.has(r.id)) continue;
      if (r.status === 'already_configured' || r.status === 'incompatible') continue;
      const rule = toExecutableRule(r);
      if (rule) rulesToAdd.push(rule);
    }
    if (rulesToAdd.length > 0) {
      onAddApprovedRules(rulesToAdd);
    }
    onUpdateRecommendations((prev) => ({
      ...prev,
      recommendations: prev.recommendations.map((r) =>
        idSet.has(r.id) && r.status !== 'already_configured' && r.status !== 'incompatible'
          ? { ...r, status: 'accepted' as const }
          : r
      ),
    }));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of targetIds) next.delete(id);
      return next;
    });
  };

  const rejectRecommendations = (targetIds: string[]) => {
    const idSet = new Set(targetIds);
    onUpdateRecommendations((prev) => ({
      ...prev,
      recommendations: prev.recommendations.map((r) =>
        idSet.has(r.id) && r.status !== 'already_configured'
          ? { ...r, status: 'rejected' as const }
          : r
      ),
    }));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of targetIds) next.delete(id);
      return next;
    });
  };

  const openEditor = (rec: RuleRecommendation) => {
    setEditingRec(rec);
    setEditName(rec.ruleName);
    setEditSeverity(rec.suggestedSeverity);
    setEditNullPolicy(rec.suggestedNullPolicy);
    setEditMin(rec.params.min !== undefined ? String(rec.params.min) : '');
    setEditMax(rec.params.max !== undefined ? String(rec.params.max) : '');
    setEditPattern(rec.params.pattern ?? '');
    setEditValues(rec.params.values ? rec.params.values.join(', ') : '');
    setEditExpression(rec.params.expression ?? '');
  };

  const saveEdit = () => {
    if (!editingRec) return;
    const nextParams: RuleParams = { ...editingRec.params };
    if (editingRec.operator === 'numeric_range') {
      nextParams.min = editMin.trim() === '' ? undefined : Number(editMin);
      nextParams.max = editMax.trim() === '' ? undefined : Number(editMax);
    } else if (editingRec.operator === 'regex') {
      nextParams.pattern = editPattern;
    } else if (editingRec.operator === 'accepted_values') {
      nextParams.values = editValues
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    } else if (editingRec.operator === 'cross_column_expression') {
      nextParams.expression = editExpression;
    }

    const customName = editName.trim();
    const userRenamedRule = customName.length > 0 && customName !== editingRec.ruleName;
    const colLabel = editingRec.targetColumns.join(', ');

    let syncedName = userRenamedRule ? customName : editingRec.ruleName;
    let syncedDescription = editingRec.description;

    if (editingRec.operator === 'numeric_range') {
      const boundsText =
        nextParams.min !== undefined && nextParams.max !== undefined
          ? `[${nextParams.min}, ${nextParams.max}]`
          : nextParams.min !== undefined
            ? `>= ${nextParams.min}`
            : nextParams.max !== undefined
              ? `<= ${nextParams.max}`
              : 'unbounded';
      if (!userRenamedRule) {
        syncedName = `${colLabel} Range (${boundsText})`;
      }
      syncedDescription = `Check candidate numeric bounds ${boundsText} on ${colLabel}.`;
    } else if (editingRec.operator === 'accepted_values') {
      const vals = nextParams.values ?? [];
      if (!userRenamedRule) {
        syncedName = `${colLabel} Accepted Values (${vals.length})`;
      }
      syncedDescription = `Allow values [${vals.join(', ')}] in ${colLabel}.`;
    } else if (editingRec.operator === 'regex') {
      if (!userRenamedRule) {
        syncedName = `${colLabel} Pattern Match`;
      }
      syncedDescription = `Match pattern /${nextParams.pattern ?? ''}/ on ${colLabel}.`;
    } else if (editingRec.operator === 'cross_column_expression') {
      if (!userRenamedRule) {
        syncedName = `Expression (${nextParams.expression ?? ''})`;
      }
      syncedDescription = `Verify cross-column expression ${nextParams.expression ?? ''}.`;
    }

    onUpdateRecommendations((prev) => ({
      ...prev,
      recommendations: prev.recommendations.map((r) =>
        r.id === editingRec.id
          ? {
              ...r,
              originalRuleName: r.originalRuleName ?? r.ruleName,
              originalDescription: r.originalDescription ?? r.description,
              ruleName: syncedName,
              description: syncedDescription,
              suggestedSeverity: editSeverity,
              suggestedNullPolicy: editNullPolicy,
              params: nextParams,
              status: 'modified' as const,
            }
          : r
      ),
    }));
    setEditingRec(null);
  };

  return (
    <div className="space-y-6" aria-label="Intelligent Rule Recommendations">
      {/* Header & Controls */}
      <div className="rounded-lg border border-[var(--dv-border)] bg-[var(--dv-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--dv-primary)]" aria-hidden={true} />
              <h2 className="text-base font-semibold text-[var(--dv-text-primary)]">
                Intelligent Rule Discovery (Browser-Local Heuristics)
              </h2>
            </div>
            <p className="text-xs text-[var(--dv-text-secondary)]">
              Analyzes schema, semantic column roles, distributions, and cross-column relationships locally in your Web Worker. All recommendations are advisory until approved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {recommendationState === 'running' ? (
              <Button variant="secondary" size="sm" onClick={onCancelDiscovery}>
                <XCircle className="w-4 h-4" aria-hidden={true} />
                <span>Cancel Analysis</span>
              </Button>
            ) : (
              <Button size="sm" onClick={onDiscoverRules} disabled={busy}>
                {result ? (
                  <RefreshCw className="w-4 h-4" aria-hidden={true} />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden={true} />
                )}
                <span>{result ? 'Regenerate Recommendations' : 'Discover Rules'}</span>
              </Button>
            )}
          </div>
        </div>

        {recommendationState === 'running' && busyPhase ? (
          <div role="status" aria-live="polite" className="text-xs text-[var(--dv-primary)] font-medium">
            {busyPhase}
          </div>
        ) : null}

        {recommendationState === 'stale' ? (
          <Alert tone="warning" title="Recommendations Outdated">
            Dataset or schema changed since these recommendations were generated. Click{' '}
            <strong>Regenerate Recommendations</strong> to analyze the current dataset.
          </Alert>
        ) : null}

        {recommendationError ? (
          <Alert tone="danger" title="Recommendation Analysis Error">
            {recommendationError}
          </Alert>
        ) : null}

        {result ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--dv-border-subtle)] text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Status
                tone={result.analysisScope.exactness === 'EXACT' ? 'success' : 'warning'}
                label={
                  result.analysisScope.exactness === 'EXACT'
                    ? `EXACT (${result.analysisScope.totalRows.toLocaleString()} rows)`
                    : `SAMPLED (${result.analysisScope.sampleSize.toLocaleString()} of ${result.analysisScope.totalRows.toLocaleString()} rows)`
                }
              />
              <span className="text-[var(--dv-text-muted)]">
                Duration: {result.durationMs.toFixed(1)} ms · Active rules in pack: {existingRules.length}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
              <span>Total: {counts.total}</span>
              <span>Pending: {counts.pending}</span>
              <span className="text-[var(--color-success)]">Accepted: {counts.accepted}</span>
              <span>Configured: {counts.configured}</span>
              <span>Rejected: {counts.rejected}</span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Empty state */}
      {!result && recommendationState !== 'running' ? (
        <div className="rounded-lg border border-dashed border-[var(--dv-border)] bg-[var(--dv-surface)] p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[var(--dv-text-primary)]">
            No rule recommendations generated yet
          </p>
          <p className="text-xs text-[var(--dv-text-secondary)] max-w-xl mx-auto">
            Click <strong>Discover Rules</strong> to inspect column semantics, candidate keys, completeness gaps, patterns, numeric ranges, and cross-column relationships.
          </p>
        </div>
      ) : null}

      {/* Semantic Column Classifications */}
      {result && result.columnClassifications.length > 0 ? (
        <div className="rounded-lg border border-[var(--dv-border)] bg-[var(--dv-surface)]">
          <button
            type="button"
            onClick={() => setShowSemanticTable((s) => !s)}
            aria-expanded={showSemanticTable}
            className="w-full px-4 py-3 flex items-center justify-between text-left text-xs font-semibold text-[var(--dv-text-primary)] cursor-pointer hover:bg-[var(--dv-surface-hover)]"
          >
            <span>
              Inferred Semantic Column Classifications ({result.columnClassifications.length} columns — observations only, not verified business definitions)
            </span>
            {showSemanticTable ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showSemanticTable ? (
            <div className="border-t border-[var(--dv-border-subtle)] overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--dv-background-tertiary)]">
                  <tr>
                    <th className="px-3 py-2">Column</th>
                    <th className="px-3 py-2">Inferred Category</th>
                    <th className="px-3 py-2">Supporting Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {result.columnClassifications.map((c) => (
                    <tr key={c.columnName} className="border-t border-[var(--dv-border-subtle)]">
                      <td className="px-3 py-2 font-mono font-medium">{c.columnName}</td>
                      <td className="px-3 py-2">
                        <Badge tone="neutral">{c.category}</Badge>
                      </td>
                      <td className="px-3 py-2 text-[var(--dv-text-secondary)]">{c.evidence.join(' ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Filters & Bulk Actions */}
      {result && recs.length > 0 ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--dv-text-muted)]" aria-hidden={true} />
              <input
                type="search"
                aria-label="Search recommendations"
                placeholder="Search rules, columns, operators..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
              />
            </div>

            <select
              aria-label="Filter by column"
              value={columnFilter}
              onChange={(e) => setColumnFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
            >
              <option value="all">All columns</option>
              {schema.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by dimension"
              value={dimensionFilter}
              onChange={(e) => setDimensionFilter(e.target.value as 'all' | QualityDimensionName)}
              className="px-2.5 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
            >
              <option value="all">All dimensions</option>
              <option value="completeness">completeness</option>
              <option value="validity">validity</option>
              <option value="uniqueness">uniqueness</option>
              <option value="consistency">consistency</option>
            </select>

            <select
              aria-label="Filter by confidence"
              value={confidenceFilter}
              onChange={(e) => setConfidenceFilter(e.target.value as 'all' | RecommendationConfidence)}
              className="px-2.5 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
            >
              <option value="all">All confidence</option>
              <option value="high">High Evidence</option>
              <option value="medium">Medium Evidence</option>
              <option value="requires_business_confirmation">Needs Confirmation</option>
              <option value="low">Low Evidence</option>
            </select>

            <select
              aria-label="Filter by recommendation status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | RecommendationStatus)}
              className="px-2.5 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
            >
              <option value="all">All statuses</option>
              <option value="pending">pending</option>
              <option value="modified">modified</option>
              <option value="accepted">accepted</option>
              <option value="rejected">rejected</option>
              <option value="already_configured">already_configured</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[var(--dv-background-tertiary)] px-3 py-2 rounded border border-[var(--dv-border-subtle)]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={
                  filteredRecs.some((r) => r.status === 'pending' || r.status === 'modified') &&
                  filteredRecs
                    .filter((r) => r.status === 'pending' || r.status === 'modified')
                    .every((r) => selectedIds.has(r.id))
                }
                onChange={toggleSelectAllFiltered}
              />
              <span>Select all actionable ({filteredRecs.length} shown)</span>
            </label>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                disabled={selectedIds.size === 0}
                onClick={() => acceptRecommendations(Array.from(selectedIds))}
              >
                Accept Selected ({selectedIds.size})
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={selectedIds.size === 0}
                onClick={() => rejectRecommendations(Array.from(selectedIds))}
              >
                Reject Selected
              </Button>
            </div>
          </div>

          {/* Recommendation Cards */}
          <div className="space-y-3">
            {filteredRecs.map((rec) => {
              const confMeta = CONFIDENCE_META[rec.confidence];
              const isActionable = rec.status === 'pending' || rec.status === 'modified';
              const isExpanded = expandedEvidenceIds.has(rec.id);

              return (
                <article
                  key={rec.id}
                  className="rounded-lg border border-[var(--dv-border)] bg-[var(--dv-surface)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {isActionable ? (
                        <input
                          type="checkbox"
                          aria-label={`Select ${rec.ruleName}`}
                          checked={selectedIds.has(rec.id)}
                          onChange={() => toggleSelect(rec.id)}
                          className="mt-1"
                        />
                      ) : null}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[var(--dv-text-primary)]">
                            {rec.ruleName}
                          </h3>
                          <Badge tone="neutral">{rec.operator}</Badge>
                          <Badge tone="brand">{rec.dimension}</Badge>
                          <Status tone={confMeta.tone} label={confMeta.label} />
                          <Badge
                            tone={
                              rec.status === 'accepted'
                                ? 'success'
                                : rec.status === 'rejected'
                                  ? 'danger'
                                  : rec.status === 'already_configured'
                                    ? 'brand'
                                    : 'neutral'
                            }
                          >
                            {rec.status}
                          </Badge>
                          {rec.status !== 'already_configured' &&
                          rec.matchingState === 'different_parameters' ? (
                            <Badge tone="warning">different_parameters</Badge>
                          ) : rec.status !== 'already_configured' &&
                            rec.matchingState === 'conflicting_constraint' ? (
                            <Badge tone="danger">conflicting_constraint</Badge>
                          ) : null}
                        </div>
                        <div className="text-xs text-[var(--dv-text-secondary)]">
                          Target: <code className="font-mono">{rec.targetColumns.join(', ')}</code> ·
                          Severity: <strong className="uppercase">{rec.suggestedSeverity}</strong> ·
                          Null policy: <code className="font-mono">{rec.suggestedNullPolicy}</code>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => toggleEvidence(rec.id)}>
                        <Eye className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>{isExpanded ? 'Hide Evidence' : 'Evidence'}</span>
                      </Button>
                      {isActionable ? (
                        <>
                          <Button size="sm" variant="secondary" onClick={() => openEditor(rec)}>
                            <Edit3 className="w-3.5 h-3.5" aria-hidden={true} />
                            <span>Edit</span>
                          </Button>
                          <Button size="sm" onClick={() => acceptRecommendations([rec.id])}>
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => rejectRecommendations([rec.id])}
                          >
                            Reject
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-xs text-[var(--dv-text-secondary)]">{rec.explanation}</p>

                  {rec.requiresBusinessConfirmation ? (
                    <div className="text-xs px-2.5 py-1.5 rounded bg-[var(--color-warning-bg)] text-[var(--dv-text-primary)] border border-[var(--color-warning)]/30">
                      <strong>Confirmation required:</strong> {rec.confirmationPrompt}
                    </div>
                  ) : null}

                  {rec.preview ? (
                    <div className="text-xs font-mono bg-[var(--dv-background-tertiary)] px-3 py-1.5 rounded flex flex-wrap items-center gap-4">
                      <span>Preview ({rec.preview.isExact ? 'EXACT' : 'SAMPLED'}):</span>
                      <span>Evaluated: {rec.preview.evaluatedCount.toLocaleString()}</span>
                      <span className="text-[var(--color-success)]">
                        Passing: {rec.preview.passingCount.toLocaleString()}
                      </span>
                      <span className={rec.preview.failingCount > 0 ? 'text-[var(--color-danger)]' : ''}>
                        Failing: {rec.preview.failingCount.toLocaleString()}
                      </span>
                    </div>
                  ) : null}

                  {isExpanded ? (
                    <div className="pt-2 border-t border-[var(--dv-border-subtle)] text-xs space-y-2">
                      <div>
                        <strong className="text-[var(--dv-text-primary)]">Observed Evidence:</strong>
                        <ul className="list-disc pl-5 text-[var(--dv-text-secondary)] mt-1 space-y-0.5">
                          {rec.evidence.map((e) => (
                            <li key={e}>{e}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-[var(--dv-text-primary)]">Confidence Basis:</strong>
                        <ul className="list-disc pl-5 text-[var(--dv-text-secondary)] mt-1 space-y-0.5">
                          {rec.confidenceReasons.map((cr) => (
                            <li key={cr}>{cr}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-[var(--dv-text-primary)]">Limitations:</strong>
                        <ul className="list-disc pl-5 text-[var(--dv-text-muted)] mt-1 space-y-0.5">
                          {rec.knownLimitations.map((kl) => (
                            <li key={kl}>{kl}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Edit Recommendation Dialog */}
      {editingRec ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingRec.ruleName}`}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-[var(--dv-surface)] border border-[var(--dv-border)] rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-semibold text-[var(--dv-text-primary)]">
              Edit Recommendation ({editingRec.operator})
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-medium">Rule Name</span>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium">Severity</span>
                  <select
                    value={editSeverity}
                    onChange={(e) => setEditSeverity(e.target.value as RuleSeverity)}
                    className="w-full px-2 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                  >
                    <option value="info">info</option>
                    <option value="warning">warning</option>
                    <option value="error">error</option>
                    <option value="critical">critical</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium">Null Policy</span>
                  <select
                    value={editNullPolicy}
                    onChange={(e) => setEditNullPolicy(e.target.value as NullPolicy)}
                    className="w-full px-2 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                  >
                    <option value="fail_on_null">fail_on_null</option>
                    <option value="ignore_null">ignore_null</option>
                    <option value="pass_on_null">pass_on_null</option>
                  </select>
                </label>
              </div>
              {editingRec.operator === 'numeric_range' ? (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-medium">Minimum</span>
                    <input
                      type="number"
                      value={editMin}
                      onChange={(e) => setEditMin(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium">Maximum</span>
                    <input
                      type="number"
                      value={editMax}
                      onChange={(e) => setEditMax(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                    />
                  </label>
                </div>
              ) : null}
              {editingRec.operator === 'regex' ? (
                <label className="block space-y-1">
                  <span className="font-medium">Regex Pattern</span>
                  <input
                    type="text"
                    value={editPattern}
                    onChange={(e) => setEditPattern(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                  />
                </label>
              ) : null}
              {editingRec.operator === 'accepted_values' ? (
                <label className="block space-y-1">
                  <span className="font-medium">Accepted Values (comma-separated)</span>
                  <input
                    type="text"
                    value={editValues}
                    onChange={(e) => setEditValues(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                  />
                </label>
              ) : null}
              {editingRec.operator === 'cross_column_expression' ? (
                <label className="block space-y-1">
                  <span className="font-medium">Expression</span>
                  <input
                    type="text"
                    value={editExpression}
                    onChange={(e) => setEditExpression(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                  />
                </label>
              ) : null}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="secondary" onClick={() => setEditingRec(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={saveEdit}>
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
