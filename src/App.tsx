import React, { useEffect } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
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
  const { isIntroOpen, enterMainApp } = useIntroPortal();
  const isBackendOrAdminRoute =
    typeof window !== 'undefined' &&
    isBackendOrAdminPathname(window.location.pathname);

  useEffect(() => {
    if (isBackendOrAdminRoute && isIntroOpen) {
      enterMainApp();
    }
  }, [isBackendOrAdminRoute, isIntroOpen, enterMainApp]);

  return (
    <QueryClientProvider client={queryClientInstance}>
      <div id="app" className="min-h-[100dvh] w-full crd-canvas-frost text-foreground">
        <Router>
          {isIntroOpen && !isBackendOrAdminRoute && (
            <FurSimIntroPortal onEnterApp={enterMainApp} />
          )}
          <Routes>
            <Route element={<AppLayout />}>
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
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
