import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  KeyRound,
  Layers,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import NateeLogo from '@/components/common/NateeLogo';
import {
  LiquidNavbar,
  type LiquidNavItem,
  type NimbusFx,
} from '@/components/ui/liquid-glass-navbar';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';
import {
  dispatchGatewayCategoryChange,
  useCrdGateSync,
  type CrdGatewayCategory,
} from '@/lib/workspace-ui-store';

export interface LiquidGlassNavbarProps {
  activeCategory?: CrdGatewayCategory;
  onSelectCategory?: (category: CrdGatewayCategory) => void;
  onOpenGatewayModal?: () => void;
  onSearchOpen?: () => void;
  onLogout?: () => void;
  onOpenTokenModal?: () => void;
  isAuthenticated?: boolean;
  gatewayReady?: boolean;
}

interface NavTarget {
  id: CrdGatewayCategory;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  fx: NimbusFx;
}

const BOARD_TARGETS: NavTarget[] = [
  { id: 'frontend', label: 'Front Office', shortLabel: 'Front Office', icon: Layers, fx: 'pop' },
  { id: 'backend', label: 'Back Office', shortLabel: 'Back Office', icon: Terminal, fx: 'spin' },
  { id: 'security', label: 'Security & Gateway', shortLabel: 'Security & Gateway', icon: ShieldCheck, fx: 'wave' },
];

export default function LiquidGlassNavbar({
  activeCategory: controlledCategory,
  onSelectCategory,
  onOpenGatewayModal,
  onOpenTokenModal,
  isAuthenticated = false,
  gatewayReady = false,
}: LiquidGlassNavbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { tone, isDark, setDarkTheme } = useThemeTone();
  const gateSync = useCrdGateSync();

  const currentSearchCategory = React.useMemo<CrdGatewayCategory>(() => {
    if (controlledCategory) return controlledCategory;
    const params = new URLSearchParams(location.search);
    const cat = params.get('category');
    if (cat === 'frontend' || cat === 'backend' || cat === 'security') return cat;
    if (location.pathname.startsWith('/backend') || location.pathname.startsWith('/admin')) {
      const view = params.get('view');
      if (view === 'stop-gates') return 'security';
      return 'backend';
    }
    return 'frontend';
  }, [controlledCategory, location.pathname, location.search]);

  const [selectedTab, setSelectedTab] = React.useState<CrdGatewayCategory>(currentSearchCategory);

  React.useEffect(() => {
    setSelectedTab(currentSearchCategory);
  }, [currentSearchCategory]);

  const isMainBoardRoute =
    location.pathname === '/' ||
    location.pathname.startsWith('/backend') ||
    location.pathname.startsWith('/admin');
  const isSubRoute = !isMainBoardRoute;

  const handleBack = () => {
    if (window.history.length > 1 && location.pathname !== '/') {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleTargetClick = React.useCallback(
    (targetId: CrdGatewayCategory) => {
      setSelectedTab(targetId);
      if (onSelectCategory) {
        onSelectCategory(targetId);
      }

      if (isMainBoardRoute) {
        dispatchGatewayCategoryChange(targetId, { scrollToWorkspace: false });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate(`/?category=${targetId}`, {
          state: { category: targetId, ts: Date.now() },
        });
      }
    },
    [isMainBoardRoute, navigate, onSelectCategory]
  );

  const activeBoardIndex = isMainBoardRoute
    ? BOARD_TARGETS.findIndex((t) => t.id === selectedTab)
    : -1;

  const desktopBoardItems = React.useMemo<LiquidNavItem[]>(
    () =>
      BOARD_TARGETS.map((target) => {
        const Icon = target.icon;
        return {
          id: `desktop-nav-board-${target.id}`,
          label: target.label,
          icon: <Icon className="h-[18px] w-[18px]" aria-hidden="true" />,
          fx: target.fx,
          onClick: () => handleTargetClick(target.id),
        };
      }),
    [handleTargetClick]
  );

  const handleGatewayTrigger = onOpenGatewayModal ?? onOpenTokenModal;
  const isGatewayConnected = gateSync.gatewayReady || gatewayReady || isAuthenticated;
  const isUnlocked = gateSync.isUnlocked && isGatewayConnected;
  const navStatusLabel = !isGatewayConnected
    ? 'ล็อกอยู่'
    : isUnlocked
    ? 'พร้อมใช้'
    : 'รอยืนยัน';
  const navPillTone = isUnlocked
    ? '!border-emerald-500/40 !bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
    : isGatewayConnected
    ? '!border-amber-500/40 !bg-amber-500/12 text-amber-700 dark:text-amber-300'
    : '!border-rose-500/35 !bg-rose-500/10 text-rose-700 dark:text-rose-300';
  const navDotTone = isUnlocked
    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
    : isGatewayConnected
    ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.65)]'
    : 'bg-rose-500';

  return (
    <>
      {isSubRoute && (
        <div className="fixed top-4 left-4 z-50">
          <button
            type="button"
            onClick={handleBack}
            className="crd-btn-secondary shadow-md"
            aria-label="ย้อนกลับหน้าหลัก"
          >
            <ArrowLeft className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Back</span>
          </button>
        </div>
      )}

      {/* Desktop Top Floating Frosted-White Capsule */}
      <header className="crd-desktop-top-nav hidden md:flex fixed top-3.5 inset-x-0 z-40 justify-center pointer-events-none">
        <div className="max-w-[min(94vw,2240px)] w-full mx-auto px-4 sm:px-6 lg:px-10">
          <div
            className="pointer-events-auto w-full flex items-center justify-between gap-4 rounded-full bg-white/88 dark:bg-slate-900/86 backdrop-blur-xl border border-white/95 dark:border-slate-700/75 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.96)] px-4 lg:px-6 py-2"
          >
            <div className="flex items-center gap-3 shrink-0 pl-1">
              <NateeLogo to="/" size="sm" showSubtitle={false} interactive={false} />
              <span className="hidden lg:inline-block text-sm xl:text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                CRD WEB
              </span>
            </div>

            <div className="flex items-center justify-center min-w-0 overflow-x-auto scrollbar-hide py-0.5">
              <LiquidNavbar
                key={isMainBoardRoute ? 'desktop-top-boards' : 'desktop-top-other'}
                items={desktopBoardItems}
                active={activeBoardIndex}
                tone={tone}
                compact={false}
                sound={false}
                ariaLabel="แถบนำทางหลัก CRD WEB 3 กระดาน"
                className="crd-top-board-liquid"
              />
            </div>

            <div className="flex items-center gap-2.5 shrink-0 pr-0.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex items-center justify-center h-10 w-10 rounded-full bg-white/85 dark:bg-slate-800/80 border border-slate-200/85 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 transition-colors shadow-2xs"
                title="รีเฟรชแอป"
                aria-label="รีเฟรชแอป"
              >
                <RefreshCw className="h-4 w-4" />
              </button>

              <div className="flex items-center px-2.5 py-1.5 rounded-full bg-white/85 dark:bg-slate-800/80 border border-slate-200/85 dark:border-slate-700/70 shadow-2xs">
                <LiquidToggle
                  size={26}
                  tone={tone}
                  checked={isDark}
                  onCheckedChange={(checked) => setDarkTheme(checked)}
                  icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
                  label="สลับโหมดสว่างและมืด"
                />
              </div>

              {handleGatewayTrigger && (
                <button
                  type="button"
                  onClick={handleGatewayTrigger}
                  data-navbar-gateway-status
                  className={`crd-btn-secondary !h-10 !min-h-[40px] !px-4 md:text-sm font-semibold whitespace-nowrap ${navPillTone}`}
                  title="ตั้งค่า Gateway"
                  aria-label="ตั้งค่า Gateway"
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${navDotTone}`} />
                  <KeyRound className="h-4 w-4 shrink-0" />
                  <span className="hidden lg:inline">{navStatusLabel}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Compact Frosted-White Top Bar */}
      <div className="flex md:hidden fixed top-0 inset-x-0 z-40 items-center justify-between gap-2 px-3 py-2 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 shadow-[0_6px_22px_rgba(15,23,42,0.06)]">
        <div className={`flex items-center gap-2 min-w-0 ${isSubRoute ? 'pl-24' : ''}`}>
          {!isSubRoute && (
            <NateeLogo to="/" size="sm" showSubtitle={false} interactive={false} />
          )}
          <span className="text-xs font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
            CRD WEB
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex items-center justify-center h-8 w-8 rounded-full bg-white/85 dark:bg-slate-800/80 border border-slate-200/85 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 active:scale-95 transition-transform"
            title="รีเฟรชแอป"
            aria-label="รีเฟรชแอป"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <LiquidToggle
            size={24}
            tone={tone}
            checked={isDark}
            onCheckedChange={(checked) => setDarkTheme(checked)}
            icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
            label="สลับโหมดสว่างและมืด"
          />
          {handleGatewayTrigger && (
            <button
              type="button"
              onClick={handleGatewayTrigger}
              data-navbar-gateway-status
              className={`crd-btn-secondary !h-9 !min-h-[36px] !px-2.5 text-[11px] font-semibold ${navPillTone}`}
              aria-label="ตั้งค่า Gateway"
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${navDotTone}`} />
              <KeyRound className="h-3.5 w-3.5 shrink-0" />
              <span>{navStatusLabel}</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
