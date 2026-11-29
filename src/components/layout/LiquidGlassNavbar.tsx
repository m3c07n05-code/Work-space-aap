import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Layers,
  LayoutDashboard,
  Printer,
  ServerCog,
  ArrowLeft,
  Search,
  LogOut,
  KeyRound,
} from 'lucide-react';
import NateeLogo from '@/components/common/NateeLogo';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import { useWorkStore } from '@/lib/crd-work-store';

interface LiquidGlassNavbarProps {
  onSearchOpen?: () => void;
  onLogout?: () => void;
  onOpenTokenModal?: () => void;
  isAuthenticated?: boolean;
}

interface NavTarget {
  id: 'hub' | 'work-1-9' | 'workspace' | 'work-4-print' | 'back-office';
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_TARGETS: NavTarget[] = [
  { id: 'hub', label: 'ศูนย์กลาง (Hub)', shortLabel: 'Hub', icon: Home },
  { id: 'work-1-9', label: 'WORK 1–9', shortLabel: 'WORK 1-9', icon: Layers },
  { id: 'workspace', label: 'Workspace', shortLabel: 'Workspace', icon: LayoutDashboard },
  { id: 'work-4-print', label: 'WORK 4 Print', shortLabel: 'Print W4', icon: Printer },
  { id: 'back-office', label: 'หลังบ้าน', shortLabel: 'หลังบ้าน', icon: ServerCog },
];

export default function LiquidGlassNavbar({
  onSearchOpen,
  onLogout,
  onOpenTokenModal,
  isAuthenticated = false,
}: LiquidGlassNavbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { tone, isDark, setDarkTheme } = useThemeTone();
  const { activeWorkId, setActiveWorkId } = useWorkStore();
  const [selectedTab, setSelectedTab] = React.useState<NavTarget['id']>(() =>
    location.pathname.startsWith('/backend') ? 'back-office' : 'hub'
  );

  const isBackendRoute = location.pathname.startsWith('/backend');
  const isSubRoute = location.pathname !== '/';

  React.useEffect(() => {
    if (location.pathname.startsWith('/backend')) {
      setSelectedTab('back-office');
    } else if (location.pathname === '/' && selectedTab === 'back-office') {
      setSelectedTab(activeWorkId === 4 ? 'work-4-print' : 'hub');
    }
  }, [location.pathname, activeWorkId, selectedTab]);

  const handleBack = () => {
    if (window.history.length > 1 && location.pathname !== '/') {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const scrollToElementImmediate = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (!el) return false;
    const headerOffset = window.innerWidth >= 768 ? 92 : 68;
    const targetTop = Math.max(
      0,
      el.getBoundingClientRect().top + window.scrollY - headerOffset
    );
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
    return true;
  };

  const handleTargetClick = (targetId: NavTarget['id']) => {
    setSelectedTab(targetId);

    if (targetId === 'back-office') {
      dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_BACKEND_MODE, {
        source: 'liquid-glass-navbar',
      });
      navigate('/backend');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (targetId === 'hub') {
      if (location.pathname !== '/') {
        navigate('/', { state: { scrollTop: true, ts: Date.now() } });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (targetId === 'work-1-9') {
      if (location.pathname !== '/') {
        navigate('/', { state: { scrollTo: 'work-isolated-panel', ts: Date.now() } });
      } else {
        scrollToElementImmediate('work-isolated-panel');
      }
      return;
    }

    if (targetId === 'workspace') {
      if (location.pathname !== '/') {
        navigate('/', { state: { scrollTo: 'active-work-control-panel', ts: Date.now() } });
      } else {
        scrollToElementImmediate('active-work-control-panel');
      }
      return;
    }

    if (targetId === 'work-4-print') {
      if (setActiveWorkId) setActiveWorkId(4);
      dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
        workId: 4,
        workName: 'WORK 4 ระบบจดหมาย / EMS เดิม',
        source: 'liquid-glass-navbar-work4',
        scrollTarget: false,
      });
      if (location.pathname !== '/') {
        navigate('/', {
          state: { scrollTo: 'work-isolated-panel', workId: 4, ts: Date.now() },
        });
      } else {
        scrollToElementImmediate('work-isolated-panel');
      }
    }
  };

  const isTargetActive = (targetId: NavTarget['id']) => {
    if (isBackendRoute) return targetId === 'back-office';
    return selectedTab === targetId;
  };

  return (
    <>
      {/* ==================================================================== */}
      {/* FLOATING TOP-LEFT ← BACK PILL BUTTON (Visible on non-root sub-routes) */}
      {/* ==================================================================== */}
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

      {/* ==================================================================== */}
      {/* DESKTOP FLOATING TOP PILL BAR (md:flex)                              */}
      {/* ==================================================================== */}
      <header className="hidden md:flex fixed top-4 inset-x-0 z-40 justify-center px-4 pointer-events-none">
        <nav
          aria-label="แถบนำทางหลัก CRD CENTER"
          className="pointer-events-auto max-w-6xl w-full flex items-center justify-between gap-3 rounded-full crd-glass-card px-3.5 py-2"
        >
          {/* Left: Brand Logo (Letters Only — No Dark Background Box) */}
          <div className="flex items-center gap-2.5 shrink-0 pl-2">
            <NateeLogo to="/" size="sm" showSubtitle={false} interactive={false} />
            <span className="hidden xl:inline-block text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
              CRD CENTER V2
            </span>
          </div>

          {/* Center: 5 Main Navigation Targets */}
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

          {/* Right: Search, LiquidToggle Theme & Logout */}
          <div className="flex items-center gap-2 shrink-0 pr-0.5">
            {onSearchOpen && (
              <button
                type="button"
                onClick={onSearchOpen}
                className="crd-btn-secondary !px-3"
                aria-label="ค้นหาเอกสารและขั้นตอน WORK"
                title="ค้นหา"
              >
                <Search className="h-4 w-4 shrink-0" />
              </button>
            )}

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

      {/* ==================================================================== */}
      {/* MOBILE COMPACT TOP BAR (md:hidden) — Theme, Search, Token/Logout     */}
      {/* ==================================================================== */}
      <div className="flex md:hidden fixed top-0 inset-x-0 z-40 items-center justify-between px-4 py-2.5 bg-white/75 dark:bg-slate-950/80 backdrop-blur-xl border-b border-white/80 dark:border-slate-800/80">
        <div className={`flex items-center gap-2 ${isSubRoute ? 'pl-24' : ''}`}>
          {!isSubRoute && (
            <NateeLogo to="/" size="sm" showSubtitle={false} interactive={false} />
          )}
          <span className="text-xs font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
            {isBackendRoute ? 'Back Office' : 'CRD CENTER V2'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onSearchOpen && (
            <button
              type="button"
              onClick={onSearchOpen}
              className="crd-btn-secondary !px-3"
              aria-label="ค้นหา"
            >
              <Search className="h-4 w-4" />
            </button>
          )}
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

      {/* ==================================================================== */}
      {/* iOS SAFARI RESPONSIVE BOTTOM PILL NAVIGATION BAR (md:hidden)         */}
      {/* Safe-area compliant: padding-bottom: max(12px, env(safe-area-inset)) */}
      {/* ==================================================================== */}
      <nav
        aria-label="แถบนำทางมือถือ CRD CENTER"
        className="flex md:hidden fixed bottom-0 inset-x-0 z-[60] justify-center px-3 pt-2 pointer-events-none crd-mobile-bottom-nav"
      >
        <div className="pointer-events-auto w-full max-w-md grid grid-cols-5 gap-1 p-1.5 rounded-full crd-glass-card shadow-[0_10px_32px_rgba(15,23,42,0.16)]">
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
                    ? 'bg-indigo-600 text-white shadow-sm'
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
