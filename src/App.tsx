import React, { useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { Toaster, toast } from '@/components/ui/toaster';
import { backendGateway } from '@/lib/backend-gateway';
import LoginGate from '@/components/auth/LoginGate';
import AppLayout from '@/components/layout/AppLayout';
import Home from '@/pages/Home';
import About from '@/pages/About';
import SiteMap from '@/pages/SiteMap';
import WorkPlanPage from '@/pages/WorkPlanPage';
import BackendControlPage from '@/pages/BackendControlPage';
import { ROUTE_REGISTRY } from './lib/navigation-registry';

export { ROUTE_REGISTRY };

export function App(): React.ReactElement {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    backendGateway.isAuthenticated()
  );
  const [showTokenModal, setShowTokenModal] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const unsubscribe = backendGateway.subscribe((session) => {
      if (active) {
        setIsAuthenticated(session.authenticated === true);
      }
    });

    backendGateway.restoreSession().then((restored) => {
      if (active && restored) {
        setIsAuthenticated(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleLogout = () => {
    backendGateway.logout();
    setIsAuthenticated(false);
    toast.success('ออกจากเซสชัน CRD Gateway เรียบร้อยแล้ว');
  };

  return (
    <QueryClientProvider client={queryClientInstance}>
      <div id="app" className="min-h-[100dvh] w-full crd-canvas-frost text-foreground">
        {showTokenModal ? (
          <LoginGate
            onAuthenticated={() => {
              setIsAuthenticated(true);
              setShowTokenModal(false);
            }}
            onClose={() => setShowTokenModal(false)}
          />
        ) : (
          <Router>
            <Routes>
              <Route
                element={
                  <AppLayout
                    onLogout={handleLogout}
                    onOpenTokenModal={() => setShowTokenModal(true)}
                    isAuthenticated={isAuthenticated}
                  />
                }
              >
                {/* Front Office Operational Workspace */}
                <Route path="/" element={<Home />} />
                <Route path="/work/:id/plan" element={<WorkPlanPage />} />
                <Route path="/work/plan" element={<WorkPlanPage />} />
                <Route path="/about" element={<About />} />
                <Route path="/site-map" element={<SiteMap />} />

                {/* Isolated Back Office Administration */}
                <Route path="/backend" element={<BackendControlPage />} />
                <Route path="/backend/*" element={<BackendControlPage />} />
                <Route path="/admin" element={<BackendControlPage />} />
                <Route path="/admin/*" element={<BackendControlPage />} />

                {/* Strict Single-Root Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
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
