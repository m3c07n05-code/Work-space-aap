import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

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
        'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/35 backdrop-blur-md animate-fade-in',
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
          'relative w-full max-w-3xl max-h-[90vh] rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-3xl border border-white/90 dark:border-slate-800 shadow-[0_24px_60px_-12px_rgba(20,50,110,0.22)] flex flex-col overflow-hidden text-[#14243A] dark:text-white',
          panelClassName
        )}
      >
        <div
          className={cn(
            'px-6 py-5 bg-white/80 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3',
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
                'p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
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
              'p-4 sm:px-6 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between',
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
