import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import LiquidGlassNavbar from './LiquidGlassNavbar';
import FloatingBottomDock from './FloatingBottomDock';
import Footer from './Footer';
import SearchOverlay from '../search/SearchOverlay';
import WorkWindowModal from '../crd/WorkWindowModal';
import GoogleDriveExportModal from '../drive/GoogleDriveExportModal';
import UserBackendConfigModal from '../crd/UserBackendConfigModal';
import GeminiCopilotBento from '../crd/GeminiCopilotBento';
import { useDriveModal } from '@/lib/drive-store';
import { useBackendModal } from '@/lib/backend-store';
import { useWorkStore } from '@/lib/crd-work-store';

export default function AppLayout({ onLogout, onOpenTokenModal, isAuthenticated }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { isOpen: driveOpen, close: closeDrive } = useDriveModal();
  const { isOpen: backendOpen, close: closeBackend } = useBackendModal();
  const { activeWorkId } = useWorkStore();

  return (
    <div className="min-h-[100dvh] flex flex-col crd-canvas-frost text-foreground">
      <LiquidGlassNavbar
        onSearchOpen={() => setSearchOpen(true)}
        onLogout={onLogout}
        onOpenTokenModal={onOpenTokenModal}
        isAuthenticated={isAuthenticated}
      />
      <main className="main-content flex-1 pt-16 md:pt-24">
        <Outlet />
      </main>
      <Footer />
      <FloatingBottomDock />

      {/* Modals & Drawers */}
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WorkWindowModal />
      <GoogleDriveExportModal isOpen={driveOpen} onClose={closeDrive} />
      <UserBackendConfigModal isOpen={backendOpen} onClose={closeBackend} />
      <GeminiCopilotBento selectedWorkId={activeWorkId || 1} isDrawer={true} />
    </div>
  );
}
