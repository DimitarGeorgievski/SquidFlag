'use client';

import { cn } from '@/lib/utils';
import * as React from 'react';

export type AlertVariant = 'default' | 'destructive';

export interface AlertProps {
  variant?: AlertVariant;
  className?: string;
  children: React.ReactNode;
}

export function Alert({ variant = 'default', children }: AlertProps) {
  const baseClasses = 'rounded-md px-4 py-2 text-sm';

  return (
    <div
      className={cn(
        baseClasses,
        variant === 'destructive' && 'bg-error/10 text-error-forground border border-error/20',
      )}
    >
      {children}
    </div>
  );
}
