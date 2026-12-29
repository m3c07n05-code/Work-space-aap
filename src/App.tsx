import React, { useCallback, useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Analytics } from '@vercel/analytics/react';
import { queryClientInstance } from '@/lib/query-client';
import { Toaster } from '@/components/ui/toaster';
import { backendGateway } from '@/services/backendGateway';
import LiquidGlassNavbar from '@/components/layout/LiquidGlassNavbar';
import FloatingBottomDock from '@/components/layout/FloatingBottomDock';
import Footer from '@/components/layout/Footer';
import CrdCategoryWorkspace from '@/components/gateway/CrdCategoryWorkspace';
import { BackendGatewayModal } from '@/components/BackendGatewayModal';
import { PayloadLogsModal } from '@/components/PayloadLogsModal';
import SearchOverlay from '@/components/search/SearchOverlay';
import WorkWindowModal from '@/components/crd/WorkWindowModal';
import GoogleDriveExportModal from '@/components/drive/GoogleDriveExportModal';
import UserBackendConfigModal from '@/components/crd/UserBackendConfigModal';
import GeminiCopilotBento from '@/components/crd/GeminiCopilotBento';
import MobileWorkHubPage from '@/pages/MobileWorkHubPage';
import BranchFormsPortalPage from '@/pages/BranchFormsPortalPage';
import About from '@/pages/About';
import SiteMap from '@/pages/SiteMap';
import WorkPlanPage from '@/pages/WorkPlanPage';
import { LiffProvider } from '@/context/LiffContext';
import { useDriveModal } from '@/lib/drive-store';
import { useBackendModal } from '@/lib/backend-store';
import { setActiveWorkId, useWorkStore } from '@/lib/crd-work-store';
import {
  useGatewayCategoryEvent,
  useOpenGatewayModalEvent,
  type CrdGatewayCategory,
} from '@/lib/workspace-ui-store';
import { ROUTE_REGISTRY } from './lib/navigation-registry';
import { focusBoardElement } from '@/lib/board-tabs';

export { ROUTE_REGISTRY };

const ArchitecturePreviewPage = React.lazy(
  () => import('@/pages/ArchitecturePreviewPage')
);

const Work9IndividualLetterStudio = React.lazy(
  () => import('@/components/work/Work9IndividualLetterStudio')
);

function resolveBoardCategory(
  pathname: string,
  params: URLSearchParams
): CrdGatewayCategory {
  const cat = params.get('category');
  if (cat === 'frontend' || cat === 'backend' || cat === 'security') {
    return cat;
  }
  if (pathname.startsWith('/backend') || pathname.startsWith('/admin')) {
    const view = params.get('view');
    if (view === 'stop-gates') return 'security';
    return 'backend';
  }
  return 'frontend';
}

function WorkspaceShell() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState<CrdGatewayCategory>(() =>
    resolveBoardCategory(location.pathname, searchParams)
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [gatewayReady, setGatewayReady] = useState<boolean>(
    () => backendGateway.hasGatewayUrl() && backendGateway.hasGatewayToken()
  );

  const { isOpen: driveOpen, close: closeDrive } = useDriveModal();
  const { isOpen: backendOpen, close: closeBackend } = useBackendModal();
  const { activeWorkId } = useWorkStore();

  useOpenGatewayModalEvent(
    useCallback(() => {
      setIsGatewayModalOpen(true);
    }, [])
  );

  useEffect(() => {
    const unsubscribe = backendGateway.onConfigChange(() => {
      setGatewayReady(
        backendGateway.hasGatewayUrl() && backendGateway.hasGatewayToken()
      );
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (
      paramCat === 'frontend' ||
      paramCat === 'backend' ||
      paramCat === 'security'
    ) {
      setActiveCategory(paramCat);
    } else if (
      location.pathname.startsWith('/backend') ||
      location.pathname.startsWith('/admin')
    ) {
      const view = searchParams.get('view');
      setActiveCategory(view === 'stop-gates' ? 'security' : 'backend');
    }
  }, [location.pathname, searchParams]);

  const handleCategoryChange = useCallback(
    (
      nextCat: CrdGatewayCategory,
      options: { scrollToWorkspace?: boolean } = {}
    ) => {
      setActiveCategory(nextCat);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (prev.get('category') !== nextCat) next.delete('tab');
          next.set('category', nextCat);
          return next;
        },
        { replace: true }
      );

      if (options.scrollToWorkspace) {
        setTimeout(() => {
          const el = document.getElementById('crd-category-workspace');
          if (el) {
            const headerOffset = window.innerWidth >= 768 ? 104 : 68;
            const top = Math.max(
              0,
              el.getBoundingClientRect().top + window.scrollY - headerOffset
            );
            window.scrollTo({ top, behavior: 'smooth' });
          }
        }, 120);
      }
    },
    [setSearchParams]
  );

  useGatewayCategoryEvent(
    useCallback(
      (payload) => {
        handleCategoryChange(payload.category, {
          scrollToWorkspace: payload.scrollToWorkspace,
        });
      },
      [handleCategoryChange]
    )
  );

  useEffect(() => {
    const navState = location.state as {
      category?: CrdGatewayCategory;
      workId?: number;
      scrollTop?: boolean;
      scrollTo?: string;
    } | null;
    if (!navState) return;

    if (
      navState.category === 'frontend' ||
      navState.category === 'backend' ||
      navState.category === 'security'
    ) {
      setActiveCategory(navState.category);
    }

    if (typeof navState.workId === 'number') {
      setActiveWorkId(navState.workId);
      setActiveCategory('frontend');
    }

    if (navState.scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (navState.scrollTo) {
      const targetId = navState.scrollTo;
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          const headerOffset = window.innerWidth >= 768 ? 92 : 68;
          const top = Math.max(
            0,
            el.getBoundingClientRect().top + window.scrollY - headerOffset
          );
          window.scrollTo({ top, behavior: 'smooth' });
        } else {
          focusBoardElement(targetId);
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  const workspaceElement = (
    <CrdCategoryWorkspace
      activeCategory={activeCategory}
      onSelectCategory={(nextCat) => handleCategoryChange(nextCat)}
    />
  );

  return (
    <div
      id="app"
      className="min-h-[100dvh] w-full overflow-x-hidden flex flex-col crd-canvas-frost text-foreground"
    >
      <LiquidGlassNavbar
        activeCategory={activeCategory}
        onSelectCategory={handleCategoryChange}
        onOpenGatewayModal={() => setIsGatewayModalOpen(true)}
        onSearchOpen={() => setSearchOpen(true)}
        gatewayReady={gatewayReady}
      />

      <main className="main-content flex-1 pt-16 md:pt-[104px] pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-10">
        <Routes>
          {/* Direct 3-Board Workspace Entry */}
          <Route path="/" element={workspaceElement} />

          {/* Direct Back-End / Security Board Aliases */}
          <Route path="/backend" element={workspaceElement} />
          <Route path="/backend/*" element={workspaceElement} />
          <Route path="/admin" element={workspaceElement} />
          <Route path="/admin/*" element={workspaceElement} />

          {/* Supporting Reference & Work Plan Routes */}
          <Route
            path="/work/9"
            element={
              <React.Suspense
                fallback={
                  <div
                    className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 py-10 text-sm text-slate-600"
                    role="status"
                  >
                    กำลังโหลด WORK 9 พิมพ์จดหมายเฉพาะราย...
                  </div>
                }
              >
                <Work9IndividualLetterStudio />
              </React.Suspense>
            }
          />
          <Route path="/work/:id/plan" element={<WorkPlanPage />} />
          <Route path="/work/plan" element={<WorkPlanPage />} />
          <Route path="/about" element={<About />} />
          <Route path="/site-map" element={<SiteMap />} />

          {/* Strict Single-Root Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />

      <FloatingBottomDock
        activeCategory={activeCategory}
        onSelectCategory={handleCategoryChange}
      />

      {/* Shared Modals & Drawers */}
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WorkWindowModal />
      <GoogleDriveExportModal isOpen={driveOpen} onClose={closeDrive} />
      <UserBackendConfigModal isOpen={backendOpen} onClose={closeBackend} />
      <BackendGatewayModal
        isOpen={isGatewayModalOpen}
        onClose={() => setIsGatewayModalOpen(false)}
        onOpenLogsDrawer={() => {
          setIsGatewayModalOpen(false);
          setIsLogsModalOpen(true);
        }}
      />
      <PayloadLogsModal
        isOpen={isLogsModalOpen}
        onClose={() => setIsLogsModalOpen(false)}
      />
      <GeminiCopilotBento selectedWorkId={activeWorkId || 1} isDrawer={true} />
    </div>
  );
}

export function App(): React.ReactElement {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <LiffProvider>
          <Routes>
            <Route
              path="/architecture-preview"
              element={
                <React.Suspense
                  fallback={
                    <div
                      className="grid min-h-[100dvh] place-items-center bg-[#F4F7FB] text-[#334155]"
                      role="status"
                    >
                      Loading 3D preview…
                    </div>
                  }
                >
                  <ArchitecturePreviewPage />
                </React.Suspense>
              }
            />
            <Route path="/forms" element={<BranchFormsPortalPage />} />
            <Route path="/forms/*" element={<BranchFormsPortalPage />} />
            <Route path="/hub" element={<MobileWorkHubPage />} />
            <Route path="/*" element={<WorkspaceShell />} />
          </Routes>
        </LiffProvider>
      </Router>
      <Toaster />
      <Analytics />
    </QueryClientProvider>
  );
}

export default App;
