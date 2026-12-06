import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const ALERT_MAP: Record<
  AlertTone,
  { Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; cls: string }
> = {
  info: {
    Icon: Info,
    cls: 'bg-[var(--dv-info-surface)] border-[var(--dv-info)]/30 text-[var(--dv-text-primary)]',
  },
  success: {
    Icon: CheckCircle2,
    cls: 'bg-[var(--dv-success-surface)] border-[var(--dv-success)]/30 text-[var(--dv-text-primary)]',
  },
  warning: {
    Icon: AlertTriangle,
    cls: 'bg-[var(--dv-warning-surface)] border-[var(--dv-warning)]/30 text-[var(--dv-text-primary)]',
  },
  danger: {
    Icon: XCircle,
    cls: 'bg-[var(--dv-danger-surface)] border-[var(--dv-danger)]/30 text-[var(--dv-text-primary)]',
  },
};

const ICON_COLOR: Record<AlertTone, string> = {
  info: 'text-[var(--dv-info)]',
  success: 'text-[var(--dv-success)]',
  warning: 'text-[var(--dv-warning)]',
  danger: 'text-[var(--dv-danger)]',
};

export function Alert({ tone = 'info', title, children, className = '' }: AlertProps) {
  const { Icon, cls } = ALERT_MAP[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-[var(--dv-radius-md)] border px-4 py-3 text-sm ${cls} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLOR[tone]}`} aria-hidden={true} />
      <div className="min-w-0 flex-1">
        {title ? <div className="font-semibold mb-0.5">{title}</div> : null}
        <div className="text-[var(--dv-text-secondary)]">{children}</div>
      </div>
    </div>
  );
}
