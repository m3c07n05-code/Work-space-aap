/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft } from 'lucide-react';
import { BackOfficeAdminHub } from './components/BackOfficeAdminHub';
import { SelfEvolvingDesignStudio } from './components/SelfEvolvingDesignStudio';
import { ScopeBuilderClean } from './components/ScopeBuilderClean';
import { StopGatesAuditClean } from './components/StopGatesAuditClean';
import { GasCodeSection } from './components/GasCodeSection';
import { BackendGatewayModal } from './components/BackendGatewayModal';
import { GasCodeModal } from './components/GasCodeModal';
import { PayloadLogsModal } from './components/PayloadLogsModal';
import { ExportCodeModal } from './components/ExportCodeModal';
import { AICommandDispatcher } from './components/AICommandDispatcher';
import { CrdArchitecture3DView } from './components/CrdArchitecture3DView';

import { backendGateway } from './services/backendGateway';
import { GatewayConfig, ManifestModule } from './types';

export type ActiveTabType =
  | 'full-crd'
  | 'scope-builder'
  | 'ai-studio'
  | 'stop-gates'
  | '3d-view'
  | 'gascode';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTabType>('full-crd');
  const [config, setConfig] = useState<GatewayConfig>(backendGateway.getConfig());
  const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [isGasCodeModalOpen, setIsGasCodeModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [logCount, setLogCount] = useState(backendGateway.getLogs().length);
  const [scopesCount, setScopesCount] = useState(backendGateway.getScopes().length);
  const [manifestModules, setManifestModules] = useState<ManifestModule[]>(
    backendGateway.getManifest()?.modules || []
  );
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeHeight, setIframeHeight] = useState<number | null>(null);

  const syncIframeHeight = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const bodyHeight = doc.body?.scrollHeight || 0;
      const htmlHeight = doc.documentElement?.scrollHeight || 0;
      const nextHeight = Math.max(bodyHeight, htmlHeight);
      if (nextHeight > 0) {
        setIframeHeight(nextHeight);
      }
    } catch {
      // Cross-origin fallback: keep min-h-[100dvh]
    }
  }, []);

  useEffect(() => {
    const MANIFEST_REFRESH_INTERVAL_MS = 60_000;
    let isRefreshing = false;

    const refreshManifestIfReady = async (background: boolean) => {
      if (isRefreshing) return;
      const cfg = backendGateway.getConfig();
      if (cfg.isSimulationMode || !backendGateway.hasGatewayUrl() || !backendGateway.hasGatewayToken()) {
        return;
      }
      isRefreshing = true;
      try {
        const res = await backendGateway.readManifest(undefined, { background });
        if (res.success && res.manifest?.modules) {
          setManifestModules(res.manifest.modules);
        }
      } finally {
        isRefreshing = false;
      }
    };

    void refreshManifestIfReady(false);

    const refreshTimer = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        void refreshManifestIfReady(true);
      }
    }, MANIFEST_REFRESH_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void refreshManifestIfReady(true);
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    const unsubConfig = backendGateway.onConfigChange((newConfig) => {
      setConfig(newConfig);
    });
    const unsubLogs = backendGateway.onLog((logs) => {
      setLogCount(logs.length);
    });
    const unsubScopes = backendGateway.onScopeChange((scopes) => {
      setScopesCount(scopes.length);
    });
    const unsubManifest = backendGateway.onManifestChange((manifest) => {
      if (manifest?.modules) {
        setManifestModules(manifest.modules);
      }
    });
    return () => {
      clearInterval(refreshTimer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      unsubConfig();
      unsubLogs();
      unsubScopes();
      unsubManifest();
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'full-crd') return;
    const handleResize = () => syncIframeHeight();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeTab, syncIframeHeight]);

  const handleIframeLoad = () => {
    syncIframeHeight();
    const iframe = iframeRef.current;
    try {
      const doc = iframe?.contentDocument;
      if (doc?.body && typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => syncIframeHeight());
        observer.observe(doc.body);
      }
    } catch {
      // ignore
    }
  };

  const livePayloadCount = manifestModules.length > 0 ? manifestModules.length : logCount;

  return (
    <div className="min-h-[100dvh] w-full font-sans antialiased flex flex-col bg-[#F8FAFC] text-[#14243A] selection:bg-blue-200 selection:text-blue-900">
      {activeTab === 'full-crd' ? (
        <div className="w-full flex flex-col">
          {/* หน้าหลัก: NATEE CRD CENTER (Nexora Full) เต็มรูปแบบ คงดีไซน์เดิม 100% */}
          <iframe
            ref={iframeRef}
            src="/full-crd/index.html"
            title="NATEE CRD CENTER (Nexora Full)"
            onLoad={handleIframeLoad}
            className="w-full border-0 block bg-white"
            style={{
              height: iframeHeight ? `${iframeHeight}px` : '100dvh',
              minHeight: '100dvh',
            }}
          />

          {/* Section ด้านล่างสุดของหน้าหลัก: ส่วนควบคุมหลังบ้าน */}
          <section
            id="back-office-control-section"
            aria-label="ส่วนควบคุมหลังบ้าน"
            className="w-full bg-gradient-to-b from-slate-50 to-slate-100/90 border-t border-slate-200/80 py-10 px-4 sm:px-6"
          >
            <div className="max-w-5xl mx-auto">
              <BackOfficeAdminHub
                config={config}
                scopesCount={scopesCount}
                logCount={logCount}
                livePayloadCount={livePayloadCount}
                onNavigate={(view) => setActiveTab(view as ActiveTabType)}
                onOpenGatewayModal={() => setIsGatewayModalOpen(true)}
                onOpenLogsModal={() => setIsLogsModalOpen(true)}
                onOpenExportModal={() => setIsExportModalOpen(true)}
              />
            </div>
          </section>
        </div>
      ) : (
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('full-crd')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-sm font-bold text-[#14243A] shadow-sm transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>กลับหน้าหลัก NATEE CRD CENTER</span>
            </button>
          </div>

          {activeTab === 'ai-studio' && (
            <div className="space-y-5 animate-fade-in">
              <AICommandDispatcher onOpenLogsModal={() => setIsLogsModalOpen(true)} />
              <SelfEvolvingDesignStudio onOpenLogsModal={() => setIsLogsModalOpen(true)} />
            </div>
          )}

          {activeTab === 'scope-builder' && (
            <div className="space-y-5 animate-fade-in">
              <ScopeBuilderClean onOpenLogsModal={() => setIsLogsModalOpen(true)} />
            </div>
          )}

          {activeTab === 'stop-gates' && (
            <div className="space-y-5 animate-fade-in">
              <StopGatesAuditClean onOpenLogsModal={() => setIsLogsModalOpen(true)} />
            </div>
          )}

          {activeTab === '3d-view' && (
            <div className="space-y-5 animate-fade-in">
              <CrdArchitecture3DView />
            </div>
          )}

          {activeTab === 'gascode' && (
            <div className="space-y-5 animate-fade-in">
              <GasCodeSection />
            </div>
          )}
        </main>
      )}

      {/* Modals */}
      <BackendGatewayModal
        isOpen={isGatewayModalOpen}
        onClose={() => setIsGatewayModalOpen(false)}
        onOpenLogsDrawer={() => setIsLogsModalOpen(true)}
      />

      <GasCodeModal
        isOpen={isGasCodeModalOpen}
        onClose={() => setIsGasCodeModalOpen(false)}
      />

      <PayloadLogsModal
        isOpen={isLogsModalOpen}
        onClose={() => setIsLogsModalOpen(false)}
        manifestModules={manifestModules}
      />

      <ExportCodeModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onOpenGasModal={() => setIsGasCodeModalOpen(true)}
      />
    </div>
  );
}
