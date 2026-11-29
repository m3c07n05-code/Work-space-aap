import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import SearchOverlay from '../search/SearchOverlay';
import WorkWindowModal from '../crd/WorkWindowModal';
import GoogleDriveExportModal from '../drive/GoogleDriveExportModal';
import UserBackendConfigModal from '../crd/UserBackendConfigModal';
import GeminiCopilotBento from '../crd/GeminiCopilotBento';
import { useDriveModal } from '@/lib/drive-store';
import { useBackendModal } from '@/lib/backend-store';
import { useWorkStore } from '@/lib/crd-work-store';

export default function AppLayout({ onLogout }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { isOpen: driveOpen, close: closeDrive } = useDriveModal();
  const { isOpen: backendOpen, close: closeBackend } = useBackendModal();
  const { activeWorkId } = useWorkStore();

  return (
    <div className="min-h-[100dvh] flex flex-col crd-canvas-frost text-foreground">
      <Navbar onSearchOpen={() => setSearchOpen(true)} onLogout={onLogout} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />

      {/* Modals & Drawers */}
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WorkWindowModal />
      <GoogleDriveExportModal isOpen={driveOpen} onClose={closeDrive} />
      <UserBackendConfigModal isOpen={backendOpen} onClose={closeBackend} />
      <GeminiCopilotBento selectedWorkId={activeWorkId || 1} isDrawer={true} />
    </div>
  );
}
