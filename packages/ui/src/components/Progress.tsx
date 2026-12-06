import React from 'react';

export interface ProgressProps {
  value?: number;
  max?: number;
  label?: string;
  indeterminate?: boolean;
  className?: string;
}

export function Progress({
  value = 0,
  max = 100,
  label,
  indeterminate = false,
  className = '',
}: ProgressProps) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));

  return (
    <div className={`w-full ${className}`}>
      {label ? (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--dv-text-secondary)]">
          <span>{label}</span>
          {!indeterminate ? <span className="tabular-nums">{Math.round(pct)}%</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label ?? 'Progress'}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={indeterminate ? undefined : Math.round(value)}
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--dv-background-tertiary)]"
      >
        <div
          className={`h-full rounded-full bg-[var(--dv-primary)] transition-all duration-[var(--dv-duration-normal)] ${
            indeterminate ? 'w-1/3 animate-pulse' : ''
          }`}
          style={indeterminate ? undefined : { width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
