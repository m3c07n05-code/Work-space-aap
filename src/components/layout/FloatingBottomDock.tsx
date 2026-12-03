import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Layers, ShieldCheck, Terminal } from 'lucide-react';
import {
  dispatchGatewayCategoryChange,
  type CrdGatewayCategory,
} from '@/lib/workspace-ui-store';

export interface FloatingBottomDockProps {
  activeCategory?: CrdGatewayCategory;
  onSelectCategory?: (category: CrdGatewayCategory) => void;
}

const DOCK_BOARDS: Array<{
  id: CrdGatewayCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'frontend', label: 'Front Office', icon: Layers },
  { id: 'backend', label: 'Back Office', icon: Terminal },
  { id: 'security', label: 'Security & Gateway', icon: ShieldCheck },
];

export default function FloatingBottomDock({
  activeCategory: controlledCategory,
  onSelectCategory,
}: FloatingBottomDockProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const resolvedCategory = React.useMemo<CrdGatewayCategory>(() => {
    if (controlledCategory) return controlledCategory;
    const params = new URLSearchParams(location.search);
    const cat = params.get('category');
    if (cat === 'frontend' || cat === 'backend' || cat === 'security') return cat;
    if (location.pathname.startsWith('/backend') || location.pathname.startsWith('/admin')) {
      return 'backend';
    }
    return 'frontend';
  }, [controlledCategory, location.pathname, location.search]);

  const handleSelect = (boardId: CrdGatewayCategory) => {
    if (onSelectCategory) {
      onSelectCategory(boardId);
    }
    if (
      location.pathname === '/' ||
      location.pathname.startsWith('/backend') ||
      location.pathname.startsWith('/admin')
    ) {
      dispatchGatewayCategoryChange(boardId, { scrollToWorkspace: false });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate(`/?category=${boardId}`);
    }
  };

  return (
    <nav
      aria-label="แถบสลับ 3 กระดานมือถือ CRD WEB"
      className="flex md:hidden fixed bottom-0 inset-x-0 z-[60] justify-center px-2.5 pt-2 pointer-events-none crd-mobile-bottom-nav"
    >
      <div className="pointer-events-auto w-full max-w-[calc(100vw-16px)] sm:max-w-md grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-white/92 dark:bg-slate-900/90 backdrop-blur-2xl border border-white dark:border-slate-700/80 shadow-[0_14px_36px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.98)] overflow-hidden">
        {DOCK_BOARDS.map((board) => {
          const Icon = board.icon;
          const active = resolvedCategory === board.id && (
            location.pathname === '/' ||
            location.pathname.startsWith('/backend') ||
            location.pathname.startsWith('/admin')
          );
          return (
            <button
              key={board.id}
              type="button"
              onClick={() => handleSelect(board.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] rounded-full flex flex-col items-center justify-center gap-0.5 px-2 text-[10px] leading-tight tracking-tight font-semibold transition-all cursor-pointer touch-manipulation select-none min-w-0 ${
                active
                  ? 'bg-indigo-600 text-white ring-2 ring-indigo-400/45 shadow-[0_6px_16px_rgba(79,70,229,0.34)]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/85 dark:hover:bg-slate-800/75 active:scale-95'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate max-w-full leading-none">{board.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
