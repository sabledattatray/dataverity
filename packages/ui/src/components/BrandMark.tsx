import React from 'react';

export interface BrandMarkProps {
  variant?: 'primary' | 'compact' | 'icon' | 'monochrome';
  size?: number;
  className?: string;
}

/**
 * DataVerity Precision Blue Logo System (PRD §3.4).
 * Crisp geometric verification shield legible down to 16px without unnecessary gradients.
 */
export function BrandMark({ variant = 'primary', size = 28, className = '' }: BrandMarkProps) {
  const isMono = variant === 'monochrome';
  const shieldFill = isMono ? 'currentColor' : 'var(--dv-primary)';
  const checkStroke = isMono ? 'var(--dv-background)' : 'var(--dv-primary-foreground)';

  const icon = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden={true}
      className="shrink-0"
    >
      <path
        d="M12 2.5L4.5 5.6V11.4C4.5 16.45 7.68 20.98 12 22.25C16.32 20.98 19.5 16.45 19.5 11.4V5.6L12 2.5Z"
        fill={shieldFill}
      />
      <path
        d="M8.75 12.1L10.95 14.3L15.45 9.65"
        stroke={checkStroke}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{icon}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {icon}
      <span
        className={`font-display font-extrabold tracking-tight text-[var(--dv-text-primary)] ${
          variant === 'compact' ? 'text-base' : 'text-lg'
        }`}
      >
        DataVerity
      </span>
    </span>
  );
}
