import React, { useState } from 'react';
import { Download, Scale, Upload } from 'lucide-react';
import { parseCsvText, type ParsedTable } from '@dataverity/connectors';
import type {
  Column,
  ManyToManyPolicy,
  ReconcileConfig,
  ReconcileResult,
} from '@dataverity/contracts';
import { Badge, Button, MetricCard, Status } from '@dataverity/ui';

export interface ReconciliationPanelProps {
  sourceName: string;
  sourceSchema: Column[];
  onRunReconcile: (targetTable: ParsedTable, config: ReconcileConfig) => Promise<void>;
  result: ReconcileResult | null;
  busy: boolean;
}

export function ReconciliationPanel({
  sourceName,
  sourceSchema,
  onRunReconcile,
  result,
  busy,
}: ReconciliationPanelProps) {
  const [targetName, setTargetName] = useState<string | null>(null);
  const [targetTable, setTargetTable] = useState<ParsedTable | null>(null);
  const [sourceKey, setSourceKey] = useState(sourceSchema[0]?.name ?? '');
  const [targetKey, setTargetKey] = useState(sourceSchema[0]?.name ?? '');
  const [sourceValCol, setSourceValCol] = useState(sourceSchema[1]?.name ?? sourceSchema[0]?.name ?? '');
  const [targetValCol, setTargetValCol] = useState(sourceSchema[1]?.name ?? sourceSchema[0]?.name ?? '');
  const [isNumeric, setIsNumeric] = useState(true);
  const [absTolerance, setAbsTolerance] = useState('0');
  const [policy, setPolicy] = useState<ManyToManyPolicy>('block');
  const [caseInsensitive, setCaseInsensitive] = useState(false);

  const handleTargetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = await parseCsvText(text);
    setTargetName(file.name);
    setTargetTable(parsed);
    if (parsed.schema[0]) setTargetKey(parsed.schema[0].name);
    if (parsed.schema[1]) setTargetValCol(parsed.schema[1].name);
    e.target.value = '';
  };

  const run = async () => {
    if (!targetTable) return;
    await onRunReconcile(targetTable, {
      sourceKeys: [sourceKey],
      targetKeys: [targetKey],
      valueMappings:
        sourceValCol && targetValCol
          ? [{ sourceColumn: sourceValCol, targetColumn: targetValCol, isNumericFinancial: isNumeric }]
          : [],
      normalization: {
        trim: true,
        caseInsensitive,
        stripLeadingZeros: false,
      },
      manyToManyPolicy: policy,
      tolerance: { absolute: absTolerance || '0', relative: '0' },
      maxDiffExamples: 50,
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">Source-to-Target Reconciliation</h2>
              <Badge tone="reconciliation">Exact Decimal</Badge>
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              Source: <span className="font-mono">{sourceName}</span>
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-xs font-medium cursor-pointer hover:bg-[var(--color-bg-muted)]">
            <Upload className="w-3.5 h-3.5" aria-hidden={true} />
            <span>{targetName ? `Target: ${targetName}` : 'Load Target CSV'}</span>
            <input
              id="target-csv-upload"
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={(e) => void handleTargetUpload(e)}
              className="sr-only"
            />
          </label>
        </div>

        {targetTable ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[var(--color-border-subtle)] text-xs">
            <label className="space-y-1">
              <span className="block text-[var(--color-text-muted)]">Source Key</span>
              <select
                value={sourceKey}
                onChange={(e) => setSourceKey(e.target.value)}
                className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              >
                {sourceSchema.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[var(--color-text-muted)]">Target Key</span>
              <select
                value={targetKey}
                onChange={(e) => setTargetKey(e.target.value)}
                className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              >
                {targetTable.schema.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[var(--color-text-muted)]">Source Value Col</span>
              <select
                value={sourceValCol}
                onChange={(e) => setSourceValCol(e.target.value)}
                className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              >
                {sourceSchema.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[var(--color-text-muted)]">Target Value Col</span>
              <select
                value={targetValCol}
                onChange={(e) => setTargetValCol(e.target.value)}
                className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              >
                {targetTable.schema.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[var(--color-text-muted)]">Duplicate Key Policy</span>
              <select
                value={policy}
                onChange={(e) => setPolicy(e.target.value as ManyToManyPolicy)}
                className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)]"
              >
                <option value="block">Block ambiguous (1:1 default)</option>
                <option value="aggregate_sum">Aggregate sum by key</option>
                <option value="first_occurrence">First occurrence</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[var(--color-text-muted)]">Absolute Decimal Tolerance</span>
              <input
                type="text"
                value={absTolerance}
                onChange={(e) => setAbsTolerance(e.target.value)}
                className="w-full px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] font-mono"
              />
            </label>

            <label className="flex items-center gap-2 pt-4 cursor-pointer">
              <input type="checkbox" checked={isNumeric} onChange={(e) => setIsNumeric(e.target.checked)} />
              <span>Exact decimal comparison</span>
            </label>

            <label className="flex items-center gap-2 pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={caseInsensitive}
                onChange={(e) => setCaseInsensitive(e.target.checked)}
              />
              <span>Case-insensitive keys</span>
            </label>
          </div>
        ) : null}

        {targetTable ? (
          <div className="pt-2">
            <Button onClick={() => void run()} disabled={busy}>
              <Scale className="w-4 h-4" aria-hidden={true} />
              <span>Run Reconciliation</span>
            </Button>
          </div>
        ) : null}
      </div>

      {result ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Status
                tone={result.status === 'COMPLETED' ? 'success' : 'warning'}
                label={result.status}
              />
              {result.warnings.map((w) => (
                <span key={w} className="text-xs text-[var(--color-warning)]">
                  {w}
                </span>
              ))}
            </div>
            {result.examples.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const escapeCsv = (v: string) =>
                    /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
                  const rows = [
                    ['category', 'key', 'source_raw', 'target_raw', 'reason'].join(','),
                    ...result.examples.map((ex) =>
                      [
                        escapeCsv(ex.category),
                        escapeCsv(ex.key),
                        escapeCsv(ex.sourceRaw ?? ''),
                        escapeCsv(ex.targetRaw ?? ''),
                        escapeCsv(ex.reason),
                      ].join(','),
                    ),
                  ];
                  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'reconciliation-mismatches.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Export Mismatches CSV</span>
              </Button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <MetricCard
              label={Number(absTolerance) > 0 ? 'Matched Within Tolerance' : 'Matched Equal'}
              value={result.matchedEqualCount}
            />
            <MetricCard label="Matched Different" value={result.matchedDifferentCount} />
            <MetricCard label="Source Only" value={result.sourceOnlyCount} />
            <MetricCard label="Target Only" value={result.targetOnlyCount} />
          </div>

          {result.aggregateDiffs.length > 0 ? (
            <div className="space-y-3">
              {result.aggregateDiffs.map((agg) => (
                <div
                  key={`${agg.sourceColumn}-${agg.targetColumn}`}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                >
                  <MetricCard
                    label={`Source Sum (${agg.sourceColumn})`}
                    value={agg.sourceSum}
                    sublabel="Numeric sum across source rows"
                  />
                  <MetricCard
                    label={`Target Sum (${agg.targetColumn})`}
                    value={agg.targetSum}
                    sublabel="Numeric sum across target rows"
                  />
                  <MetricCard
                    label="Net Variance (Source - Target)"
                    value={agg.difference}
                    sublabel="Exact decimal difference"
                  />
                </div>
              ))}
            </div>
          ) : null}

          {result.examples.length > 0 ? (
            <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
                  <tr>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Key</th>
                    <th className="px-3 py-2">Source vs Target</th>
                    <th className="px-3 py-2">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {result.examples.map((ex, i) => (
                    <tr key={i} className="border-b border-[var(--color-border-subtle)]">
                      <td className="px-3 py-2 font-mono">{ex.category}</td>
                      <td className="px-3 py-2 font-mono">{ex.key}</td>
                      <td className="px-3 py-2 font-mono">
                        {ex.sourceRaw !== undefined ? `${ex.sourceRaw} vs ${ex.targetRaw}` : '—'}
                      </td>
                      <td className="px-3 py-2">{ex.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
