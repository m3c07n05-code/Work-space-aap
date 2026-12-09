import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  KeyRound,
  Layers,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import NateeLogo from '@/components/common/NateeLogo';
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
}

const BOARD_TARGETS: NavTarget[] = [
  { id: 'frontend', label: 'Front Office', shortLabel: 'Front Office', icon: Layers },
  { id: 'backend', label: 'Back Office', shortLabel: 'Back Office', icon: Terminal },
  { id: 'security', label: 'Security & Gateway', shortLabel: 'Security & Gateway', icon: ShieldCheck },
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

  const handleTargetClick = (targetId: CrdGatewayCategory) => {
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
  };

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
      <header className="hidden md:flex fixed top-3.5 inset-x-0 z-40 justify-center pointer-events-none">
        <div className="max-w-[1680px] w-full mx-auto px-4 sm:px-6 lg:px-10">
          <nav
            aria-label="แถบนำทางหลัก CRD WEB 3 กระดาน"
            className="pointer-events-auto w-full flex items-center justify-between gap-3 rounded-full bg-white/88 dark:bg-slate-900/86 backdrop-blur-xl border border-white/95 dark:border-slate-700/75 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.96)] px-4 lg:px-5 py-2"
          >
          <div className="flex items-center gap-2.5 shrink-0 pl-1.5">
            <NateeLogo to="/" size="sm" showSubtitle={false} interactive={false} />
            <span className="hidden xl:inline-block text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
              CRD WEB
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide p-0.5 rounded-full bg-slate-100/75 dark:bg-slate-800/70 border border-slate-200/75 dark:border-slate-700/70">
            {BOARD_TARGETS.map((target) => {
              const Icon = target.icon;
              const active = isMainBoardRoute && selectedTab === target.id;
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => handleTargetClick(target.id)}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'h-9 px-4 rounded-full inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap shrink-0 bg-indigo-600 text-white ring-2 ring-indigo-400/45 shadow-[0_6px_18px_-4px_rgba(79,70,229,0.55)] cursor-pointer transition-all'
                      : 'h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-600 dark:text-slate-300 hover:bg-white/90 dark:hover:bg-slate-700/70 hover:text-slate-950 dark:hover:text-white cursor-pointer transition-all'
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{target.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0 pr-0.5">
            <div className="flex items-center px-2 py-1 rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200/85 dark:border-slate-700/70 shadow-2xs">
              <LiquidToggle
                size={24}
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
                className={`crd-btn-secondary !h-9 !min-h-[36px] !px-3.5 font-semibold ${navPillTone}`}
                title="ตั้งค่า Gateway"
                aria-label="ตั้งค่า Gateway"
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${navDotTone}`} />
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">{navStatusLabel}</span>
              </button>
            )}
          </div>
          </nav>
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
