/**
 * [PARKED / LEGACY COMPONENT — NOT MOUNTED IN ACTIVE APP]
 * Superseded by active `PendulumWipeHero` + `LiquidGlassNavbar.tsx` + `liquid-glass-navbar.tsx`
 * in canonical repo `m3c07n05-code/Work-space-aap` (branch `main`).
 * Preserved solely for archival/historical reference without active runtime imports.
 */
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Menu,
  X,
  LayoutGrid,
  BookOpen,
  Blocks,
  Sparkles,
  Map,
  ServerCog,
  Compass,
  Briefcase,
  LogOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { closeWorkWindow } from '@/lib/crd-work-store';
import { enterMainApp, reopenIntroPortal } from '@/lib/intro-store';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import { motion, AnimatePresence } from 'framer-motion';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';
import NateeLogo from '@/components/common/NateeLogo';
import { FRONT_OFFICE_NAV_ITEMS } from '@/lib/navigation-registry';

export default function Navbar({ onSearchOpen, onLogout }) {
  const { tone, isDark, setDarkTheme } = useThemeTone();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (mobileOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [mobileOpen]);

  const scrollToHomeSection = (sectionId) => {
    closeWorkWindow();
    enterMainApp();
    setMobileOpen(false);
    if (location.pathname !== '/') {
      // Home.jsx consumes `state.scrollTo` after mount (no timing race).
      navigate('/', { state: { scrollTo: sectionId } });
      return;
    }
    dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
      targetId: sectionId,
      source: 'navbar',
    });
  };

  const isBackendMode =
    location.pathname.startsWith('/backend') || location.pathname.startsWith('/admin');

  const handleEnterBackendMode = () => {
    closeWorkWindow();
    enterMainApp();
    setMobileOpen(false);
    dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_BACKEND_MODE, {
      route: '/backend',
      source: 'navbar',
      execute: () => navigate('/backend'),
    });
  };

  const handleNavItemClick = (item) => {
    if (item.id === 'back-office') {
      handleEnterBackendMode();
      return;
    }
    if (item.mode === 'anchor') {
      scrollToHomeSection(item.target);
    } else {
      setMobileOpen(false);
      navigate(item.target);
    }
  };

  const getNavIcon = (id) => {
    switch (id) {
      case 'home-top':
        return <LayoutGrid className="h-3.5 w-3.5" />;
      case 'work-grid':
        return <Briefcase className="h-3.5 w-3.5" />;
      case 'workspace-hub':
        return <Blocks className="h-3.5 w-3.5" />;
      case 'work-plan':
        return <BookOpen className="h-3.5 w-3.5" />;
      case 'site-structure':
        return <Map className="h-3.5 w-3.5" />;
      case 'back-office':
        return <ServerCog className="h-3.5 w-3.5" />;
      default:
        return <LayoutGrid className="h-3.5 w-3.5" />;
    }
  };

  const isNavActive = (item) => {
    if (item.id === 'back-office') return isBackendMode;
    if (item.id === 'work-plan') return location.pathname.startsWith('/work/');
    if (item.id === 'site-structure') return location.pathname === '/site-map';
    if (item.id === 'home-top') return location.pathname === '/';
    return false;
  };

  return (
    <>
      <motion.header
        initial={{ y: -64 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.35 }}
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-card/95 backdrop-blur-xl shadow-sm border-b border-border/80'
            : 'bg-background/85 backdrop-blur-lg border-b border-border/50'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center h-[68px] md:h-[76px] gap-2">
            <div className="relative flex-1 min-w-0 flex items-center">
              <div
                className="flex items-center justify-start xl:justify-between gap-2.5 sm:gap-3 w-full overflow-x-auto overflow-y-hidden scrollbar-hide touch-pan-x py-1.5 pr-9 xl:pr-0"
                style={{ WebkitOverflowScrolling: 'touch' }}
                aria-label="แถบนำทางหลัก CRD WEB แบบชั้นเดียว (Single-Layer Navigation)"
              >
                {/* Brand Logo */}
                <div className="shrink-0">
                  <NateeLogo
                    to="/"
                    size="sm"
                    showSubtitle={true}
                    showSwitcher={true}
                    interactive={true}
                  />
                </div>

                {/* Single-Layer Unified Navigation Pills (Bento Design System) */}
                <nav
                  className="flex items-center gap-1.5 p-1 rounded-full bg-card/85 border border-border shadow-xs shrink-0"
                  aria-label="เมนูหลัก"
                >
                  {FRONT_OFFICE_NAV_ITEMS.map((item) => {
                    const active = isNavActive(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavItemClick(item)}
                        className={`h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                        }`}
                      >
                        {getNavIcon(item.id)}
                        <span>{item.name}</span>
                      </button>
                    );
                  })}
                </nav>

                {/* Right Utility Cluster */}
                <div className="flex items-center gap-1.5 p-1 rounded-full bg-card/85 border border-border shadow-xs shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_AI_COPILOT, {
                        source: 'navbar',
                      })
                    }
                    className="h-9 px-3.5 rounded-full text-xs font-semibold text-primary hover:bg-muted/80 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>Gemini AI</span>
                  </button>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full h-9 w-9 cursor-pointer shrink-0 hover:bg-muted/80"
                    onClick={onSearchOpen}
                    title="ค้นหาใน CRD WEB"
                    aria-label="ค้นหา"
                  >
                    <Search className="h-4 w-4" />
                  </Button>

                  <div className="shrink-0 flex items-center px-1">
                    <LiquidToggle
                      size={24}
                      tone={tone}
                      checked={isDark}
                      onCheckedChange={(checked) => setDarkTheme(checked)}
                      icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
                      label="สลับโหมดสว่างและมืด"
                    />
                  </div>

                  {onLogout && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full h-9 w-9 cursor-pointer shrink-0 hover:bg-rose-500/10 text-muted-foreground hover:text-rose-600"
                      onClick={onLogout}
                      title="ล็อกหน้าจอ / สลับ Gateway Token"
                      aria-label="ออกจากเซสชันโทเคน"
                    >
                      <LogOut className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 bottom-0 w-9 bg-gradient-to-l from-background/95 via-background/60 to-transparent xl:hidden"
              />
            </div>

            {/* Mobile Drawer Trigger */}
            <div className="shrink-0 flex items-center xl:hidden">
              <Button
                variant="outline"
                size="icon"
                className="rounded-full min-h-[44px] min-w-[44px] border-border/80 bg-card/90 hover:bg-muted shadow-xs cursor-pointer"
                onClick={() => setMobileOpen(true)}
                aria-label="เปิดเมนูหลัก"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] h-[100dvh] w-full bg-background/96 backdrop-blur-2xl flex flex-col xl:hidden"
          >
            <div className="shrink-0 flex items-center justify-between px-4 py-3.5 border-b border-border/70 bg-card/85">
              <NateeLogo
                to="/"
                size="sm"
                showSubtitle={false}
                showSwitcher={false}
                interactive={false}
              />
              <Button
                variant="outline"
                size="icon"
                className="rounded-full min-h-[44px] min-w-[44px] border-border/80 bg-card cursor-pointer"
                onClick={() => setMobileOpen(false)}
                aria-label="ปิดเมนูหลัก"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <nav
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-5 pb-[max(2.5rem,env(safe-area-inset-bottom))]"
              style={{ WebkitOverflowScrolling: 'touch' }}
              aria-label="เมนูหลักแนวตั้ง"
            >
              <div className="max-w-md mx-auto flex flex-col gap-2.5">
                {FRONT_OFFICE_NAV_ITEMS.map((item) => {
                  const active = isNavActive(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavItemClick(item)}
                      aria-current={active ? 'page' : undefined}
                      className={`bento-card w-full min-h-[52px] px-4 py-3 text-base font-semibold flex items-center justify-between cursor-pointer transition-all ${
                        active ? 'border-primary bg-primary/10 text-primary' : 'text-foreground'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span className="text-primary">{getNavIcon(item.id)}</span>
                        <span>{item.name}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {active ? 'กำลังใช้งาน' : '→'}
                      </span>
                    </button>
                  );
                })}

                <div className="my-2 border-t border-border/70" />

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    reopenIntroPortal('tilted-grid');
                  }}
                  className="bento-pill-btn w-full min-h-[50px] px-4 text-sm font-semibold text-foreground inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Compass className="h-4 w-4 text-cyan-500" />
                  <span>เปิดหน้า Intro 3D ก่อนเข้าแอพ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_AI_COPILOT, {
                      source: 'navbar-mobile',
                    });
                  }}
                  className="bento-pill-primary w-full min-h-[50px] px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>เปิด Gemini AI Copilot</span>
                </button>

                <Link
                  to="/about"
                  onClick={() => setMobileOpen(false)}
                  className="bento-pill-btn w-full min-h-[48px] px-4 text-sm font-medium text-muted-foreground inline-flex items-center justify-center"
                >
                  เกี่ยวกับระบบ CRD WEB
                </Link>

                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="bento-pill-btn w-full min-h-[48px] px-4 text-sm font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>ล็อกหน้าจอ / สลับ Gateway Token</span>
                  </button>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
