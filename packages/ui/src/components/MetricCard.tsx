import React from 'react';

export interface MetricCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  className?: string;
}

export function MetricCard({ label, value, sublabel, className = '' }: MetricCardProps) {
  return (
    <div
      className={`rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-sm)] ${className}`}
    >
      <div className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--color-text-primary)]">
        {value}
      </div>
      {sublabel ? (
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">{sublabel}</div>
      ) : null}
    </div>
  );
}
