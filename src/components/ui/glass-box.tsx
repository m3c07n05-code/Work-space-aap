import React from 'react';
import { cn } from '@/lib/utils';

export interface GlassBoxProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'highlight' | 'frosted' | 'subtle';
  interactive?: boolean;
  className?: string;
}

/**
 * GlassBox — Minimal 3D Bento-Card container for canonical `m3c07n05-code/Work-space-aap` (harmonized with CRD-WEB theme tokens).
 */
export const GlassBox = React.forwardRef<HTMLDivElement, GlassBoxProps>(
  ({ children, variant = 'default', interactive = false, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'bento-card relative transition-all duration-200',
          variant === 'highlight' && 'border-indigo-500/70 ring-2 ring-indigo-500/15',
          variant === 'subtle' && 'bg-card/80',
          interactive && 'hover:-translate-y-0.5 cursor-pointer',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

GlassBox.displayName = 'GlassBox';
export default GlassBox;
