import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'hero';
  loading?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-3 py-1.5 text-sm min-h-8',
  md: 'px-4 py-2 text-sm min-h-10',
  lg: 'px-5 py-2.5 text-sm min-h-12',
  hero: 'px-6 py-3 text-base min-h-[52px]',
};

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--dv-primary)] text-[var(--dv-primary-foreground)] hover:bg-[var(--dv-primary-hover)] active:bg-[var(--dv-primary-active)] shadow-[var(--dv-shadow-sm)]',
  secondary:
    'bg-[var(--dv-surface)] text-[var(--dv-text-primary)] border border-[var(--dv-border-strong)] hover:bg-[var(--dv-surface-hover)]',
  danger: 'bg-[var(--dv-danger)] text-white hover:opacity-90',
  ghost: 'bg-transparent text-[var(--dv-text-secondary)] hover:bg-[var(--dv-background-tertiary)]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-[var(--dv-radius-md)] transition-colors duration-[var(--dv-duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden={true} /> : null}
      {children}
    </button>
  );
}
