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
        'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-150',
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
          'bento-card relative w-full max-w-3xl max-h-[90vh] bg-card text-foreground border border-border flex flex-col overflow-hidden',
          panelClassName
        )}
      >
        <div
          className={cn(
            'px-6 py-4 bg-muted/40 border-b border-border flex items-center justify-between gap-3',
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
                'p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors cursor-pointer',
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
              'p-4 sm:px-6 bg-muted/30 border-t border-border flex items-center justify-between gap-3',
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
