import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`rounded-[var(--dv-radius-lg)] border border-dashed border-[var(--dv-border-strong)] bg-[var(--dv-background-secondary)] px-6 py-10 text-center ${className}`}
    >
      {icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--dv-radius-md)] bg-[var(--dv-surface-brand)] text-[var(--dv-primary)]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[var(--dv-text-primary)]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--dv-text-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-4 flex justify-center gap-2">{action}</div> : null}
    </div>
  );
}
