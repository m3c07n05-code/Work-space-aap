import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Home,
  KeyRound,
  Layers,
  LogOut,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import NateeLogo from '@/components/common/NateeLogo';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';
import {
  dispatchGatewayCategoryChange,
  type CrdGatewayCategory,
} from '@/lib/workspace-ui-store';

interface LiquidGlassNavbarProps {
  onSearchOpen?: () => void;
  onLogout?: () => void;
  onOpenTokenModal?: () => void;
  isAuthenticated?: boolean;
}

interface NavTarget {
  id: 'hub' | CrdGatewayCategory;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

// Strict CRD WEB navigation only — zero storefront items (New in / Women / Men / Search / Bag)
const NAV_TARGETS: NavTarget[] = [
  { id: 'hub', label: 'Gateway Hub', shortLabel: 'Hub', icon: Home },
  { id: 'frontend', label: 'Front-End · Work', shortLabel: 'Front-End', icon: Layers },
  { id: 'backend', label: 'Back-End · Scripts', shortLabel: 'Back-End', icon: Terminal },
  { id: 'security', label: 'Security & Rules', shortLabel: 'Security', icon: ShieldCheck },
];

export default function LiquidGlassNavbar({
  onLogout,
  onOpenTokenModal,
  isAuthenticated = false,
}: LiquidGlassNavbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { tone, isDark, setDarkTheme } = useThemeTone();

  const currentSearchCategory = React.useMemo<NavTarget['id']>(() => {
    const params = new URLSearchParams(location.search);
    const cat = params.get('category');
    if (cat === 'frontend' || cat === 'backend' || cat === 'security') return cat;
    if (location.pathname.startsWith('/backend') || location.pathname.startsWith('/admin')) {
      const view = params.get('view');
      if (view === 'stop-gates' || view === '3d-view') return 'security';
      return 'backend';
    }
    return 'hub';
  }, [location.pathname, location.search]);

  const [selectedTab, setSelectedTab] = React.useState<NavTarget['id']>(currentSearchCategory);

  React.useEffect(() => {
    setSelectedTab(currentSearchCategory);
  }, [currentSearchCategory]);

  const isSubRoute = location.pathname !== '/';

  const handleBack = () => {
    if (window.history.length > 1 && location.pathname !== '/') {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleTargetClick = (targetId: NavTarget['id']) => {
    setSelectedTab(targetId);

    if (targetId === 'hub') {
      if (location.pathname !== '/') {
        navigate('/', { state: { scrollTop: true, ts: Date.now() } });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (location.pathname === '/' || location.pathname.startsWith('/backend')) {
      dispatchGatewayCategoryChange(targetId, { scrollToWorkspace: true });
    } else {
      navigate(`/?category=${targetId}`, {
        state: { category: targetId, scrollTo: 'crd-category-workspace', ts: Date.now() },
      });
    }
  };

  const isTargetActive = (targetId: NavTarget['id']) => selectedTab === targetId;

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

      {/* Desktop Top Floating Pill Navbar */}
      <header className="hidden md:flex fixed top-4 inset-x-0 z-40 justify-center px-4 pointer-events-none">
        <nav
          aria-label="แถบนำทางหลัก CRD WEB"
          className="pointer-events-auto max-w-6xl w-full flex items-center justify-between gap-3 rounded-full crd-glass-card px-3.5 py-2"
        >
          <div className="flex items-center gap-2.5 shrink-0 pl-2">
            <NateeLogo to="/" size="sm" showSubtitle={false} interactive={false} />
            <span className="hidden xl:inline-block text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
              CRD WEB GATEWAY
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
            {NAV_TARGETS.map((target) => {
              const Icon = target.icon;
              const active = isTargetActive(target.id);
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => handleTargetClick(target.id)}
                  className={
                    active
                      ? 'crd-btn-primary whitespace-nowrap shrink-0'
                      : 'crd-btn-secondary whitespace-nowrap shrink-0'
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{target.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0 pr-0.5">
            <div className="flex items-center px-2 py-1 rounded-full bg-white/70 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
              <LiquidToggle
                size={24}
                tone={tone}
                checked={isDark}
                onCheckedChange={(checked) => setDarkTheme(checked)}
                icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
                label="สลับโหมดสว่างและมืด"
              />
            </div>

            {isAuthenticated && onLogout ? (
              <button
                type="button"
                onClick={onLogout}
                className="crd-btn-secondary !px-3.5 text-rose-600 dark:text-rose-400"
                title="ออกจากเซสชัน Gateway"
                aria-label="ออกจากระบบ"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">ออก</span>
              </button>
            ) : onOpenTokenModal ? (
              <button
                type="button"
                onClick={onOpenTokenModal}
                className="crd-btn-secondary !px-3.5 text-indigo-600 dark:text-indigo-400"
                title="ตั้งค่าโทเคน Gateway / ลิงก์ /exec"
                aria-label="ตั้งค่าโทเคน"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">โทเคน</span>
              </button>
            ) : null}
          </div>
        </nav>
      </header>

      {/* Mobile Compact Top Bar */}
      <div className="flex md:hidden fixed top-0 inset-x-0 z-40 items-center justify-between px-4 py-2.5 bg-white/80 dark:bg-slate-950/85 backdrop-blur-xl border-b border-white/80 dark:border-slate-800/80">
        <div className={`flex items-center gap-2 min-w-0 ${isSubRoute ? 'pl-24' : ''}`}>
          {!isSubRoute && (
            <NateeLogo to="/" size="sm" showSubtitle={false} interactive={false} />
          )}
          <span className="text-xs font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
            CRD WEB
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LiquidToggle
            size={24}
            tone={tone}
            checked={isDark}
            onCheckedChange={(checked) => setDarkTheme(checked)}
            icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
            label="สลับโหมดสว่างและมืด"
          />
          {isAuthenticated && onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              className="crd-btn-secondary !px-3 text-rose-600 dark:text-rose-400"
              aria-label="ออกจากระบบ"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : onOpenTokenModal ? (
            <button
              type="button"
              onClick={onOpenTokenModal}
              className="crd-btn-secondary !px-3 text-indigo-600 dark:text-indigo-400"
              aria-label="ตั้งค่าโทเคน"
            >
              <KeyRound className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Mobile Bottom Pill Navigation Bar (4 CRD WEB Categories) */}
      <nav
        aria-label="แถบนำทางมือถือ CRD WEB"
        className="flex md:hidden fixed bottom-0 inset-x-0 z-[60] justify-center px-3 pt-2 pointer-events-none crd-mobile-bottom-nav"
      >
        <div className="pointer-events-auto w-full max-w-md grid grid-cols-4 gap-1 p-1.5 rounded-full crd-glass-card shadow-[0_10px_32px_rgba(15,23,42,0.16)]">
          {NAV_TARGETS.map((target) => {
            const Icon = target.icon;
            const active = isTargetActive(target.id);
            return (
              <button
                key={target.id}
                type="button"
                onClick={() => handleTargetClick(target.id)}
                className={`min-h-[44px] rounded-full flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold transition-all cursor-pointer touch-manipulation select-none ${
                  active
                    ? 'bg-[#141414] text-[#ece7dd] shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/80 active:scale-95'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-full leading-none">{target.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
