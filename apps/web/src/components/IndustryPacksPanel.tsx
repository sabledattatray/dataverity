import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  HelpCircle,
  Info,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  Column,
  DatasetGrain,
  EvaluatedIndustryTemplate,
  FieldMappingSuggestion,
  IndustryId,
  MappingConfidence,
  Profile,
  Rule,
  RuleParams,
  RuleSeverity,
  TemplateCompatibilityStatus,
} from '@dataverity/contracts';
import {
  evaluatePackCompatibility,
  materializeIndustryRules,
  suggestColumnMappings,
  suggestDatasetGrains,
} from '@dataverity/engine';
import { INDUSTRY_PACKS, INDUSTRY_PACK_BY_ID } from '@dataverity/fixtures';
import { Alert, Badge, Button, Status } from '@dataverity/ui';

interface IndustryPacksPanelProps {
  schema: Column[];
  profile: Profile | null;
  existingRules: Rule[];
  selectedIndustry: IndustryId;
  onSelectIndustry: (id: IndustryId) => void;
  confirmedGrain: DatasetGrain | null;
  grainConfirmed: boolean;
  onGrainChange: (grain: DatasetGrain, confirmed: boolean) => void;
  mappings: FieldMappingSuggestion[];
  onMappingsChange: (next: FieldMappingSuggestion[]) => void;
  paramOverrides: Record<string, RuleParams>;
  onParamOverridesChange: (next: Record<string, RuleParams>) => void;
  disabledTemplates: Set<string>;
  onDisabledTemplatesChange: (next: Set<string>) => void;
  mappingsStale: boolean;
  onClearStale: () => void;
  onApplyRules: (nextRules: Rule[], mode: 'append' | 'replace', summaryMsg: string) => void;
}

const CONFIDENCE_BADGE: Record<
  MappingConfidence,
  { label: string; tone: 'success' | 'info' | 'warning' | 'danger'; icon: React.ReactNode }
> = {
  exact_match: { label: 'Exact Match', tone: 'success', icon: <CheckCircle2 className="w-3 h-3" aria-hidden={true} /> },
  strong_candidate: { label: 'Strong Candidate', tone: 'info', icon: <Info className="w-3 h-3" aria-hidden={true} /> },
  possible_candidate: { label: 'Possible Candidate', tone: 'info', icon: <HelpCircle className="w-3 h-3" aria-hidden={true} /> },
  ambiguous: { label: 'Ambiguous', tone: 'warning', icon: <AlertTriangle className="w-3 h-3" aria-hidden={true} /> },
  unmapped: { label: 'Unmapped', tone: 'warning', icon: <HelpCircle className="w-3 h-3" aria-hidden={true} /> },
  incompatible: { label: 'Incompatible', tone: 'danger', icon: <XCircle className="w-3 h-3" aria-hidden={true} /> },
};

const COMPAT_TONE: Record<TemplateCompatibilityStatus, 'success' | 'brand' | 'warning' | 'danger' | 'neutral'> = {
  ready: 'success',
  already_configured: 'brand',
  requires_mapping: 'warning',
  requires_business_configuration: 'warning',
  requires_grain_confirmation: 'warning',
  type_incompatible: 'danger',
  unsupported: 'neutral',
  disabled_by_user: 'neutral',
};

export function IndustryPacksPanel({
  schema,
  profile,
  existingRules,
  selectedIndustry,
  onSelectIndustry,
  confirmedGrain,
  grainConfirmed,
  onGrainChange,
  mappings,
  onMappingsChange,
  paramOverrides,
  onParamOverridesChange,
  disabledTemplates,
  onDisabledTemplatesChange,
  mappingsStale,
  onClearStale,
  onApplyRules,
}: IndustryPacksPanelProps) {
  const [packSearch, setPackSearch] = useState('');
  const [mappingFilter, setMappingFilter] = useState<'all' | 'unmapped' | 'incompatible'>('all');
  const [applyMode, setApplyMode] = useState<'append' | 'replace'>('append');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [applyFeedback, setApplyFeedback] = useState<string | null>(null);
  const [severityOverrides, setSeverityOverrides] = useState<Record<string, RuleSeverity>>({});

  const pack = INDUSTRY_PACK_BY_ID[selectedIndustry];

  const visiblePacks = useMemo(() => {
    const q = packSearch.trim().toLowerCase();
    if (!q) return INDUSTRY_PACKS;
    return INDUSTRY_PACKS.filter(
      (p) =>
        p.industryLabel.toLowerCase().includes(q) ||
        p.datasetCategory.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [packSearch]);

  const grainSuggestions = useMemo(
    () => suggestDatasetGrains({ pack, schema, ...(profile ? { profile } : {}) }),
    [pack, schema, profile]
  );

  const runAutoMap = () => {
    const next = suggestColumnMappings({
      fields: pack.fields,
      schema,
      ...(profile ? { profile } : {}),
    });
    onMappingsChange(next);
    onClearStale();
    setApplyFeedback(null);
  };

  const clearMappings = () => {
    onMappingsChange(
      pack.fields.map((f) => ({
        fieldKey: f.key,
        fieldLabel: f.label,
        required: f.required,
        expectedTypes: f.expectedTypes,
        suggestedColumn: null,
        observedType: null,
        confidence: 'unmapped',
        reason: 'Cleared by user.',
        alternativeColumns: schema.map((c) => c.name),
        requiresConfirmation: f.required,
        confirmed: false,
      }))
    );
    onClearStale();
  };

  const updateFieldMapping = (fieldKey: string, columnName: string) => {
    const col = schema.find((c) => c.name === columnName) ?? null;
    const fieldDef = pack.fields.find((f) => f.key === fieldKey);
    const compatible =
      col && fieldDef
        ? fieldDef.expectedTypes.includes(col.logicalType) ||
          (fieldDef.expectedTypes.includes('decimal') && col.logicalType === 'integer')
        : false;

    onMappingsChange(
      mappings.map((m) =>
        m.fieldKey === fieldKey
          ? {
              ...m,
              suggestedColumn: col ? col.name : null,
              observedType: col ? col.logicalType : null,
              confidence: !col ? 'unmapped' : compatible ? 'strong_candidate' : 'incompatible',
              reason: !col
                ? 'Unmapped by user.'
                : compatible
                  ? `Manually mapped to "${col.name}".`
                  : `Type "${col.logicalType}" incompatible with [${m.expectedTypes.join(', ')}].`,
              requiresConfirmation: false,
              confirmed: Boolean(col && compatible),
            }
          : m
      )
    );
    onClearStale();
  };

  const toggleConfirmMapping = (fieldKey: string, checked: boolean) => {
    onMappingsChange(
      mappings.map((m) => (m.fieldKey === fieldKey ? { ...m, confirmed: checked } : m))
    );
  };

  const evaluatedTemplates: EvaluatedIndustryTemplate[] = useMemo(
    () =>
      evaluatePackCompatibility({
        pack,
        mappings,
        confirmedGrain,
        grainConfirmed,
        configuredParamsByTemplate: paramOverrides,
        disabledTemplateIds: disabledTemplates,
        existingRules,
        schema,
      }),
    [pack, mappings, confirmedGrain, grainConfirmed, paramOverrides, disabledTemplates, existingRules, schema]
  );

  const mappingSummary = useMemo(() => {
    let required = 0;
    let mapped = 0;
    let ambiguous = 0;
    let incompatible = 0;
    for (const m of mappings) {
      if (m.required) required++;
      if (m.suggestedColumn && m.confidence !== 'incompatible') mapped++;
      if (m.confidence === 'ambiguous') ambiguous++;
      if (m.confidence === 'incompatible') incompatible++;
    }
    return { total: mappings.length, required, mapped, ambiguous, incompatible };
  }, [mappings]);

  const filteredMappings = useMemo(() => {
    if (mappingFilter === 'unmapped') return mappings.filter((m) => !m.suggestedColumn || m.confidence === 'ambiguous');
    if (mappingFilter === 'incompatible') return mappings.filter((m) => m.confidence === 'incompatible');
    return mappings;
  }, [mappings, mappingFilter]);

  const readyCount = evaluatedTemplates.filter((e) => e.status === 'ready').length;

  const handleApplyPack = () => {
    if (applyMode === 'replace' && !confirmReplace) return;
    const { nextRules, addedCount, skippedDuplicates } = materializeIndustryRules({
      evaluatedTemplates,
      existingRules,
      mode: applyMode,
      severityOverrides,
    });
    const msg =
      applyMode === 'replace'
        ? `Replaced active pack with ${addedCount} ${pack.industryLabel} rule(s).`
        : `Appended ${addedCount} ${pack.industryLabel} rule(s) (${skippedDuplicates} duplicate(s) skipped).`;
    setApplyFeedback(msg);
    onApplyRules(nextRules, applyMode, msg);
    setConfirmReplace(false);
  };

  const editingTemplate = evaluatedTemplates.find((e) => e.template.templateId === editingTemplateId) ?? null;

  return (
    <div className="space-y-6" aria-label="Industry Rule Packs & Smart Mapping">
      {/* Step 1-2: Industry Library Selector */}
      <div className="rounded-lg border border-[var(--dv-border)] bg-[var(--dv-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--dv-primary)]" aria-hidden={true} />
              <h2 className="text-base font-semibold text-[var(--dv-text-primary)]">
                1. Industry Rule Pack Library (6 Industries · Reusable Templates)
              </h2>
            </div>
            <p className="text-xs text-[var(--dv-text-secondary)]">
              Select an industry template library, confirm dataset grain, review smart column mappings, and configure business bounds before generating executable rules.
            </p>
          </div>
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--dv-text-muted)]" aria-hidden={true} />
            <input
              type="search"
              aria-label="Search industry packs"
              placeholder="Filter industries..."
              value={packSearch}
              onChange={(e) => setPackSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visiblePacks.map((p) => {
            const active = p.industry === selectedIndustry;
            return (
              <button
                key={p.packId}
                type="button"
                onClick={() => {
                  onSelectIndustry(p.industry);
                  setApplyFeedback(null);
                }}
                aria-pressed={active}
                className={`text-left rounded-lg border p-3.5 space-y-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--dv-primary)] bg-[var(--dv-surface-brand)]'
                    : 'border-[var(--dv-border-subtle)] bg-[var(--dv-surface)] hover:bg-[var(--dv-surface-hover)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--dv-text-primary)]">{p.industryLabel}</span>
                  <Badge tone={active ? 'brand' : 'neutral'}>{p.templates.length} templates</Badge>
                </div>
                <div className="text-[11px] font-medium text-[var(--dv-primary)]">{p.datasetCategory}</div>
                <p className="text-xs text-[var(--dv-text-secondary)] line-clamp-2">{p.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {mappingsStale ? (
        <Alert tone="warning" title="Dataset Changed — Remap Required">
          The active dataset or schema changed since these column mappings were generated. Click{' '}
          <strong>Auto-Map Suggestions</strong> below to remap against the current dataset.
        </Alert>
      ) : null}

      {/* Step 3: Dataset Grain Confirmation */}
      <div className="rounded-lg border border-[var(--dv-border)] bg-[var(--dv-surface)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--dv-primary)]" aria-hidden={true} />
            <h3 className="text-sm font-semibold text-[var(--dv-text-primary)]">
              2. Confirm Dataset Grain ({pack.industryLabel})
            </h3>
          </div>
          <Status tone={grainConfirmed ? 'success' : 'warning'} label={grainConfirmed ? 'Grain Confirmed' : 'Confirmation Required'} />
        </div>
        <p className="text-xs text-[var(--dv-text-secondary)]">
          Dataset grain determines which uniqueness rules apply (for example, Order ID uniqueness applies to one-row-per-order headers, not multi-line items or shipment events).
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Dataset grain"
            value={confirmedGrain ?? pack.defaultGrain}
            onChange={(e) => onGrainChange(e.target.value as DatasetGrain, grainConfirmed)}
            className="px-3 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
          >
            {grainSuggestions.map((g) => (
              <option key={g.grain} value={g.grain}>
                {g.label}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={grainConfirmed}
              onChange={(e) =>
                onGrainChange(confirmedGrain ?? pack.defaultGrain, e.target.checked)
              }
            />
            <span>I confirm this dataset matches the selected business grain</span>
          </label>
        </div>
      </div>

      {/* Step 4: Smart Column Mapping Table */}
      <div className="rounded-lg border border-[var(--dv-border)] bg-[var(--dv-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--dv-text-primary)]">
              3. Smart Column Mapping ({mappingSummary.mapped}/{mappingSummary.total} mapped · {mappingSummary.ambiguous} ambiguous · {mappingSummary.incompatible} incompatible)
            </h3>
            <p className="text-xs text-[var(--dv-text-secondary)]">
              Aliases are candidate suggestions only—confirm semantic equivalence (e.g. Sanctioned Amount vs Principal) before applying rules.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter mapped fields"
              value={mappingFilter}
              onChange={(e) => setMappingFilter(e.target.value as 'all' | 'unmapped' | 'incompatible')}
              className="px-2.5 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
            >
              <option value="all">All fields ({mappings.length})</option>
              <option value="unmapped">Unmapped / Ambiguous</option>
              <option value="incompatible">Incompatible only</option>
            </select>
            <Button size="sm" onClick={runAutoMap}>
              <Sparkles className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Auto-Map Suggestions</span>
            </Button>
            <Button size="sm" variant="secondary" onClick={clearMappings}>
              Clear
            </Button>
            <Button size="sm" variant="ghost" onClick={runAutoMap}>
              <RefreshCw className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto border border-[var(--dv-border-subtle)] rounded-md">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--dv-background-tertiary)] border-b border-[var(--dv-border)]">
              <tr>
                <th className="px-3 py-2">Business Field</th>
                <th className="px-3 py-2">Expected Type</th>
                <th className="px-3 py-2">Dataset Column</th>
                <th className="px-3 py-2">Observed Type</th>
                <th className="px-3 py-2">Confidence</th>
                <th className="px-3 py-2">Confirmed</th>
              </tr>
            </thead>
            <tbody>
              {filteredMappings.map((m) => {
                const badge = CONFIDENCE_BADGE[m.confidence];
                return (
                  <tr key={m.fieldKey} className="border-t border-[var(--dv-border-subtle)]">
                    <td className="px-3 py-2">
                      <div className="font-medium text-[var(--dv-text-primary)]">
                        {m.fieldLabel}{' '}
                        {m.required ? (
                          <span className="text-[var(--color-danger)] font-semibold">*</span>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-[var(--dv-text-muted)]">{m.reason}</div>
                    </td>
                    <td className="px-3 py-2 font-mono">{m.expectedTypes.join(' | ')}</td>
                    <td className="px-3 py-2">
                      <select
                        aria-label={`Map ${m.fieldLabel}`}
                        value={m.suggestedColumn ?? ''}
                        onChange={(e) => updateFieldMapping(m.fieldKey, e.target.value)}
                        className="px-2 py-1 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)] text-xs min-w-[150px]"
                      >
                        <option value="">— Unmapped —</option>
                        {schema.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name} ({c.logicalType})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 font-mono">{m.observedType ?? '—'}</td>
                    <td className="px-3 py-2">
                      <Status tone={badge.tone} label={badge.label} />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Confirm mapping for ${m.fieldLabel}`}
                        disabled={!m.suggestedColumn || m.confidence === 'incompatible'}
                        checked={m.confirmed}
                        onChange={(e) => toggleConfirmMapping(m.fieldKey, e.target.checked)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Step 5-8: Template Compatibility, Business Configuration & Apply */}
      <div className="rounded-lg border border-[var(--dv-border)] bg-[var(--dv-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--dv-text-primary)]">
              4. Template Compatibility Preview &amp; Apply ({readyCount} ready of {evaluatedTemplates.length} templates)
            </h3>
            <p className="text-xs text-[var(--dv-text-secondary)]">
              Only ready templates are converted into executable rules. Unresolved or workflow-only templates are preserved transparently with reasons.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Apply mode"
              value={applyMode}
              onChange={(e) => {
                setApplyMode(e.target.value as 'append' | 'replace');
                setConfirmReplace(false);
              }}
              className="px-2.5 py-1.5 text-xs rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
            >
              <option value="append">Append to active pack (default)</option>
              <option value="replace">Replace active pack</option>
            </select>
            {applyMode === 'replace' ? (
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--color-danger)]">
                <input
                  type="checkbox"
                  checked={confirmReplace}
                  onChange={(e) => setConfirmReplace(e.target.checked)}
                />
                <span>Confirm replace</span>
              </label>
            ) : null}
            <Button
              size="sm"
              disabled={readyCount === 0 || (applyMode === 'replace' && !confirmReplace)}
              onClick={handleApplyPack}
            >
              Apply Ready Rules ({readyCount})
            </Button>
          </div>
        </div>

        {applyFeedback ? (
          <Alert tone="success" title="Industry Rules Applied">
            {applyFeedback} Switch to <strong>Rules &amp; Quality Score</strong> to run validation.
          </Alert>
        ) : null}

        <div className="space-y-2">
          {evaluatedTemplates.map((item) => {
            const t = item.template;
            const isDisabled = disabledTemplates.has(t.templateId);
            return (
              <div
                key={t.templateId}
                className="rounded border border-[var(--dv-border-subtle)] p-3 flex flex-wrap items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--dv-text-primary)]">{t.displayName}</span>
                    <Badge tone="neutral">{t.operator}</Badge>
                    <Badge tone="brand">{t.dimension}</Badge>
                    <Badge tone={COMPAT_TONE[item.status]}>{item.status}</Badge>
                  </div>
                  <p className="text-[var(--dv-text-secondary)]">{item.reason}</p>
                  <p className="text-[11px] text-[var(--dv-text-muted)]">
                    Assumption: {t.businessAssumptions.join(' ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {t.templateKind === 'executable_rule' ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingTemplateId(t.templateId)}
                      >
                        Configure
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          const next = new Set(disabledTemplates);
                          if (isDisabled) next.delete(t.templateId);
                          else next.add(t.templateId);
                          onDisabledTemplatesChange(next);
                        }}
                      >
                        {isDisabled ? 'Enable' : 'Disable'}
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Configure Template Parameters Dialog */}
      {editingTemplate ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Configure ${editingTemplate.template.displayName}`}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-[var(--dv-surface)] border border-[var(--dv-border)] rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
            <h3 className="text-sm font-semibold text-[var(--dv-text-primary)]">
              Configure {editingTemplate.template.displayName}
            </h3>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-medium">Severity</span>
                <select
                  value={severityOverrides[editingTemplate.template.templateId] ?? editingTemplate.template.suggestedSeverity}
                  onChange={(e) =>
                    setSeverityOverrides((prev) => ({
                      ...prev,
                      [editingTemplate.template.templateId]: e.target.value as RuleSeverity,
                    }))
                  }
                  className="w-full px-2 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                >
                  <option value="info">info</option>
                  <option value="warning">warning</option>
                  <option value="error">error</option>
                  <option value="critical">critical</option>
                </select>
              </label>
              {editingTemplate.template.operator === 'numeric_range' ? (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-medium">Minimum</span>
                    <input
                      type="number"
                      value={editingTemplate.resolvedParams.min ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? undefined : Number(e.target.value);
                        onParamOverridesChange({
                          ...paramOverrides,
                          [editingTemplate.template.templateId]: {
                            ...editingTemplate.resolvedParams,
                            min: val,
                          },
                        });
                      }}
                      className="w-full px-2 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-medium">Maximum</span>
                    <input
                      type="number"
                      value={editingTemplate.resolvedParams.max ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? undefined : Number(e.target.value);
                        onParamOverridesChange({
                          ...paramOverrides,
                          [editingTemplate.template.templateId]: {
                            ...editingTemplate.resolvedParams,
                            max: val,
                          },
                        });
                      }}
                      className="w-full px-2 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                    />
                  </label>
                </div>
              ) : null}
              {editingTemplate.template.operator === 'accepted_values' ? (
                <label className="block space-y-1">
                  <span className="font-medium">Allowed Values (comma-separated)</span>
                  <input
                    type="text"
                    value={(editingTemplate.resolvedParams.values ?? []).join(', ')}
                    onChange={(e) => {
                      const vals = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                      onParamOverridesChange({
                        ...paramOverrides,
                        [editingTemplate.template.templateId]: {
                          ...editingTemplate.resolvedParams,
                          values: vals,
                        },
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)]"
                  />
                </label>
              ) : null}
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" onClick={() => setEditingTemplateId(null)}>
                Done
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
