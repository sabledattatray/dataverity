import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function Card({
  elevated = false,
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  const surfaceCls = elevated
    ? 'bg-[var(--dv-surface-elevated)] rounded-[var(--dv-radius-xl)] shadow-[var(--dv-shadow-md)]'
    : 'bg-[var(--dv-surface)] rounded-[var(--dv-radius-lg)] shadow-[var(--dv-shadow-sm)]';

  return (
    <div
      className={`border border-[var(--dv-border)] ${surfaceCls} ${PADDING_MAP[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
