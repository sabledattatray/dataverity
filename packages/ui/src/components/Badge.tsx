import React from 'react';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'schema' | 'reconciliation';

export interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--dv-neutral-surface)] text-[var(--dv-neutral)] border-[var(--dv-border)]',
  brand: 'bg-[var(--dv-surface-brand)] text-[var(--dv-primary)] border-[var(--dv-primary)]/25',
  success: 'bg-[var(--dv-success-surface)] text-[var(--dv-success)] border-[var(--dv-success)]/25',
  warning: 'bg-[var(--dv-warning-surface)] text-[var(--dv-warning)] border-[var(--dv-warning)]/25',
  danger: 'bg-[var(--dv-danger-surface)] text-[var(--dv-danger)] border-[var(--dv-danger)]/25',
  schema: 'bg-[var(--dv-schema-surface)] text-[var(--dv-schema)] border-[var(--dv-schema)]/25',
  reconciliation:
    'bg-[var(--dv-reconciliation-surface)] text-[var(--dv-reconciliation)] border-[var(--dv-reconciliation)]/25',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--dv-radius-sm)] border text-xs font-medium leading-tight ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
