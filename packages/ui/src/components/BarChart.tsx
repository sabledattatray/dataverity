import React, { useState } from 'react';

export interface BarDatum {
  label: string;
  count: number;
}

export interface BarChartProps {
  title: string;
  data: BarDatum[];
}

/**
 * Accessible SVG bar chart with a built-in toggleable table alternative (PRD §32).
 */
export function BarChart({ title, data }: BarChartProps) {
  const [showTable, setShowTable] = useState(false);

  if (data.length === 0) {
    return (
      <div className="text-xs text-[var(--color-text-muted)] italic">
        No distribution data available.
      </div>
    );
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--color-text-secondary)]">{title}</span>
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          className="text-xs underline text-[var(--color-primary)] cursor-pointer"
        >
          {showTable ? 'Show chart' : 'View as table'}
        </button>
      </div>

      {showTable ? (
        <table className="w-full text-xs border-collapse border border-[var(--color-border-subtle)]">
          <thead>
            <tr className="bg-[var(--color-bg-muted)]">
              <th className="px-2 py-1 text-left border border-[var(--color-border-subtle)]">
                Bucket / Value
              </th>
              <th className="px-2 py-1 text-right border border-[var(--color-border-subtle)]">
                Count
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}>
                <td className="px-2 py-1 font-mono border border-[var(--color-border-subtle)]">
                  {d.label}
                </td>
                <td className="px-2 py-1 text-right tabular-nums border border-[var(--color-border-subtle)]">
                  {d.count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div role="img" aria-label={`${title} bar chart with ${data.length} bars`} className="space-y-1.5">
          {data.map((d) => {
            const pct = Math.max(2, Math.round((d.count / maxCount) * 100));
            return (
              <div key={d.label} className="flex items-center gap-2 text-xs">
                <span className="w-28 truncate font-mono text-[var(--color-text-secondary)]" title={d.label}>
                  {d.label}
                </span>
                <div className="flex-1 h-4 bg-[var(--color-bg-muted)] rounded overflow-hidden">
                  <div
                    className="h-full bg-[var(--chart-1)] rounded"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 text-right tabular-nums text-[var(--color-text-primary)]">
                  {d.count}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
