import React, { useEffect, useState } from 'react';
import { Toaster, toast } from '@/components/ui/toaster';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { backendGateway } from '@/lib/backend-gateway';
import LoginGate from '@/components/auth/LoginGate';
import { isBackendOrAdminPathname, useIntroPortal } from '@/lib/intro-store';
import FurSimIntroPortal from '@/components/fursim/FurSimIntroPortal';
import AppLayout from './components/layout/AppLayout';
import Home from './pages/Home';
import About from './pages/About';
import SiteMap from './pages/SiteMap';
import WorkPlanPage from './pages/WorkPlanPage';
import BackendControlPage from './pages/BackendControlPage';
import { ROUTE_REGISTRY } from './lib/navigation-registry';

export { ROUTE_REGISTRY };

export function App(): React.ReactElement {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    backendGateway.isAuthenticated()
  );
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(
    () => !backendGateway.isAuthenticated()
  );
  const { isIntroOpen, enterMainApp } = useIntroPortal();
  const isBackendOrAdminRoute =
    typeof window !== 'undefined' &&
    isBackendOrAdminPathname(window.location.pathname);

  useEffect(() => {
    let active = true;
    const unsubscribe = backendGateway.subscribe((session) => {
      if (active) {
        setIsAuthenticated(session.authenticated === true);
      }
    });

    backendGateway
      .restoreSession()
      .then((restored) => {
        if (active) {
          setIsAuthenticated(restored);
        }
      })
      .finally(() => {
        if (active) {
          setIsCheckingSession(false);
        }
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isBackendOrAdminRoute && isIntroOpen) {
      enterMainApp();
    }
  }, [isBackendOrAdminRoute, isIntroOpen, enterMainApp]);

  const handleLogout = () => {
    backendGateway.logout();
    setIsAuthenticated(false);
    toast.success('ออกจากเซสชันโทเคนเรียบร้อยแล้ว');
  };

  return (
    <QueryClientProvider client={queryClientInstance}>
      <div id="app" className="min-h-[100dvh] w-full crd-canvas-frost text-foreground">
        {isCheckingSession ? (
          <div className="fixed inset-0 flex flex-col items-center justify-center gap-3 crd-canvas-frost">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              กำลังตรวจสอบเซสชันที่จำไว้...
            </span>
          </div>
        ) : !isAuthenticated ? (
          <LoginGate
            onAuthenticated={() => {
              enterMainApp();
              setIsAuthenticated(true);
            }}
          />
        ) : (
          <Router>
            {isIntroOpen && !isBackendOrAdminRoute && (
              <FurSimIntroPortal onEnterApp={enterMainApp} />
            )}
            <Routes>
              <Route element={<AppLayout onLogout={handleLogout} />}>
                <Route path="/" element={<Home />} />
                <Route path="/backend" element={<BackendControlPage />} />
                <Route path="/backend/*" element={<BackendControlPage />} />
                <Route path="/admin" element={<BackendControlPage />} />
                <Route path="/admin/*" element={<BackendControlPage />} />
                <Route path="/work/:id/plan" element={<WorkPlanPage />} />
                <Route path="/work/plan" element={<WorkPlanPage />} />
                <Route path="/about" element={<About />} />
                <Route path="/site-map" element={<SiteMap />} />
                <Route path="*" element={<Home />} />
              </Route>
            </Routes>
          </Router>
        )}
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
