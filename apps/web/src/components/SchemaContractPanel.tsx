import React, { useState } from 'react';
import { GitCompare, Save } from 'lucide-react';
import type { Column, Rule, SchemaBaseline, SchemaDiffResult } from '@dataverity/contracts';
import { diffSchema } from '@dataverity/engine';
import { Badge, Button, Status } from '@dataverity/ui';

export interface SchemaContractPanelProps {
  datasetName: string;
  currentColumns: Column[];
  rules: Rule[];
}

export function SchemaContractPanel({
  datasetName,
  currentColumns,
  rules,
}: SchemaContractPanelProps) {
  const [baseline, setBaseline] = useState<SchemaBaseline | null>(null);
  const [diff, setDiff] = useState<SchemaDiffResult | null>(null);

  const captureBaseline = () => {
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
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={captureBaseline}>
            <Save className="w-3.5 h-3.5" aria-hidden={true} />
            <span>Capture Baseline</span>
          </Button>
          {baseline ? (
            <Button size="sm" onClick={runDiff}>
              <GitCompare className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Compare Against Current</span>
            </Button>
          ) : null}
        </div>
      </div>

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
