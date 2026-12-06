import React from 'react';

export interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = 'h-4 w-full' }: SkeletonProps) {
  return (
    <div
      aria-hidden={true}
      className={`animate-pulse rounded-[var(--dv-radius-sm)] bg-[var(--dv-background-tertiary)] ${className}`}
    />
  );
}
