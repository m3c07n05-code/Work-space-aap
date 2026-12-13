import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import {
  LiquidNavbar,
  NimbusIcons,
  type LiquidNavItem,
  type NimbusFx,
} from '@/components/ui/liquid-glass-navbar';
import { useThemeTone } from '@/lib/use-theme-tone';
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
  icon: React.ReactNode;
  fx: NimbusFx;
}> = [
  { id: 'frontend', label: 'Front Office', icon: NimbusIcons.work, fx: 'pop' },
  { id: 'backend', label: 'Back Office', icon: NimbusIcons.grid, fx: 'spin' },
  {
    id: 'security',
    label: 'Security',
    icon: <ShieldCheck width={18} height={18} strokeWidth={1.8} aria-hidden="true" />,
    fx: 'wave',
  },
];

export default function FloatingBottomDock({
  activeCategory: controlledCategory,
  onSelectCategory,
}: FloatingBottomDockProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { tone } = useThemeTone();

  const isBoardRoute =
    location.pathname === '/' ||
    location.pathname.startsWith('/backend') ||
    location.pathname.startsWith('/admin');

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

  const activeIndex = isBoardRoute
    ? DOCK_BOARDS.findIndex((board) => board.id === resolvedCategory)
    : -1;

  const handleSelect = React.useCallback(
    (boardId: CrdGatewayCategory) => {
      if (onSelectCategory) {
        onSelectCategory(boardId);
      }
      if (isBoardRoute) {
        dispatchGatewayCategoryChange(boardId, { scrollToWorkspace: false });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate(`/?category=${boardId}`);
      }
    },
    [isBoardRoute, navigate, onSelectCategory]
  );

  const dockItems = React.useMemo<LiquidNavItem[]>(
    () =>
      DOCK_BOARDS.map((board) => ({
        id: `mobile-dock-board-${board.id}`,
        label: board.label,
        icon: board.icon,
        fx: board.fx,
        onClick: () => handleSelect(board.id),
      })),
    [handleSelect]
  );

  return (
    <div className="flex md:hidden fixed bottom-0 inset-x-0 z-[60] justify-center px-2 pt-2 pointer-events-none crd-mobile-bottom-nav">
      <div className="pointer-events-auto max-w-[calc(100vw-16px)] flex justify-center">
        <LiquidNavbar
          key={isBoardRoute ? 'mobile-dock-boards' : 'mobile-dock-other'}
          items={dockItems}
          active={activeIndex}
          tone={tone}
          compact={false}
          sound={false}
          ariaLabel="แถบสลับ 3 กระดานมือถือ CRD WEB"
          className="crd-bottom-dock-liquid"
        />
      </div>
    </div>
  );
}
