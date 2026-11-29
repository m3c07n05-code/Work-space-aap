import React, { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Bot,
  Box,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  FileCode,
  FileText,
  Layers,
  Loader2,
  Lock,
  RefreshCw,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { backendGateway } from '../services/backendGateway';
import { BACK_OFFICE_CATEGORIES, BackOfficeControlButton } from '../lib/navigation-registry';
import { BackOfficeViewType } from '../types';
import { BackendGatewayModal } from './BackendGatewayModal';
import { PayloadLogsModal } from './PayloadLogsModal';
import { GasCodeModal } from './GasCodeModal';
import { ExportCodeModal } from './ExportCodeModal';
import { AICommandDispatcher } from './AICommandDispatcher';
import { SelfEvolvingDesignStudio } from './SelfEvolvingDesignStudio';
import { ScopeBuilderClean } from './ScopeBuilderClean';
import { StopGatesAuditClean } from './StopGatesAuditClean';
import { CrdArchitecture3DView } from './CrdArchitecture3DView';
import { GasCodeSection } from './GasCodeSection';

const VALID_BACK_OFFICE_VIEWS: ReadonlySet<BackOfficeViewType> = new Set([
  'ai-studio',
  'scope-builder',
  'stop-gates',
  '3d-view',
  'gascode',
]);

function parseViewFromSearchParam(
  rawView: string | null,
  fallback: BackOfficeViewType | null
): BackOfficeViewType | null {
  if (!rawView) return fallback;
  if (rawView === 'none') return null;
  if (VALID_BACK_OFFICE_VIEWS.has(rawView as BackOfficeViewType)) {
    return rawView as BackOfficeViewType;
  }
  return fallback;
}

interface BackOfficeAdminHubProps {
  defaultActiveView?: BackOfficeViewType | null;
}

export const BackOfficeAdminHub: React.FC<BackOfficeAdminHubProps> = ({
  defaultActiveView = 'ai-studio',
}) => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isDedicatedBackendPage =
    location.pathname.startsWith('/backend') || location.pathname.startsWith('/admin');

  const [activeView, setActiveView] = useState<BackOfficeViewType | null>(() =>
    parseViewFromSearchParam(searchParams.get('view'), defaultActiveView)
  );
  const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [isGasModalOpen, setIsGasModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const [gatewayConfig, setGatewayConfig] = useState(() => backendGateway.getConfig());
  const [logCount, setLogCount] = useState(() => backendGateway.getLogs().length);
  const [pingLoading, setPingLoading] = useState(false);
  const [pingResult, setPingResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs?: number;
    timestamp: string;
  } | null>(null);

  const selectActiveView = (nextView: BackOfficeViewType | null) => {
    setActiveView(nextView);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextView) {
          next.set('view', nextView);
        } else {
          next.delete('view');
        }
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    const viewParam = searchParams.get('view');
    if (viewParam) {
      const parsed = parseViewFromSearchParam(viewParam, defaultActiveView);
      if (parsed !== activeView) {
        setActiveView(parsed);
      }
    } else if (isDedicatedBackendPage && activeView) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('view', activeView);
          return next;
        },
        { replace: true }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isDedicatedBackendPage]);

  useEffect(() => {
    if (!isDedicatedBackendPage && searchParams.get('view')) {
      const sectionEl = document.getElementById('back-office-control-section');
      if (sectionEl) {
        setTimeout(() => {
          sectionEl.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 80);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshGatewayState = () => {
    setGatewayConfig(backendGateway.getConfig());
    setLogCount(backendGateway.getLogs().length);
  };

  useEffect(() => {
    refreshGatewayState();
    const handleStorage = () => refreshGatewayState();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('crd:backend-config-updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('crd:backend-config-updated', handleStorage);
    };
  }, []);

  const hasValidEndpoint = Boolean(gatewayConfig.baseUrl?.trim());
  const hasValidToken = Boolean(gatewayConfig.apiKey?.trim());
  const isGatewayReady = hasValidEndpoint && hasValidToken;

  const handleQuickPing = async () => {
    setPingLoading(true);
    setPingResult(null);
    try {
      const result = await backendGateway.testConnection();
      refreshGatewayState();
      setPingResult({
        ok: result.success,
        message: result.message,
        latencyMs: result.latencyMs,
        timestamp: new Date().toLocaleTimeString('th-TH'),
      });
    } catch (err: any) {
      refreshGatewayState();
      setPingResult({
        ok: false,
        message: err?.message || 'เกิดข้อผิดพลาดในการทดสอบสัญญาณ Gateway',
        timestamp: new Date().toLocaleTimeString('th-TH'),
      });
    } finally {
      setPingLoading(false);
    }
  };

  const handleControlClick = (control: BackOfficeControlButton) => {
    if (control.actionType === 'action' && control.id === 'quick-ping-test') {
      handleQuickPing();
      return;
    }
    if (control.actionType === 'modal') {
      if (control.modalId === 'gateway') setIsGatewayModalOpen(true);
      if (control.modalId === 'logs') {
        refreshGatewayState();
        setIsLogsModalOpen(true);
      }
      if (control.modalId === 'gascode') setIsGasModalOpen(true);
      if (control.modalId === 'export') setIsExportModalOpen(true);
      return;
    }
    if (control.actionType === 'view' && control.viewId) {
      selectActiveView(control.viewId);
      const workspaceEl = document.getElementById('crd-backoffice-active-viewport');
      if (workspaceEl) {
        setTimeout(() => {
          workspaceEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 60);
      }
    }
  };

  const getControlIcon = (id: string) => {
    switch (id) {
      case 'quick-ping-test':
        return pingLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
        ) : (
          <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        );
      case 'gateway-settings':
        return <Settings className="w-4 h-4 text-primary" />;
      case 'payload-logs-manifest':
        return <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'ai-command-self-evolving-studio':
        return <Bot className="w-4 h-4 text-primary" />;
      case 'scope-builder':
        return <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
      case 'pdpa-stop-gates':
        return <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'architecture-3d-view':
        return <Box className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
      case 'gas-code-viewer-inline':
        return <FileCode className="w-4 h-4 text-primary" />;
      case 'gas-code-viewer-modal':
        return <Code2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />;
      case 'export-code-modal':
        return <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      default:
        return <Terminal className="w-4 h-4 text-primary" />;
    }
  };

  return (
    <section
      id="back-office-control-section"
      aria-label="ศูนย์ควบคุมระบบหลังบ้าน 4 หมวดหมู่ (Unified Back Office Hub)"
      className="w-full space-y-6"
    >
      {/* Top Header Banner — Continuous CRD-WEB Bento Card Design Language */}
      <div className="bento-card p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                <Server className="w-3.5 h-3.5" />
                UNIFIED BACK OFFICE HUB · 4 CATEGORIES
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  isGatewayReady
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {isGatewayReady
                  ? 'Fail-Closed Guard: พร้อมส่งข้อมูล (URL + CRD_GATEWAY_TOKEN ครบ)'
                  : 'Fail-Closed Guard: รอตั้งค่า URL หรือ CRD_GATEWAY_TOKEN'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
              ศูนย์ควบคุมและปฏิบัติการระบบหลังบ้าน (Back Office Operations)
            </h2>
            <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
              รวบรวมเครื่องมือผู้ดูแลระบบทั้งหมดไว้ในจุดเดียว จัดหมวดหมู่ชัดเจน 4 หมวดหมู่
              พร้อมระบบรักษาความปลอดภัย Fail-Closed <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">CRD_GATEWAY_TOKEN</code> และตรวจสอบผลลัพธ์{' '}
              <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">CORS-Readable ACK</code> จริงทุกคำสั่ง
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleQuickPing}
              disabled={pingLoading}
              className="bento-pill-btn text-xs"
            >
              {pingLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <RefreshCw className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>Quick Ping Test</span>
            </button>

            <button
              type="button"
              onClick={() => setIsGatewayModalOpen(true)}
              className="bento-pill-primary text-xs"
            >
              <Settings className="w-4 h-4" />
              <span>ตั้งค่า Gateway & Token</span>
            </button>

            {!isDedicatedBackendPage ? (
              <Link
                to={activeView ? `/backend?view=${activeView}` : '/backend'}
                className="bento-pill-btn text-xs"
              >
                <ExternalLink className="w-4 h-4 text-primary" />
                <span>เปิดโหมดเต็มหน้า (/backend)</span>
              </Link>
            ) : (
              <Link to="/" className="bento-pill-btn text-xs">
                <span>กลับหน้าหลัก (Front Office)</span>
              </Link>
            )}
          </div>
        </div>

        {/* Live Quick Ping ACK Result Banner */}
        {pingResult && (
          <div
            className={`mt-5 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              pingResult.ok
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-destructive/10 border-destructive/30 text-destructive'
            }`}
          >
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm font-medium">
              {pingResult.ok ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div>
                <span className="font-bold">
                  {pingResult.ok ? 'CORS ACK Verified:' : 'Fail-Closed / Ping Blocked:'}
                </span>{' '}
                <span>{pingResult.message}</span>
                {typeof pingResult.latencyMs === 'number' && (
                  <span className="ml-2 font-mono text-xs opacity-80">
                    ({pingResult.latencyMs} ms · {pingResult.timestamp})
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!pingResult.ok && (
                <button
                  type="button"
                  onClick={() => setIsGatewayModalOpen(true)}
                  className="px-3 py-1 rounded-full text-xs font-bold bg-card text-foreground border border-border hover:bg-muted transition cursor-pointer"
                >
                  ตั้งค่า Gateway ทันที
                </button>
              )}
              <button
                type="button"
                onClick={() => setPingResult(null)}
                className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                aria-label="ปิดข้อความแจ้งเตือน"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4 Explicit Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {BACK_OFFICE_CATEGORIES.map((category) => (
          <div
            key={category.id}
            className="bento-card p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  [{category.code}]
                </span>
                <span className="text-xs text-muted-foreground font-medium">
                  {category.controls.length} ปุ่มคำสั่ง
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground pt-1">
                {category.title}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {category.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {category.controls.map((control) => {
                const isSelectedView =
                  control.actionType === 'view' && activeView === control.viewId;

                return (
                  <button
                    key={control.id}
                    type="button"
                    onClick={() => handleControlClick(control)}
                    className={`group text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelectedView
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-muted/40 hover:bg-muted/80 text-foreground border-border'
                    } ${category.controls.length === 3 && control.id === category.controls[2].id ? 'sm:col-span-2' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`p-1.5 rounded-xl border shrink-0 ${
                            isSelectedView
                              ? 'bg-white/15 border-white/25 text-white'
                              : 'bg-card border-border'
                          }`}
                        >
                          {getControlIcon(control.id)}
                        </span>
                        <span className="text-xs sm:text-sm font-bold truncate">
                          {control.label}
                        </span>
                      </div>

                      {control.id === 'payload-logs-manifest' && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            isSelectedView
                              ? 'bg-white/20 text-white'
                              : 'bg-primary/10 text-primary'
                          }`}
                        >
                          {logCount} logs
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className={`text-[11px] truncate ${
                          isSelectedView ? 'text-primary-foreground/85' : 'text-muted-foreground'
                        }`}
                      >
                        {control.sublabel}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md shrink-0 ${
                          isSelectedView
                            ? 'bg-white/20 text-white'
                            : 'bg-card text-muted-foreground border border-border'
                        }`}
                      >
                        {control.actionType === 'modal'
                          ? 'Modal'
                          : control.actionType === 'action'
                            ? 'Ping ACK'
                            : isSelectedView
                              ? 'กำลังเปิด'
                              : 'เปิดมุมมอง'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Active Sub-View Viewport (Category 2, 3, 4 Inline Views) */}
      <div id="crd-backoffice-active-viewport" className="space-y-4">
        <div className="bento-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-foreground">
                พื้นที่ปฏิบัติการหลังบ้าน (Active Back Office Workspace):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'ai-studio', label: 'AI Command & Self-Evolving Studio' },
                    { id: 'scope-builder', label: 'Scope Builder' },
                    { id: 'stop-gates', label: '16 PDPA Stop Gates' },
                    { id: '3d-view', label: '3D Architecture View' },
                    { id: 'gascode', label: 'GAS Code.gs Viewer' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectActiveView(tab.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      activeView === tab.id
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-muted/60 text-muted-foreground hover:text-foreground border border-border'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeView && (
              <button
                type="button"
                onClick={() => selectActiveView(null)}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border border-border cursor-pointer"
              >
                ย่อพื้นที่แสดงผล
              </button>
            )}
          </div>

          {!activeView ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-semibold text-foreground">
                เลือกปุ่มเครื่องมือจาก 4 หมวดหมู่ด้านบนเพื่อเปิดพื้นที่ปฏิบัติการ
              </p>
              <p className="text-xs text-muted-foreground">
                รองรับ AI Command & Self-Evolving Studio, Scope Builder, 16 PDPA Stop Gates, 3D Architecture View และ GAS Code.gs Viewer
              </p>
            </div>
          ) : (
            <div className="pt-5">
              {activeView === 'ai-studio' && (
                <div className="space-y-8">
                  <AICommandDispatcher
                    onOpenLogsModal={() => {
                      refreshGatewayState();
                      setIsLogsModalOpen(true);
                    }}
                    onOpenScopeBuilder={() => selectActiveView('scope-builder')}
                  />
                  <div className="border-t border-border pt-6">
                    <SelfEvolvingDesignStudio
                      onOpenLogsModal={() => {
                        refreshGatewayState();
                        setIsLogsModalOpen(true);
                      }}
                      onOpenScopeBuilder={() => selectActiveView('scope-builder')}
                    />
                  </div>
                </div>
              )}

              {activeView === 'scope-builder' && (
                <ScopeBuilderClean
                  onOpenLogsModal={() => {
                    refreshGatewayState();
                    setIsLogsModalOpen(true);
                  }}
                />
              )}

              {activeView === 'stop-gates' && (
                <StopGatesAuditClean
                  onOpenLogsModal={() => {
                    refreshGatewayState();
                    setIsLogsModalOpen(true);
                  }}
                />
              )}

              {activeView === '3d-view' && <CrdArchitecture3DView />}

              {activeView === 'gascode' && (
                <GasCodeSection onOpenGasModal={() => setIsGasModalOpen(true)} />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mounted Back Office Modals (Category 1 & Category 4) */}
      <BackendGatewayModal
        isOpen={isGatewayModalOpen}
        onClose={() => {
          setIsGatewayModalOpen(false);
          refreshGatewayState();
        }}
        onOpenLogsDrawer={() => {
          setIsGatewayModalOpen(false);
          refreshGatewayState();
          setIsLogsModalOpen(true);
        }}
      />
      <PayloadLogsModal
        isOpen={isLogsModalOpen}
        onClose={() => {
          setIsLogsModalOpen(false);
          refreshGatewayState();
        }}
      />
      <GasCodeModal
        isOpen={isGasModalOpen}
        onClose={() => setIsGasModalOpen(false)}
      />
      <ExportCodeModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onOpenGasModal={() => {
          setIsExportModalOpen(false);
          setIsGasModalOpen(true);
        }}
      />
    </section>
  );
};

export default BackOfficeAdminHub;
