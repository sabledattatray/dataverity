import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  FileCode2,
  GitCompareArrows,
} from 'lucide-react';

export type StatusTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'schema'
  | 'reconciliation';

export interface StatusProps {
  tone: StatusTone;
  label: string;
  className?: string;
}

const TONE_MAP: Record<
  StatusTone,
  { Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; cls: string }
> = {
  success: {
    Icon: CheckCircle2,
    cls: 'text-[var(--dv-success)] bg-[var(--dv-success-surface)] border-[var(--dv-success)]/30',
  },
  warning: {
    Icon: AlertTriangle,
    cls: 'text-[var(--dv-warning)] bg-[var(--dv-warning-surface)] border-[var(--dv-warning)]/30',
  },
  danger: {
    Icon: XCircle,
    cls: 'text-[var(--dv-danger)] bg-[var(--dv-danger-surface)] border-[var(--dv-danger)]/30',
  },
  info: {
    Icon: Info,
    cls: 'text-[var(--dv-info)] bg-[var(--dv-info-surface)] border-[var(--dv-info)]/30',
  },
  schema: {
    Icon: FileCode2,
    cls: 'text-[var(--dv-schema)] bg-[var(--dv-schema-surface)] border-[var(--dv-schema)]/30',
  },
  reconciliation: {
    Icon: GitCompareArrows,
    cls: 'text-[var(--dv-reconciliation)] bg-[var(--dv-reconciliation-surface)] border-[var(--dv-reconciliation)]/30',
  },
};

/**
 * Accessible status badge: always renders both an icon and a text label (never color alone).
 */
export function Status({ tone, label, className = '' }: StatusProps) {
  const { Icon, cls } = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
      <span>{label}</span>
    </span>
  );
}
