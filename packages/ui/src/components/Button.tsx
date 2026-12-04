import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const sizeCls = size === 'sm' ? 'px-3 py-1.5 text-sm min-h-8' : 'px-4 py-2 text-sm min-h-10';
  const variantCls = {
    primary:
      'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]',
    secondary:
      'bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]',
    danger: 'bg-[var(--color-danger)] text-white hover:opacity-90',
    ghost: 'bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]',
  }[variant];

  return (
    <button type={type} className={`${base} ${sizeCls} ${variantCls} ${className}`} {...props}>
      {children}
    </button>
  );
}
