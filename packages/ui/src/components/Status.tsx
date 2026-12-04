import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info';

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
    cls: 'text-[var(--color-success)] bg-[var(--color-success-bg)] border-[var(--color-success)]/30',
  },
  warning: {
    Icon: AlertTriangle,
    cls: 'text-[var(--color-warning)] bg-[var(--color-warning-bg)] border-[var(--color-warning)]/30',
  },
  danger: {
    Icon: XCircle,
    cls: 'text-[var(--color-danger)] bg-[var(--color-danger-bg)] border-[var(--color-danger)]/30',
  },
  info: {
    Icon: Info,
    cls: 'text-[var(--color-info)] bg-[var(--color-info-bg)] border-[var(--color-border)]',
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
