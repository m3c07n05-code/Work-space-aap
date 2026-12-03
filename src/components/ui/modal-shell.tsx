import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  titleArea: React.ReactNode;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  ariaLabel?: string;
  overlayClassName?: string;
  panelClassName?: string;
  headerClassName?: string;
  closeButtonClassName?: string;
  footerClassName?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  onClose,
  titleArea,
  headerActions,
  children,
  footer,
  ariaLabel,
  overlayClassName,
  panelClassName,
  headerClassName,
  closeButtonClassName,
  footerClassName,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-md animate-in fade-in duration-150',
        overlayClassName
      )}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={cn(
          'relative w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] rounded-3xl bg-white/92 dark:bg-slate-900/92 backdrop-blur-xl text-foreground border border-slate-200/90 dark:border-slate-700/80 shadow-[0_24px_64px_rgba(15,23,42,0.16)] flex flex-col overflow-hidden',
          panelClassName
        )}
      >
        <div
          className={cn(
            'px-4 sm:px-6 py-4 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3 shrink-0 min-w-0',
            headerClassName
          )}
        >
          <div className="min-w-0 flex-1">{titleArea}</div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className={cn(
                'p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
                closeButtonClassName
              )}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {children}

        {footer && (
          <div
            className={cn(
              'p-4 sm:px-6 bg-slate-50/75 dark:bg-slate-800/50 border-t border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3 shrink-0',
              footerClassName
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
