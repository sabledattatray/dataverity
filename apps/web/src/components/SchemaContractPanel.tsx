import React, { useRef, useState } from 'react';
import { Download, GitCompare, Save, Trash2, Upload } from 'lucide-react';
import {
  SchemaBaselineSchema,
  type Column,
  type Rule,
  type SchemaBaseline,
  type SchemaDiffResult,
} from '@dataverity/contracts';
import { diffSchema } from '@dataverity/engine';
import { Alert, Badge, Button, Status } from '@dataverity/ui';

export interface SchemaContractPanelProps {
  datasetName: string;
  currentColumns: Column[];
  rules: Rule[];
  baseline?: SchemaBaseline | null;
  diff?: SchemaDiffResult | null;
  onBaselineChange?: (baseline: SchemaBaseline | null) => void;
  onDiffChange?: (diff: SchemaDiffResult | null) => void;
}

export function SchemaContractPanel({
  datasetName,
  currentColumns,
  rules,
  baseline: controlledBaseline,
  diff: controlledDiff,
  onBaselineChange,
  onDiffChange,
}: SchemaContractPanelProps) {
  const [internalBaseline, setInternalBaseline] = useState<SchemaBaseline | null>(null);
  const [internalDiff, setInternalDiff] = useState<SchemaDiffResult | null>(null);
  const baseline = controlledBaseline !== undefined ? controlledBaseline : internalBaseline;
  const diff = controlledDiff !== undefined ? controlledDiff : internalDiff;
  const setBaseline = onBaselineChange ?? setInternalBaseline;
  const setDiff = onDiffChange ?? setInternalDiff;
  const [importError, setImportError] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const captureBaseline = () => {
    setImportError(null);
    const next: SchemaBaseline = {
      id: `baseline_${Date.now()}`,
      datasetName,
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      columns: structuredClone(currentColumns),
    };
    setBaseline(next);
    setDiff(diffSchema(next, currentColumns, rules));
  };

  const exportBaseline = () => {
    if (!baseline) return;
    const blob = new Blob([JSON.stringify(baseline, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${datasetName.replace(/\.[^.]+$/, '')}-schema-baseline.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBaseline = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const validated = SchemaBaselineSchema.safeParse(parsed);
      if (!validated.success) {
        setImportError(
          `Invalid schema baseline JSON: ${validated.error.issues[0]?.message ?? 'schema mismatch'}`,
        );
        return;
      }
      setImportError(null);
      setBaseline(validated.data);
      setDiff(diffSchema(validated.data, currentColumns, rules));
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse baseline JSON');
    }
  };

  const clearBaseline = () => {
    setBaseline(null);
    setDiff(null);
    setImportError(null);
  };

  const runDiff = () => {
    if (!baseline) return;
    setDiff(diffSchema(baseline, currentColumns, rules));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Schema Contract &amp; Drift</h2>
            <Badge tone="schema">Contract</Badge>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            {baseline
              ? `Baseline captured (${baseline.columns.length} columns) at ${baseline.createdAt}`
              : 'Capture a baseline schema contract to detect added, removed, or incompatible type changes.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={captureBaseline}>
            <Save className="w-3.5 h-3.5" aria-hidden={true} />
            <span>{baseline ? 'Replace Baseline' : 'Capture Baseline'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => importRef.current?.click()}>
            <Upload className="w-3.5 h-3.5" aria-hidden={true} />
            <span>Import Baseline</span>
          </Button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleImportBaseline(e)}
            className="hidden"
            aria-label="Import Schema Baseline JSON"
          />
          {baseline ? (
            <>
              <Button variant="secondary" size="sm" onClick={exportBaseline}>
                <Download className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Export Baseline</span>
              </Button>
              <Button size="sm" onClick={runDiff}>
                <GitCompare className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Compare Against Current</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={clearBaseline} aria-label="Clear Baseline">
                <Trash2 className="w-3.5 h-3.5 text-[var(--color-danger)]" aria-hidden={true} />
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {importError ? (
        <Alert tone="danger" title="Baseline Import Error">
          {importError}
        </Alert>
      ) : null}

      {diff ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 space-y-3">
          <div className="flex items-center gap-3">
            <Status
              tone={diff.breakingCount > 0 ? 'danger' : diff.hasDrift ? 'warning' : 'success'}
              label={
                diff.breakingCount > 0
                  ? `${diff.breakingCount} Breaking Change(s)`
                  : diff.hasDrift
                    ? `${diff.nonBreakingCount} Non-Breaking Change(s)`
                    : 'No Schema Drift'
              }
            />
          </div>

          {diff.changes.length > 0 ? (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
                <tr>
                  <th className="px-3 py-2">Change</th>
                  <th className="px-3 py-2">Column</th>
                  <th className="px-3 py-2">Compatibility</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {diff.changes.map((c, i) => (
                  <tr key={i} className="border-b border-[var(--color-border-subtle)]">
                    <td className="px-3 py-2 font-mono">{c.kind}</td>
                    <td className="px-3 py-2 font-mono">{c.columnName}</td>
                    <td className="px-3 py-2 font-mono">{c.compatibility}</td>
                    <td className="px-3 py-2">{c.recommendedAction}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
