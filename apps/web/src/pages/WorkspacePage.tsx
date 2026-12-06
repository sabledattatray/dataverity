import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileSpreadsheet, Play, RotateCcw, Upload, XCircle } from 'lucide-react';
import { detectFormat, type ParsedTable } from '@dataverity/connectors';
import {
  createSignedManifest,
  verifyAndParseManifest,
  type Column,
  type DatasetGrain,
  type FieldMappingSuggestion,
  type FileFormat,
  type IndustryId,
  type LogicalType,
  type Profile,
  type ProjectMetadata,
  type QualityScorecard,
  type ReconcileConfig,
  type ReconcileResult,
  type RecommendationRunResult,
  type Rule,
  type RulePack,
  type RuleParams,
  type RunSnapshot,
  type SchemaBaseline,
  type SchemaDiffResult,
} from '@dataverity/contracts';
import {
  computeNonBlankCompleteness,
  formatQualityScore,
  serializeRowsToCsv,
  suggestColumnMappings,
} from '@dataverity/engine';
import { INDUSTRY_PACK_BY_ID, RETAIL_ORDERS_FIXTURE } from '@dataverity/fixtures';
import {
  EMPTY_CUSTOM_PACK,
  selectDefaultRulePackForSchema,
} from '../utils/rulePackHelpers.js';
import { Alert, Badge, BarChart, Button, DataGrid, ErrorBoundary, MetricCard, Status } from '@dataverity/ui';
import { IndustryPacksPanel } from '../components/IndustryPacksPanel.js';
import { ReconciliationPanel } from '../components/ReconciliationPanel.js';
import { RecommendationsPanel } from '../components/RecommendationsPanel.js';
import { ReportsPanel } from '../components/ReportsPanel.js';
import { RulesAndScorecardPanel } from '../components/RulesAndScorecardPanel.js';
import { SchemaContractPanel } from '../components/SchemaContractPanel.js';
import { deleteProject, listProjects, saveProject } from '../storage/idb.js';
import { deleteProjectFromOpfs, isOpfsSupported, saveRawFileToOpfs } from '../storage/opfs.js';
import { WorkerJobCoordinator, type WorkerOperation } from '../workers/workerClient.js';

type Stage = 'empty' | 'preview' | 'analyzed';

const LOGICAL_TYPES: LogicalType[] = [
  'string',
  'integer',
  'decimal',
  'boolean',
  'date',
  'datetime',
];

export function WorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [stage, setStage] = useState<Stage>('empty');
  const [datasetName, setDatasetName] = useState('');
  const [isDemo, setIsDemo] = useState(false);
  const [trimWhitespace, setTrimWhitespace] = useState(false);
  const [parsed, setParsed] = useState<ParsedTable | null>(null);
  const [schemaOverrides, setSchemaOverrides] = useState<Column[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rulePack, setRulePack] = useState<RulePack>(() => structuredClone(EMPTY_CUSTOM_PACK));
  const [validationState, setValidationState] = useState<
    'not_assessed' | 'running' | 'completed' | 'stale' | 'failed'
  >('not_assessed');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [datasetChangeNotice, setDatasetChangeNotice] = useState<string | null>(null);
  const [runSnapshot, setRunSnapshot] = useState<RunSnapshot | null>(null);
  const [scorecard, setScorecard] = useState<QualityScorecard | null>(null);
  const [reconcileResult, setReconcileResult] = useState<ReconcileResult | null>(null);
  const [schemaBaseline, setSchemaBaseline] = useState<SchemaBaseline | null>(null);
  const [schemaDiff, setSchemaDiff] = useState<SchemaDiffResult | null>(null);
  const [projects, setProjects] = useState<ProjectMetadata[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectMetadata | null>(null);
  const [activeTab, setActiveTab] = useState<
    'profile' | 'industry' | 'recommendations' | 'rules' | 'reconcile' | 'schema' | 'reports' | 'explorer'
  >('profile');
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryId>('banking_nbfc');
  const [confirmedGrain, setConfirmedGrain] = useState<DatasetGrain | null>('one_row_per_loan');
  const [grainConfirmed, setGrainConfirmed] = useState(false);
  const [industryMappings, setIndustryMappings] = useState<FieldMappingSuggestion[]>([]);
  const [industryParamOverrides, setIndustryParamOverrides] = useState<Record<string, RuleParams>>({});
  const [disabledIndustryTemplates, setDisabledIndustryTemplates] = useState<Set<string>>(() => new Set());
  const [industryMappingsStale, setIndustryMappingsStale] = useState(false);
  const [recommendationResult, setRecommendationResult] = useState<RecommendationRunResult | null>(null);
  const [recommendationState, setRecommendationState] = useState<
    'idle' | 'running' | 'completed' | 'stale' | 'failed'
  >('idle');
  const [recommendationError, setRecommendationError] = useState<string | null>(null);
  const recommendationRevisionRef = useRef(0);
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null);
  const [showIdFreqTable, setShowIdFreqTable] = useState(false);
  const [selectedRow, setSelectedRow] = useState<{ index: number; row: string[] } | null>(null);

  const [busyPhase, setBusyPhase] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rawTextCache, setRawTextCache] = useState<string | null>(null);
  const [allowFormulasOnExport, setAllowFormulasOnExport] = useState(false);
  const [persistOpfs, setPersistOpfs] = useState(false);
  const [profilingSampleLimit, setProfilingSampleLimit] = useState<number | 'exact'>(100_000);
  const opfsSupported = useMemo(() => isOpfsSupported(), []);

  const coordinatorRef = useRef<WorkerJobCoordinator | null>(null);
  const validationRevisionRef = useRef(0);

  useEffect(() => {
    if (!busyPhase) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      setElapsedMs(Math.round(performance.now() - start));
    }, 100);
    return () => window.clearInterval(id);
  }, [busyPhase]);

  useEffect(() => {
    void listProjects().then((list) => {
      setProjects(list);
      if (list[0]) setActiveProject(list[0]);
    });
  }, []);

  const getCoordinator = useCallback(() => {
    if (!coordinatorRef.current) {
      coordinatorRef.current = new WorkerJobCoordinator(
        () =>
          new Worker(new URL('../workers/analytics.worker.ts', import.meta.url), {
            type: 'module',
          })
      );
    }
    return coordinatorRef.current;
  }, []);

  useEffect(() => {
    return () => {
      coordinatorRef.current?.terminate();
      coordinatorRef.current = null;
    };
  }, []);

  const runWorkerJob = useCallback(
    async <T,>(
      operation: WorkerOperation,
      config: Record<string, unknown>,
      transfer?: Transferable[]
    ): Promise<T> => {
      try {
        return await getCoordinator().runJob<T>(operation, config, {
          ...(transfer ? { transfer } : {}),
          onProgress: (phase) => setBusyPhase(phase),
        });
      } finally {
        setBusyPhase(null);
      }
    },
    [getCoordinator]
  );

  const cancelActiveJob = () => {
    coordinatorRef.current?.cancelActiveJob();
    setBusyPhase(null);
  };

  const ingestText = useCallback(
    async (
      name: string,
      text: string,
      format: Extract<FileFormat, 'csv' | 'tsv' | 'json' | 'ndjson'>,
      syntheticDemo: boolean
    ) => {
      setErrorMsg(null);
      setBusyPhase(`Parsing ${format.toUpperCase()} locally...`);
      try {
        const table = await runWorkerJob<ParsedTable>('INGEST', {
          format,
          rawText: text,
          importConfig: { format, trimWhitespace },
        });
        setRawTextCache(format === 'csv' || format === 'tsv' ? text : null);
        setDatasetName(name);
        setIsDemo(syntheticDemo);
        setParsed(table);
        setSchemaOverrides(table.schema);
        setProfile(null);
        setRunSnapshot(null);
        setScorecard(null);
        setValidationError(null);
        setValidationState('not_assessed');
        validationRevisionRef.current += 1;
        recommendationRevisionRef.current += 1;
        setRecommendationResult((prev) =>
          prev
            ? {
                ...prev,
                recommendations: prev.recommendations.map((r) => ({ ...r, status: 'stale' as const })),
              }
            : null
        );
        setRecommendationState((prev) => (prev === 'idle' ? 'idle' : 'stale'));
        setRecommendationError(null);
        setIndustryMappings((prev) => {
          if (prev.length > 0) setIndustryMappingsStale(true);
          return [];
        });
        setGrainConfirmed(false);
        setRulePack((prev) => {
          if (prev.rules.length > 0) {
            setDatasetChangeNotice(
              `Retained ${prev.rules.length} existing rule(s) from your session and revalidated compatibility against "${name}".`,
            );
            return prev;
          }
          setDatasetChangeNotice(null);
          return selectDefaultRulePackForSchema(table.schema);
        });
        setSelectedRow(null);
        setStage('preview');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to parse dataset.');
      }
    },
    [runWorkerJob, trimWhitespace]
  );

  const loadDemo = useCallback(async () => {
    await ingestText(
      RETAIL_ORDERS_FIXTURE.name,
      RETAIL_ORDERS_FIXTURE.csvContent,
      'csv',
      true
    );
  }, [ingestText]);

  useEffect(() => {
    if (searchParams.get('demo') === 'retail-orders' && stage === 'empty' && !busyPhase) {
      const id = window.setTimeout(() => {
        void loadDemo();
      }, 0);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [searchParams, stage, busyPhase, loadDemo]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const headerSlice = new Uint8Array(await file.slice(0, 512).arrayBuffer());
      const format = detectFormat(file.name, headerSlice);
      if (format === 'xlsx' || format === 'parquet') {
        setBusyPhase(`Parsing ${format.toUpperCase()} locally...`);
        const buffer = await file.arrayBuffer();
        const table = await runWorkerJob<ParsedTable>(
          'INGEST',
          { format, bytes: buffer },
          [buffer]
        );
        setRawTextCache(null);
        setDatasetName(file.name);
        setIsDemo(false);
        setParsed(table);
        setSchemaOverrides(table.schema);
        setProfile(null);
        setRunSnapshot(null);
        setScorecard(null);
        setValidationError(null);
        setValidationState('not_assessed');
        validationRevisionRef.current += 1;
        recommendationRevisionRef.current += 1;
        setRecommendationResult((prev) =>
          prev
            ? {
                ...prev,
                recommendations: prev.recommendations.map((r) => ({ ...r, status: 'stale' as const })),
              }
            : null
        );
        setRecommendationState((prev) => (prev === 'idle' ? 'idle' : 'stale'));
        setRecommendationError(null);
        setIndustryMappings((prev) => {
          if (prev.length > 0) setIndustryMappingsStale(true);
          return [];
        });
        setGrainConfirmed(false);
        setRulePack((prev) => {
          if (prev.rules.length > 0) {
            setDatasetChangeNotice(
              `Retained ${prev.rules.length} existing rule(s) from your session and revalidated compatibility against "${file.name}".`,
            );
            return prev;
          }
          setDatasetChangeNotice(null);
          return selectDefaultRulePackForSchema(table.schema);
        });
        setSelectedRow(null);
        setStage('preview');
        return;
      }
      const text = await file.text();
      await ingestText(file.name, text, format, false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid or unsupported file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleTypeOverride = (colId: string, nextType: LogicalType) => {
    validationRevisionRef.current += 1;
    recommendationRevisionRef.current += 1;
    setSchemaOverrides((prev) =>
      prev.map((c) => (c.id === colId ? { ...c, logicalType: nextType } : c))
    );
    if (runSnapshot || scorecard) {
      setValidationState('stale');
    }
    if (recommendationResult) {
      setRecommendationState('stale');
    }
  };

  const runProfile = async (overrideLimit?: number | 'exact') => {
    if (!parsed) return;
    const chosen = overrideLimit ?? profilingSampleLimit;
    const effectiveLimit = chosen === 'exact' ? parsed.rows.length : chosen;
    const requestedMode = chosen === 'exact' ? 'exact' : 'sampled';
    const effectiveMode = parsed.rows.length <= effectiveLimit ? 'exact' : 'sampled';
    setErrorMsg(null);
    setBusyPhase(`Running ${effectiveMode} profiler in Web Worker...`);
    try {
      const res = await runWorkerJob<Profile>('PROFILE', {
        datasetId: isDemo ? RETAIL_ORDERS_FIXTURE.id : `local_${Date.now()}`,
        schema: schemaOverrides,
        rows: parsed.rows,
        acceptedCount: parsed.acceptedCount,
        rejectedCount: parsed.rejectedCount,
        sampleLimit: effectiveLimit,
        profilingMode: requestedMode,
      });
      setProfile(res);
      setSelectedColumnId(res.columns[0]?.columnId ?? null);
      setStage('analyzed');
      setActiveTab('profile');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Profiling failed.');
    }
  };

  const handleReIngestWithTrim = async (nextTrim: boolean) => {
    setTrimWhitespace(nextTrim);
    if (!rawTextCache || !parsed) return;
    setBusyPhase('Re-parsing with updated whitespace setting...');
    try {
      const table = await runWorkerJob<ParsedTable>('INGEST', {
        rawText: rawTextCache,
        importConfig: { format: 'csv', trimWhitespace: nextTrim },
      });
      setParsed(table);
      setSchemaOverrides(table.schema);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Re-parse failed.');
    }
  };

  const handleExportCsv = () => {
    if (!parsed) return;
    const csv = serializeRowsToCsv(
      schemaOverrides.map((c) => c.name),
      parsed.rows,
      { allowFormulas: allowFormulasOnExport }
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${datasetName.replace(/\.[^.]+$/, '') || 'dataverity_export'}_clean.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRulePackChange = useCallback(
    (nextPack: RulePack) => {
      validationRevisionRef.current += 1;
      if (validationState === 'running') {
        coordinatorRef.current?.cancelActiveJob();
      }
      setRulePack(nextPack);
      setValidationError(null);
      if (
        runSnapshot !== null ||
        scorecard !== null ||
        validationState === 'completed' ||
        validationState === 'failed' ||
        validationState === 'running'
      ) {
        setValidationState('stale');
      }
    },
    [runSnapshot, scorecard, validationState],
  );

  const handleResetRulePackToDefault = useCallback(() => {
    validationRevisionRef.current += 1;
    setRulePack(selectDefaultRulePackForSchema(schemaOverrides));
    setRunSnapshot(null);
    setScorecard(null);
    setValidationError(null);
    setValidationState('not_assessed');
    setDatasetChangeNotice(null);
  }, [schemaOverrides]);

  const handleRunRulePack = async (pack: RulePack) => {
    if (!parsed || !profile) return;
    const jobRevision = validationRevisionRef.current;
    const jobFingerprint = parsed.fingerprint;
    setErrorMsg(null);
    setValidationError(null);
    setValidationState('running');
    setBusyPhase('Evaluating rules in Web Worker...');
    try {
      const res = await runWorkerJob<{ run: RunSnapshot; scorecard: QualityScorecard }>(
        'RUN_RULES',
        {
          datasetId: profile.datasetId,
          datasetFingerprint: jobFingerprint,
          schema: schemaOverrides,
          rows: parsed.rows,
          rulePack: pack,
          profile,
        }
      );
      if (validationRevisionRef.current !== jobRevision) {
        return;
      }
      setRunSnapshot(res.run);
      setScorecard(res.scorecard);
      setValidationState('completed');
    } catch (err) {
      if (validationRevisionRef.current !== jobRevision) {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Rule execution failed.';
      setErrorMsg(msg);
      setValidationError(msg);
      setValidationState('failed');
    }
  };

  const handleDiscoverRules = async () => {
    if (!parsed || !profile) return;
    const jobRevision = ++recommendationRevisionRef.current;
    setRecommendationError(null);
    setRecommendationState('running');
    setBusyPhase('Analyzing schema & distributions for rule recommendations...');
    try {
      const res = await runWorkerJob<RecommendationRunResult>('RECOMMEND_RULES', {
        datasetId: profile.datasetId,
        datasetFingerprint: parsed.fingerprint,
        schema: schemaOverrides,
        profile,
        rows: parsed.rows,
        existingRules: rulePack.rules,
      });
      if (recommendationRevisionRef.current !== jobRevision) return;
      setRecommendationResult(res);
      setRecommendationState('completed');
    } catch (err) {
      if (recommendationRevisionRef.current !== jobRevision) return;
      const msg = err instanceof Error ? err.message : 'Rule recommendation failed.';
      setRecommendationError(msg);
      setRecommendationState(msg.toLowerCase().includes('cancel') ? 'idle' : 'failed');
    }
  };

  const handleCancelDiscovery = () => {
    recommendationRevisionRef.current += 1;
    coordinatorRef.current?.cancelActiveJob();
    setBusyPhase(null);
    setRecommendationState(recommendationResult ? 'completed' : 'idle');
  };

  const handleAddApprovedRules = useCallback(
    (approved: Rule[]) => {
      if (approved.length === 0) return;
      setRulePack((prev) => {
        const existingSignatures = new Set(
          prev.rules.map((r) => `${r.operator}::${[...r.columns].sort().join(',')}::${JSON.stringify(r.params)}`)
        );
        const deduped = approved.filter((r) => {
          const sig = `${r.operator}::${[...r.columns].sort().join(',')}::${JSON.stringify(r.params)}`;
          if (existingSignatures.has(sig)) return false;
          existingSignatures.add(sig);
          return true;
        });
        if (deduped.length === 0) return prev;
        return {
          ...prev,
          rules: [...prev.rules, ...deduped],
        };
      });
      validationRevisionRef.current += 1;
      if (runSnapshot || scorecard) {
        setValidationState('stale');
      }
    },
    [runSnapshot, scorecard]
  );

  const handleRunReconcile = async (targetTable: ParsedTable, config: ReconcileConfig) => {
    if (!parsed) return;
    setErrorMsg(null);
    setBusyPhase('Reconciling datasets in Web Worker...');
    try {
      const res = await runWorkerJob<ReconcileResult>('RECONCILE', {
        sourceFingerprint: parsed.fingerprint,
        targetFingerprint: targetTable.fingerprint,
        sourceSchema: schemaOverrides,
        targetSchema: targetTable.schema,
        sourceRows: parsed.rows,
        targetRows: targetTable.rows,
        reconcileConfig: config,
      });
      setReconcileResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Reconciliation failed.');
    }
  };

  const handleSaveCurrentProject = async () => {
    const now = new Date().toISOString();
    const proj: ProjectMetadata = activeProject
      ? { ...activeProject, updatedAt: now }
      : {
          id: `proj_${Date.now()}`,
          name: datasetName || 'Untitled Project',
          description: 'Local DataVerity project',
          createdAt: now,
          updatedAt: now,
          archived: false,
          datasetIds: profile ? [profile.datasetId] : [],
        };
    await saveProject(proj);
    if (persistOpfs && rawTextCache && datasetName) {
      await saveRawFileToOpfs(proj.id, datasetName, rawTextCache);
    }
    setActiveProject(proj);
    setProjects(await listProjects());
  };

  const handleExportManifest = async () => {
    const now = new Date().toISOString();
    const proj: ProjectMetadata = activeProject ?? {
      id: `proj_${Date.now()}`,
      name: datasetName || 'DataVerity Project',
      description: '',
      createdAt: now,
      updatedAt: now,
      archived: false,
      datasetIds: [],
    };
    const manifest = await createSignedManifest({
      schemaVersion: '1.0.0',
      exportedAt: now,
      project: proj,
      datasets: [],
      profiles: profile ? [profile] : [],
      rulePacks: rulePack.rules.length > 0 ? [rulePack] : [],
      runs: runSnapshot ? [runSnapshot] : [],
      reconciliations: reconcileResult ? [reconcileResult] : [],
      schemaBaselines: schemaBaseline ? [schemaBaseline] : [],
    });
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.name.replace(/\s+/g, '_')}.dataverity.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportManifest = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const manifest = await verifyAndParseManifest(await file.text());
      await saveProject(manifest.payload.project);
      setActiveProject(manifest.payload.project);
      setProjects(await listProjects());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to import project manifest.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDeleteActiveProject = async () => {
    if (!activeProject) return;
    await deleteProject(activeProject.id);
    await deleteProjectFromOpfs(activeProject.id);
    const remaining = await listProjects();
    setProjects(remaining);
    setActiveProject(remaining[0] ?? null);
  };

  const resetWorkspace = () => {
    validationRevisionRef.current += 1;
    coordinatorRef.current?.terminate();
    setStage('empty');
    setParsed(null);
    setProfile(null);
    setRunSnapshot(null);
    setScorecard(null);
    setValidationError(null);
    setValidationState('not_assessed');
    setDatasetChangeNotice(null);
    setReconcileResult(null);
    setSchemaBaseline(null);
    setSchemaDiff(null);
    setRawTextCache(null);
    setErrorMsg(null);
    setSelectedRow(null);
    if (searchParams.has('demo')) {
      setSearchParams({});
    }
  };

  const selectedColProfile = useMemo(
    () => profile?.columns.find((c) => c.columnId === selectedColumnId) ?? null,
    [profile, selectedColumnId]
  );

  return (
    <ErrorBoundary fallbackTitle="Workspace encountered an unexpected error">
      <div className="w-full lg:w-[95vw] max-w-[1680px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border-subtle)] pb-4">
          <div>
            <h1 className="text-2xl font-bold">Local Workbench</h1>
            <p className="text-xs text-[var(--color-text-muted)]">
              Ephemeral browser-local session — raw data is not transmitted or saved across reloads.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--color-text-muted)]">
              Projects ({projects.length}): {activeProject ? activeProject.name : 'None'}
            </span>
            {opfsSupported ? (
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={persistOpfs}
                  onChange={(e) => setPersistOpfs(e.target.checked)}
                />
                <span>Opt-in OPFS</span>
              </label>
            ) : null}
            <Button variant="secondary" size="sm" onClick={() => void handleSaveCurrentProject()}>
              Save Project
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void handleExportManifest()}>
              Export Bundle
            </Button>
            <label className="px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] cursor-pointer hover:bg-[var(--color-bg-muted)]">
              Import Bundle
              <input
                type="file"
                accept=".json"
                onChange={(e) => void handleImportManifest(e)}
                className="sr-only"
              />
            </label>
            {activeProject ? (
              <Button variant="danger" size="sm" onClick={() => void handleDeleteActiveProject()}>
                Delete Project
              </Button>
            ) : null}
            {isDemo && stage !== 'empty' ? (
              <Status tone="warning" label="Synthetic Demo Data" />
            ) : null}
            {stage !== 'empty' ? (
              <Button variant="secondary" size="sm" onClick={resetWorkspace}>
                <RotateCcw className="w-3.5 h-3.5" aria-hidden={true} />
                <span>New Dataset</span>
              </Button>
            ) : null}
          </div>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-danger-bg)] p-4 text-sm text-[var(--color-danger)] flex items-center justify-between gap-3"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {busyPhase ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 flex items-center justify-between gap-4"
          >
            <div className="text-sm">
              <span className="font-medium">{busyPhase}</span>{' '}
              <span className="text-xs font-mono text-[var(--color-text-muted)] tabular-nums">
                ({elapsedMs} ms)
              </span>
            </div>
            <Button variant="danger" size="sm" onClick={cancelActiveJob}>
              <XCircle className="w-4 h-4" aria-hidden={true} />
              <span>Cancel</span>
            </Button>
          </div>
        ) : null}

        {stage === 'empty' && !busyPhase ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label
              htmlFor="csv-upload"
              className="rounded-lg border-2 border-dashed border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 flex flex-col items-center justify-center text-center gap-3 cursor-pointer hover:border-[var(--color-primary)] transition-colors"
            >
              <Upload className="w-8 h-8 text-[var(--color-primary)]" aria-hidden={true} />
              <div className="font-semibold">Import local dataset</div>
              <p className="text-xs text-[var(--color-text-muted)] max-w-sm">
                CSV, TSV, XLSX, JSON, NDJSON, or Parquet. Processed 100% locally in a Web Worker.
              </p>
              <input
                id="csv-upload"
                type="file"
                accept=".csv,.tsv,.tab,.txt,.xlsx,.json,.ndjson,.jsonl,.parquet"
                onChange={handleFileChange}
                className="sr-only"
              />
              <span className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)]">
                Choose File
              </span>
            </label>

            <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-8 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <FileSpreadsheet className="w-5 h-5 text-[var(--color-accent)]" aria-hidden={true} />
                  <span>Try Synthetic Demo Dataset</span>
                </div>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {RETAIL_ORDERS_FIXTURE.description}
                </p>
                <ul className="list-disc pl-5 text-xs text-[var(--color-text-muted)] space-y-1">
                  {RETAIL_ORDERS_FIXTURE.knownDefects.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <Button variant="secondary" onClick={() => void loadDemo()}>
                  Load Retail Orders Demo
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {stage === 'preview' && parsed ? (
          <section className="space-y-6" aria-label="Schema and parsing preview">
            <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-[220px] max-w-md">
                  <label htmlFor="ds-name" className="block text-xs font-medium text-[var(--color-text-secondary)]">
                    Dataset Name
                  </label>
                  <input
                    id="ds-name"
                    type="text"
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trimWhitespace}
                    onChange={(e) => void handleReIngestWithTrim(e.target.checked)}
                  />
                  <span>Trim surrounding whitespace</span>
                </label>

                <Button onClick={() => void runProfile()}>
                  <Play className="w-4 h-4" aria-hidden={true} />
                  <span>Confirm Schema &amp; Profile</span>
                </Button>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-[var(--color-text-secondary)]">
                <span>
                  Delimiter: <code className="font-mono">{parsed.detectedDelimiter === '\t' ? '\\t' : parsed.detectedDelimiter}</code>
                </span>
                <span>Accepted rows: <strong className="tabular-nums">{parsed.acceptedCount.toLocaleString()}</strong></span>
                <span>Rejected rows: <strong className="tabular-nums">{parsed.rejectedCount.toLocaleString()}</strong></span>
                <span>Fingerprint: <code className="font-mono">{parsed.fingerprint.slice(0, 20)}…</code></span>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
                  <tr>
                    <th className="px-3 py-2">Column</th>
                    <th className="px-3 py-2">Inferred</th>
                    <th className="px-3 py-2">Override Type</th>
                    <th className="px-3 py-2">Type Match Rate</th>
                    <th className="px-3 py-2">Warnings</th>
                  </tr>
                </thead>
                <tbody>
                  {schemaOverrides.map((col) => (
                    <tr key={col.id} className="border-b border-[var(--color-border-subtle)]">
                      <td className="px-3 py-2 font-mono font-medium">{col.name}</td>
                      <td className="px-3 py-2 font-mono text-[var(--color-text-muted)]">{col.inferredType}</td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`Logical type for ${col.name}`}
                          value={col.logicalType}
                          onChange={(e) =>
                            handleTypeOverride(col.id, e.target.value as LogicalType)
                          }
                          className="px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-xs"
                        >
                          {LOGICAL_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 tabular-nums">
                        <span>{Math.round(col.confidence * 100)}%</span>
                        {col.inspectedCount !== undefined ? (
                          <span className="block text-[11px] text-[var(--dv-text-muted)]">
                            {col.inspectedCount.toLocaleString()} non-null (
                            {col.inferenceScope === 'full' ? 'full' : 'sample'})
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-warning)]">
                        {col.warnings.join(' ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {stage === 'analyzed' && profile && parsed ? (
          <section className="space-y-6" aria-label="Dataset profile and explorer">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div role="tablist" aria-label="Workspace views" className="flex items-center gap-2">
                <Button
                  role="tab"
                  aria-selected={activeTab === 'profile'}
                  variant={activeTab === 'profile' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setActiveTab('profile')}
                >
                  Profile Summary
                </Button>
                <Button
                  role="tab"
                  aria-selected={activeTab === 'industry'}
                  variant={activeTab === 'industry' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => {
                    if (industryMappings.length === 0 && schemaOverrides.length > 0) {
                      setIndustryMappings(
                        suggestColumnMappings({
                          fields: INDUSTRY_PACK_BY_ID[selectedIndustry].fields,
                          schema: schemaOverrides,
                          ...(profile ? { profile } : {}),
                        })
                      );
                    }
                    setActiveTab('industry');
                  }}
                >
                  Industry Packs
                </Button>
                <Button
                  role="tab"
                  aria-selected={activeTab === 'recommendations'}
                  variant={activeTab === 'recommendations' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setActiveTab('recommendations')}
                >
                  Recommendations{recommendationResult ? ` (${recommendationResult.recommendations.length})` : ''}
                </Button>
                <Button
                  role="tab"
                  aria-selected={activeTab === 'rules'}
                  variant={activeTab === 'rules' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setActiveTab('rules')}
                >
                  Rules &amp; Quality Score
                </Button>
                <Button
                  role="tab"
                  aria-selected={activeTab === 'reconcile'}
                  variant={activeTab === 'reconcile' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setActiveTab('reconcile')}
                >
                  Reconciliation
                </Button>
                <Button
                  role="tab"
                  aria-selected={activeTab === 'schema'}
                  variant={activeTab === 'schema' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setActiveTab('schema')}
                >
                  Schema Contract
                </Button>
                <Button
                  role="tab"
                  aria-selected={activeTab === 'reports'}
                  variant={activeTab === 'reports' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setActiveTab('reports')}
                >
                  Reports &amp; Export
                </Button>
                <Button
                  role="tab"
                  aria-selected={activeTab === 'explorer'}
                  variant={activeTab === 'explorer' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setActiveTab('explorer')}
                >
                  Data Explorer ({parsed.acceptedCount.toLocaleString()} rows)
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs text-[var(--dv-text-secondary)] flex items-center gap-1.5">
                  <span>Mode:</span>
                  <select
                    aria-label="Profiling mode"
                    value={String(profilingSampleLimit)}
                    onChange={(e) => {
                      const val = e.target.value === 'exact' ? 'exact' : Number(e.target.value);
                      setProfilingSampleLimit(val);
                      void runProfile(val);
                    }}
                    className="px-2 py-1 rounded border border-[var(--dv-border)] bg-[var(--dv-surface)] text-xs"
                  >
                    <option value="exact">Exact Full Scan</option>
                    <option value="10000">Sample 10,000</option>
                    <option value="25000">Sample 25,000</option>
                    <option value="50000">Sample 50,000</option>
                    <option value="100000">Sample 100,000</option>
                    <option value="250000">Sample 250,000</option>
                  </select>
                </label>
                <Status
                  tone={profile.sampling.exactness === 'EXACT' ? 'success' : 'warning'}
                  label={
                    profile.sampling.exactness === 'EXACT'
                      ? 'EXACT (100% Full Scan)'
                      : `SAMPLED (${profile.sampling.sampleSize.toLocaleString()} of ${profile.sampling.totalRows.toLocaleString()} · ${((profile.coverageRatio ?? profile.sampling.sampleSize / Math.max(1, profile.sampling.totalRows)) * 100).toFixed(2)}% · seed=${profile.sampling.seed})`
                  }
                />
              </div>
            </div>

            {activeTab === 'profile' ? (() => {
              const isSampled = profile.sampling.exactness === 'SAMPLED';
              const scopePrefix = isSampled ? 'Sample' : 'Full-Dataset';
              const scopeSub = isSampled ? 'Within sample' : '100% of accepted rows';
              const isIdentifierCol =
                selectedColProfile !== null &&
                (selectedColProfile.cardinalityClass === 'unique_identifier' ||
                  Boolean(selectedColProfile.isCandidateKey));
              return (
              <div className="space-y-6">
                {profile.requestedMode === 'sampled' && !isSampled ? (
                  <Alert tone="info" title="Requested vs Effective Mode">
                    Requested <strong>Sample {(profile.requestedSampleLimit ?? 0).toLocaleString()}</strong>{' '}
                    → Executed <strong>Exact Full Scan (100%)</strong>. Because the population (
                    {profile.acceptedCount.toLocaleString()} rows) is smaller than the requested sample
                    limit, all available records were analyzed and sampling was unnecessary.
                  </Alert>
                ) : null}

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  <MetricCard
                    label="Dataset / Profiled"
                    value={`${profile.acceptedCount.toLocaleString()} / ${profile.rowCount.toLocaleString()}`}
                    sublabel={`${profile.sampling.exactness} (${((profile.coverageRatio ?? 1) * 100).toFixed(1)}% coverage)`}
                  />
                  <MetricCard
                    label={`${scopePrefix} Non-Null Completeness`}
                    value={formatQualityScore(
                      profile.completenessPercent ?? null,
                      profile.totalNullCells,
                    )}
                    sublabel={`Non-blank: ${formatQualityScore(
                      computeNonBlankCompleteness(profile),
                      profile.totalNullCells + (profile.totalBlankCells ?? 0),
                    )} · ${scopeSub}`}
                  />
                  <MetricCard
                    label={`${scopePrefix} Null Cells`}
                    value={profile.totalNullCells.toLocaleString()}
                    sublabel={scopeSub}
                  />
                  <MetricCard
                    label={`${scopePrefix} Blank Cells`}
                    value={(profile.totalBlankCells ?? 0).toLocaleString()}
                    sublabel={scopeSub}
                  />
                  <MetricCard
                    label={`${scopePrefix} Invalid Cells`}
                    value={(profile.totalInvalidCells ?? 0).toLocaleString()}
                    sublabel={scopeSub}
                  />
                  <MetricCard
                    label={`${scopePrefix} Duplicate Groups`}
                    value={profile.duplicateRowGroups}
                    sublabel={`${profile.excessDuplicateRows} excess rows (${profile.sampling.exactness.toLowerCase()})`}
                  />
                  <MetricCard
                    label="Candidate Keys"
                    value={profile.candidateKeyCount ?? 0}
                    sublabel={isSampled ? 'Requires full-dataset check' : '0 nulls, 0 blanks, 100% unique'}
                  />
                  <MetricCard
                    label="Constant Columns"
                    value={profile.constantColumnCount ?? 0}
                    sublabel="Single distinct non-null value"
                  />
                  <MetricCard label="Rejected Rows" value={profile.rejectedCount} sublabel="Ingestion accounting" />
                  <MetricCard
                    label="Compute Time"
                    value={`${profile.durationMs} ms`}
                    {...(profile.effectiveRowsPerSec
                      ? { sublabel: `${profile.effectiveRowsPerSec.toLocaleString()} rows/s` }
                      : {})}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
                        <tr>
                          <th className="px-3 py-2">Column</th>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2 text-right">Nulls</th>
                          <th className="px-3 py-2 text-right">Blanks</th>
                          <th className="px-3 py-2 text-right">Distinct</th>
                          <th className="px-3 py-2 text-right">Invalid</th>
                          <th className="px-3 py-2">Min / Max</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profile.columns.map((col) => {
                          const selected = col.columnId === selectedColumnId;
                          return (
                            <tr
                              key={col.columnId}
                              onClick={() => {
                                setSelectedColumnId(col.columnId);
                                setShowIdFreqTable(false);
                              }}
                              className={`border-b border-[var(--color-border-subtle)] cursor-pointer ${
                                selected
                                  ? 'bg-[var(--color-bg-muted)]'
                                  : 'hover:bg-[var(--color-bg-muted)]/50'
                              }`}
                            >
                              <td className="px-3 py-2 font-mono font-medium">{col.columnName}</td>
                              <td className="px-3 py-2 font-mono">{col.logicalType}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{col.nullCount}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{col.blankCount}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{col.distinctCount}</td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {col.invalidConversionCount > 0 ? (
                                  <span className="text-[var(--color-danger)] font-semibold">
                                    {col.invalidConversionCount}
                                  </span>
                                ) : (
                                  '0'
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono truncate max-w-[160px]">
                                {col.min !== null ? `${col.min} … ${col.max}` : 'N/A'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="lg:col-span-5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 space-y-4">
                    {selectedColProfile ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <h2 className="font-mono font-semibold text-sm truncate">
                              {selectedColProfile.columnName}
                            </h2>
                            {selectedColProfile.cardinalityClass ? (
                              <Badge tone={selectedColProfile.isCandidateKey ? 'success' : 'neutral'}>
                                {selectedColProfile.cardinalityClass.replace('_', ' ')}
                              </Badge>
                            ) : null}
                          </div>
                          <span className="text-xs font-mono text-[var(--color-text-muted)] shrink-0">
                            {selectedColProfile.logicalType}
                          </span>
                        </div>

                        {selectedColProfile.mean !== null ? (
                          <dl className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <dt className="text-[var(--color-text-muted)]">Mean</dt>
                              <dd className="font-mono tabular-nums">
                                {selectedColProfile.mean.toFixed(4)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[var(--color-text-muted)]">Median</dt>
                              <dd className="font-mono tabular-nums">
                                {selectedColProfile.median?.toFixed(4) ?? 'N/A'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[var(--color-text-muted)]">StdDev (Sample)</dt>
                              <dd className="font-mono tabular-nums">
                                {selectedColProfile.stddevSample?.toFixed(4) ?? 'N/A'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[var(--color-text-muted)]">P25 / P75</dt>
                              <dd className="font-mono tabular-nums">
                                {selectedColProfile.p25?.toFixed(2) ?? 'N/A'} /{' '}
                                {selectedColProfile.p75?.toFixed(2) ?? 'N/A'}
                              </dd>
                            </div>
                          </dl>
                        ) : null}

                        {isIdentifierCol && selectedColProfile.histogram.length === 0 ? (
                          <div className="space-y-3 rounded-lg border border-[var(--dv-border)] bg-[var(--dv-background-secondary)] p-3.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--dv-text-primary)]">
                                Identifier &amp; Candidate Key Analysis
                              </span>
                              <span className="text-[11px] text-[var(--dv-text-muted)]">
                                {scopePrefix}
                              </span>
                            </div>
                            <dl className="grid grid-cols-2 gap-2">
                              <div>
                                <dt className="text-[var(--dv-text-muted)]">Distinct / Uniqueness</dt>
                                <dd className="font-mono tabular-nums font-medium">
                                  {selectedColProfile.distinctCount.toLocaleString()} (
                                  {((selectedColProfile.uniquenessRatio ?? 0) * 100).toFixed(2)}%)
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[var(--dv-text-muted)]">Duplicate Occurrences</dt>
                                <dd className="font-mono tabular-nums font-medium">
                                  {Math.max(
                                    0,
                                    selectedColProfile.nonNullCount - selectedColProfile.distinctCount
                                  ).toLocaleString()}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[var(--dv-text-muted)]">Null / Blank / Invalid</dt>
                                <dd className="font-mono tabular-nums">
                                  {selectedColProfile.nullCount} / {selectedColProfile.blankCount} /{' '}
                                  {selectedColProfile.invalidConversionCount}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[var(--dv-text-muted)]">Candidate Key Status</dt>
                                <dd className="font-medium">
                                  {selectedColProfile.isCandidateKey
                                    ? isSampled
                                      ? 'Potential (needs full scan)'
                                      : 'Verified candidate key'
                                    : 'Not a candidate key'}
                                </dd>
                              </div>
                            </dl>
                            {selectedColProfile.candidateKeyNote ? (
                              <p className="text-[11px] text-[var(--dv-text-secondary)]">
                                {selectedColProfile.candidateKeyNote}
                              </p>
                            ) : null}
                            {selectedColProfile.topValues.length > 0 ? (
                              <div>
                                <div className="text-[11px] font-medium text-[var(--dv-text-muted)] mb-1">
                                  Representative example values (not a business primary key claim)
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {selectedColProfile.topValues.slice(0, 5).map((tv) => (
                                    <code
                                      key={tv.value}
                                      className="px-1.5 py-0.5 rounded bg-[var(--dv-surface)] border border-[var(--dv-border)] font-mono text-[11px]"
                                    >
                                      {tv.value}
                                    </code>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => setShowIdFreqTable((v) => !v)}
                              className="text-xs underline text-[var(--dv-primary)] cursor-pointer"
                            >
                              {showIdFreqTable ? 'Hide frequency table' : 'Show frequency table'}
                            </button>
                            {showIdFreqTable ? (
                              <BarChart
                                title={`Top Values (${scopePrefix})`}
                                data={selectedColProfile.topValues.map((tv) => ({
                                  label: tv.value,
                                  count: tv.count,
                                }))}
                              />
                            ) : null}
                          </div>
                        ) : (
                          <BarChart
                            title={
                              selectedColProfile.histogram.length > 0
                                ? `Numeric Histogram (${scopePrefix})`
                                : `Top Values (${scopePrefix})`
                            }
                            data={
                              selectedColProfile.histogram.length > 0
                                ? selectedColProfile.histogram.map((b) => ({
                                    label: b.label,
                                    count: b.count,
                                  }))
                                : selectedColProfile.topValues.map((tv) => ({
                                    label: tv.value,
                                    count: tv.count,
                                  }))
                            }
                          />
                        )}

                        {selectedColProfile.warnings.length > 0 ? (
                          <div className="space-y-1 pt-2 border-t border-[var(--color-border-subtle)]">
                            <div className="text-xs font-semibold text-[var(--color-warning)]">
                              Warnings
                            </div>
                            <ul className="list-disc pl-4 text-xs text-[var(--color-text-secondary)] space-y-0.5">
                              {selectedColProfile.warnings.map((w) => (
                                <li key={w}>{w}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
              );
            })() : null}
            <div className={activeTab === 'industry' ? '' : 'hidden'}>
              <IndustryPacksPanel
                schema={schemaOverrides}
                profile={profile}
                existingRules={rulePack.rules}
                selectedIndustry={selectedIndustry}
                onSelectIndustry={(id) => {
                  setSelectedIndustry(id);
                  const nextPack = INDUSTRY_PACK_BY_ID[id];
                  setConfirmedGrain(nextPack.defaultGrain);
                  setGrainConfirmed(false);
                  setIndustryMappingsStale(false);
                  setIndustryMappings(
                    suggestColumnMappings({
                      fields: nextPack.fields,
                      schema: schemaOverrides,
                      ...(profile ? { profile } : {}),
                    })
                  );
                }}
                confirmedGrain={confirmedGrain}
                grainConfirmed={grainConfirmed}
                onGrainChange={(grain, confirmed) => {
                  setConfirmedGrain(grain);
                  setGrainConfirmed(confirmed);
                }}
                mappings={industryMappings}
                onMappingsChange={setIndustryMappings}
                paramOverrides={industryParamOverrides}
                onParamOverridesChange={setIndustryParamOverrides}
                disabledTemplates={disabledIndustryTemplates}
                onDisabledTemplatesChange={setDisabledIndustryTemplates}
                mappingsStale={industryMappingsStale}
                onClearStale={() => setIndustryMappingsStale(false)}
                onApplyRules={(nextRules) => {
                  handleRulePackChange({
                    ...rulePack,
                    rules: nextRules,
                  });
                }}
              />
            </div>
            <div className={activeTab === 'recommendations' ? '' : 'hidden'}>
              <RecommendationsPanel
                schema={schemaOverrides}
                existingRules={rulePack.rules}
                recommendationState={recommendationState}
                recommendationError={recommendationError}
                result={recommendationResult}
                busy={Boolean(busyPhase)}
                busyPhase={busyPhase}
                onDiscoverRules={() => void handleDiscoverRules()}
                onCancelDiscovery={handleCancelDiscovery}
                onUpdateRecommendations={(updater) =>
                  setRecommendationResult((prev) => (prev ? updater(prev) : prev))
                }
                onAddApprovedRules={handleAddApprovedRules}
              />
            </div>
            <div className={activeTab === 'rules' ? '' : 'hidden'}>
              <RulesAndScorecardPanel
                schema={schemaOverrides}
                pack={rulePack}
                onPackChange={handleRulePackChange}
                onResetPackToDefault={handleResetRulePackToDefault}
                validationState={validationState}
                validationError={validationError}
                datasetChangeNotice={datasetChangeNotice}
                onDismissDatasetNotice={() => setDatasetChangeNotice(null)}
                onRunRulePack={handleRunRulePack}
                runSnapshot={validationState === 'completed' ? runSnapshot : null}
                scorecard={validationState === 'completed' ? scorecard : null}
                busy={Boolean(busyPhase)}
              />
            </div>
            <div className={activeTab === 'reconcile' ? '' : 'hidden'}>
              <ReconciliationPanel
                sourceName={datasetName}
                sourceSchema={schemaOverrides}
                onRunReconcile={handleRunReconcile}
                result={reconcileResult}
                busy={Boolean(busyPhase)}
              />
            </div>
            {activeTab === 'schema' ? (
              <SchemaContractPanel
                datasetName={datasetName}
                currentColumns={schemaOverrides}
                rules={rulePack.rules}
                baseline={schemaBaseline}
                diff={schemaDiff}
                onBaselineChange={setSchemaBaseline}
                onDiffChange={setSchemaDiff}
              />
            ) : activeTab === 'reports' ? (
              <ReportsPanel
                datasetName={datasetName}
                datasetFingerprint={parsed.fingerprint}
                profile={profile}
                runSnapshot={validationState === 'completed' ? runSnapshot : null}
                scorecard={validationState === 'completed' ? scorecard : null}
                reconciliation={reconcileResult}
              />
            ) : activeTab === 'explorer' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                    <input
                      type="checkbox"
                      checked={allowFormulasOnExport}
                      onChange={(e) => setAllowFormulasOnExport(e.target.checked)}
                    />
                    <span>Allow raw spreadsheet formulas on export (unsafe for untrusted data)</span>
                  </label>

                  <Button variant="secondary" size="sm" onClick={handleExportCsv}>
                    <Download className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>Export CSV</span>
                  </Button>
                </div>

                <DataGrid
                  columns={schemaOverrides}
                  rows={parsed.rows}
                  onSelectRow={(index, row) => setSelectedRow({ index, row })}
                />

                {selectedRow ? (
                  <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">
                        Row #{selectedRow.index + 1} Inspector
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSelectedRow(null)}
                        className="text-xs underline cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      {schemaOverrides.map((col, idx) => (
                        <div key={col.id} className="p-2 rounded bg-[var(--color-bg-muted)]">
                          <dt className="font-mono text-[var(--color-text-muted)]">{col.name}</dt>
                          <dd className="font-mono mt-0.5 break-all">
                            {selectedRow.row[idx] ?? ''}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </ErrorBoundary>
  );
}
