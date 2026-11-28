import React, { useState, useEffect } from 'react';
import ShowcaseHero from '../components/showcase/ShowcaseHero';
import ShowcaseFeatures from '../components/showcase/ShowcaseFeatures';
import ShowcasePricing from '../components/showcase/ShowcasePricing';
import ShowcaseContact from '../components/showcase/ShowcaseContact';
import UserBackendConfigModal from '../components/showcase/UserBackendConfigModal';
import { getUserBackendConfig } from '../lib/user-backend-service';
import { Settings, Server, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';

export default function ModernShowcasePage() {
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [backendConfig, setBackendConfig] = useState(getUserBackendConfig());

  // Listen for storage changes
  useEffect(() => {
    const handleStorageChange = () => {
      setBackendConfig(getUserBackendConfig());
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleConfigSave = (newConfig) => {
    setBackendConfig(newConfig);
  };

  return (
    <div className="min-h-screen bg-[#070a13] text-slate-100 selection:bg-cyan-500 selection:text-slate-950 font-sans">
      
      {/* Top Floating Mini Bar: User Backend Connectivity */}
      <div className="sticky top-16 md:top-20 z-30 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 py-2.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-mono text-slate-400">
              USER BACKEND GATEWAY:
            </span>
            <span className="font-mono font-bold text-cyan-400 truncate max-w-[150px] sm:max-w-xs">
              {backendConfig.baseUrl || 'Internal Fallback (/api/*)'}
            </span>
            {backendConfig.baseUrl && (
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" /> CONNECTED
              </span>
            )}
          </div>

          <button
            onClick={() => setIsConfigOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 transition-all font-mono text-xs font-semibold cursor-pointer shadow-sm hover:border-cyan-500/40"
          >
            <Settings className="w-3.5 h-3.5 text-cyan-400" />
            <span>ตั้งค่าเซิร์ฟเวอร์หลังบ้าน</span>
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <ShowcaseHero onOpenBackendConfig={() => setIsConfigOpen(true)} />

      {/* Features Bento Grid Section */}
      <ShowcaseFeatures />

      {/* Pricing Cards Section */}
      <ShowcasePricing />

      {/* Contact Section */}
      <ShowcaseContact />

      {/* Backend Configuration Modal */}
      <UserBackendConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        onSave={handleConfigSave}
      />

    </div>
  );
}
