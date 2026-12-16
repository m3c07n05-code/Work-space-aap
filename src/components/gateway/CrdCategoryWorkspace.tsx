import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  History,
  KeyRound,
  Layers,
  Lock,
  Map as MapIcon,
  RefreshCw,
  ServerCog,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  LiquidNavbar,
  NimbusIcons,
  type LiquidNavItem,
  type NimbusFx,
} from '@/components/ui/liquid-glass-navbar';
import {
  BOARD_TABS,
  BOARD_TAB_EVENT,
  focusBoardElement,
  resolveTab,
  type BoardTabEventDetail,
} from '@/lib/board-tabs';
import { LiquidAccordion } from '@/components/ui/liquid-glass-accordion';
import { useThemeTone } from '@/lib/use-theme-tone';
import type { CrdGatewayCategory } from '@/lib/workspace-ui-store';
import { setActiveWorkId } from '@/lib/crd-work-store';
import {
  subscribeCrdJobHistory,
  type CrdJobRecord,
} from '@/lib/crd-job-dispatcher';
import { backendGateway } from '@/services/backendGateway';
import type { SiteAuditReport } from '@/types';

// Category 1 (Front-End · Operations & Work) real components
import WorkProcessSection from '@/components/crd/WorkProcessSection';
import Work4A6PreviewPanel from '@/components/crd/Work4A6PreviewPanel';

// Category 2 (Back-End · Engine & Scripts) real components
import BackOfficeGridlineBoard from '@/components/crd/BackOfficeGridlineBoard';
import SmartFirstScriptFlow, {
  type SmartScriptDraft,
} from '@/components/crd/SmartFirstScriptFlow';
import LiveScriptRunnerStudio from '@/components/crd/LiveScriptRunnerStudio';
import { GasCodeSection } from '@/components/GasCodeSection';
import { GasCodeModal } from '@/components/GasCodeModal';
import { ExportCodeModal } from '@/components/ExportCodeModal';

// Category 3 (Security & Others · Gateway, Manifest, Logs, Rules & Utilities) real components
import GlassBoxGatewayHub from '@/components/crd/GlassBoxGatewayHub';
import { StopGatesAuditClean } from '@/components/StopGatesAuditClean';
import { BackendGatewayModal } from '@/components/BackendGatewayModal';
import { PayloadLogsModal } from '@/components/PayloadLogsModal';

// Phase 1 Modular Architecture (Lazy-Loaded Modules A & E)
const MonthlyCutoffCard = React.lazy(
  () => import('@/modules/module-a-cutoff-mapper/MonthlyCutoffCard')
);
const ColumnMapperStudio = React.lazy(
  () => import('@/modules/module-a-cutoff-mapper/ColumnMapperStudio')
);
const OwnerGateBanner = React.lazy(
  () => import('@/modules/module-e-security-gateway/OwnerGateBanner')
);
const ConfirmedStopGatesPanel = React.lazy(
  () => import('@/modules/module-e-security-gateway/ConfirmedStopGatesPanel')
);

interface CrdCategoryWorkspaceProps {
  activeCategory: CrdGatewayCategory;
  onSelectCategory: (category: CrdGatewayCategory) => void;
}

const SECURITY_RULES_MATRIX = [
  {
    code: 'SEC-01',
    title: 'Zero-PII 100%',
    badge: 'ACTIVE',
  },
  {
    code: 'SEC-02',
    title: 'Fail-Closed Token',
    badge: 'ACTIVE',
  },
  {
    code: 'SEC-03',
    title: 'CORS JSON ACK',
    badge: 'ACTIVE',
  },
  {
    code: 'SEC-04',
    title: 'Paper=0 · Draft-Only',
    badge: 'ACTIVE',
  },
];

const TAB_VISUALS: Record<string, { icon: React.ReactNode; fx: NimbusFx }> = {
  works: { icon: NimbusIcons.work, fx: 'pop' },
  a6: { icon: NimbusIcons.drop, fx: 'drop' },
  branches: { icon: NimbusIcons.home, fx: 'glow' },
  workspace: { icon: NimbusIcons.globe, fx: 'wave' },
  gridline: { icon: NimbusIcons.work, fx: 'pop' },
  cutoff: { icon: NimbusIcons.grid, fx: 'spin' },
  script: { icon: NimbusIcons.plane, fx: 'plane' },
  tools: { icon: NimbusIcons.tag, fx: 'pop' },
  gate: { icon: NimbusIcons.home, fx: 'glow' },
  audit: { icon: NimbusIcons.tag, fx: 'pop' },
  utilities: { icon: NimbusIcons.globe, fx: 'wave' },
};

export default function CrdCategoryWorkspace({
  activeCategory,
  onSelectCategory,
}: CrdCategoryWorkspaceProps) {
  const navigate = useNavigate();
  const { tone } = useThemeTone();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveTab(activeCategory, searchParams.get('tab'));
  const boardTabs = BOARD_TABS[activeCategory];
  const activeTabIndex = Math.max(
    0,
    boardTabs.findIndex((t) => t.id === activeTab)
  );

  const selectTab = useCallback(
    (tabId: string, opts: { scrollTop?: boolean } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('tab', tabId);
          return next;
        },
        { replace: false }
      );
      if (opts.scrollTop !== false && typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [setSearchParams]
  );

  // ทางเข้าเดิม (dispatcher / modal / print) ขอเปิดแท็บผ่าน event
  useEffect(() => {
    const handler = (e: Event) => {
      const tab = (e as CustomEvent<BoardTabEventDetail>).detail?.tab;
      if (tab) selectTab(tab, { scrollTop: false });
    };
    window.addEventListener(BOARD_TAB_EVENT, handler);
    return () => window.removeEventListener(BOARD_TAB_EVENT, handler);
  }, [selectTab]);
  const [scriptDraft, setScriptDraft] = useState<SmartScriptDraft | null>(null);
  const [isGasModalOpen, setIsGasModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [siteAuditReport, setSiteAuditReport] = useState<SiteAuditReport | null>(null);
  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [jobHistory, setJobHistory] = useState<CrdJobRecord[]>([]);

  useEffect(() => {
    return subscribeCrdJobHistory(setJobHistory);
  }, []);

  const handleRunSiteAudit = useCallback(async () => {
    setIsRunningAudit(true);
    try {
      const report = await backendGateway.runSiteAudit();
      setSiteAuditReport(report);
    } finally {
      setIsRunningAudit(false);
    }
  }, []);

  const handleApplySmartDraft = useCallback((draft: SmartScriptDraft) => {
    setScriptDraft(draft);
    focusBoardElement('crd-script-runner');
  }, []);

  const handleSelectWorkFromGateway = useCallback(
    (workId: number) => {
      setActiveWorkId(workId);
      onSelectCategory('frontend');
      focusBoardElement('active-work-control-panel');
    },
    [onSelectCategory]
  );


  const liquidTabItems: LiquidNavItem[] = useMemo(
    () =>
      boardTabs.map((t) => {
        const visual = TAB_VISUALS[t.id] || { icon: NimbusIcons.grid, fx: 'pop' as NimbusFx };
        return {
          id: `board-${activeCategory}-tab-${t.id}`,
          label: t.label,
          icon: visual.icon,
          fx: visual.fx,
        };
      }),
    [boardTabs, activeCategory]
  );

  return (
    <div id="crd-category-workspace" className="w-full min-w-0 crd-canvas-frost">
      {/* Compact Inside-View Navigation Capsule (Original Nimbus Waterline LiquidNavbar) */}
      <div className="crd-board-subnav border-b border-border/60 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md">
        <div className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 md:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 md:gap-4 min-w-0">
          <span className="inline-flex items-center gap-1.5 md:gap-2 px-3 py-1 md:px-4 md:py-1.5 rounded-full text-[11px] md:text-sm font-mono font-bold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 w-fit shrink-0">
            {activeCategory === 'frontend' ? (
              <>
                <Layers className="h-3 w-3 md:h-4 md:w-4" />
                <span>Front Office</span>
              </>
            ) : activeCategory === 'backend' ? (
              <>
                <Terminal className="h-3 w-3 md:h-4 md:w-4" />
                <span>Back Office</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-3 w-3 md:h-4 md:w-4" />
                <span>Security &amp; Gateway</span>
              </>
            )}
          </span>

          <div
            role="tablist"
            aria-label="แท็บย่อยภายในกระดาน"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
              const delta = e.key === 'ArrowRight' ? 1 : -1;
              const nextIdx = (activeTabIndex + delta + boardTabs.length) % boardTabs.length;
              const nextTab = boardTabs[nextIdx];
              if (nextTab) {
                e.preventDefault();
                selectTab(nextTab.id);
                document.getElementById(`board-${activeCategory}-tab-${nextTab.id}`)?.focus();
              }
            }}
            className="crd-waterdrop-track crd-waterdrop-track-fill sm:w-fit"
          >
            {liquidTabItems.map((item, idx) => {
              const target = boardTabs[idx];
              const isSelected = idx === activeTabIndex;
              return (
                <button
                  key={item.id || item.label}
                  id={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`board-${activeCategory}-panel`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={(e) => {
                    target && selectTab(target.id);
                    e.currentTarget.scrollIntoView({
                      block: 'nearest',
                      inline: 'nearest',
                    });
                  }}
                  className="crd-waterdrop-pill"
                >
                  {item.icon && <span className="shrink-0 opacity-85">{item.icon}</span>}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOARD 1: FRONT OFFICE */}
      {activeCategory === 'frontend' && (
        <div
          key="category-frontend"
          role="tabpanel"
          id="board-frontend-panel"
          aria-labelledby={'board-frontend-tab-' + activeTab}
          className="min-w-0 space-y-2 pb-12"
        >
          {activeTab === 'a6' ? (
            <Work4A6PreviewPanel />
          ) : (
            <WorkProcessSection view={activeTab} />
          )}
        </div>
      )}

      {/* BOARD 2: BACK OFFICE */}
      {activeCategory === 'backend' && (
        <section
          key="category-backend"
          role="tabpanel"
          id="board-backend-panel"
          aria-labelledby={'board-backend-tab-' + activeTab}
          className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-16 space-y-6 min-w-0"
        >
          {activeTab === 'gridline' && <BackOfficeGridlineBoard />}

          {activeTab === 'cutoff' && (
          <React.Suspense
            fallback={
              <div className="bento-card p-5 text-xs text-muted-foreground">
                กำลังโหลด Module A (Cutoff &amp; Column Mapper)...
              </div>
            }
          >
            <MonthlyCutoffCard />
            <ColumnMapperStudio />
          </React.Suspense>
          )}

          {/* Wide Desktop Multi-Column: Smart Script Generator + Live Sandbox Runner */}
          {activeTab === 'script' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start min-w-0">
            <div className="xl:col-span-4 min-w-0">
              <SmartFirstScriptFlow onApplyDraft={handleApplySmartDraft} />
            </div>
            <div className="xl:col-span-8 min-w-0">
              <LiveScriptRunnerStudio startBlank={true} externalDraft={scriptDraft} />
            </div>
          </div>
          )}

          {/* Collapsed Additive Code.gs + Single Export Trigger */}
          {activeTab === 'tools' && (
          <div id="backend-engine-tools" className="bento-card p-5 sm:p-6 lg:p-7 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <Code2 className="h-4 w-4 md:h-5 md:w-5" />
                </div>
                <h2 className="font-display text-base sm:text-lg lg:text-xl font-bold text-foreground truncate">
                  โค้ดส่วนขยาย Code.gs
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsExportModalOpen(true)}
                data-export-code-btn
                className="bento-pill-primary h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Download className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span>ส่งออกโค้ด</span>
              </button>
            </div>

            <LiquidAccordion
              fullWidth
              tone={tone}
              defaultOpen={null}
              collapsible={true}
              items={[
                {
                  id: 'gas-code-gs-viewer',
                  question: 'ดูโค้ด Google Apps Script (Additive Code.gs)',
                  answer: <GasCodeSection onOpenGasModal={() => setIsGasModalOpen(true)} />,
                },
              ]}
            />
          </div>
          )}
        </section>
      )}

      {/* BOARD 3: SECURITY & GATEWAY */}
      {activeCategory === 'security' && (
        <section
          key="category-security"
          role="tabpanel"
          id="board-security-panel"
          aria-labelledby={'board-security-tab-' + activeTab}
          className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-16 space-y-6 min-w-0"
        >
          {activeTab === 'gate' && (<>
          <React.Suspense
            fallback={
              <div className="bento-card p-5 text-xs text-muted-foreground">
                กำลังโหลด Module E (Owner Gate &amp; Stop Gates)...
              </div>
            }
          >
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start min-w-0">
              <div className="xl:col-span-7 min-w-0">
                <OwnerGateBanner />
              </div>
              <div className="xl:col-span-5 min-w-0">
                <ConfirmedStopGatesPanel />
              </div>
            </div>
          </React.Suspense>

          <div id="security-gateway-hub" className="min-w-0">
            <GlassBoxGatewayHub
              onSelectWork={handleSelectWorkFromGateway}
              onOpenLogsModal={() => setIsLogsModalOpen(true)}
            />
          </div>
          </>)}

          {activeTab === 'audit' && (
          <div id="security-audit-panel" className="space-y-5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
              <div className="flex flex-wrap items-center gap-2">
                {SECURITY_RULES_MATRIX.map((rule) => (
                  <span
                    key={rule.code}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 md:px-3.5 md:py-1.5 rounded-full bg-white/85 dark:bg-slate-900/75 border border-border/80 text-[11px] md:text-sm font-semibold text-foreground"
                  >
                    <CheckCircle2 className="h-3 w-3 md:h-4 md:w-4 text-emerald-500 shrink-0" />
                    <span>{rule.title}</span>
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRunSiteAudit}
                disabled={isRunningAudit}
                className="bento-pill-btn h-8 md:h-10 px-3.5 md:px-4 text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 md:h-4 md:w-4 ${isRunningAudit ? 'animate-spin' : ''}`} />
                <span>Site Audit</span>
              </button>
            </div>

            {siteAuditReport && (
              <div className="bento-card p-4 sm:p-5 lg:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
                  <span className="text-xs md:text-sm font-mono font-bold text-foreground">
                    AUDIT: {siteAuditReport.overallStatus} ·{' '}
                    <span className="tabular-nums">{siteAuditReport.latencyMs} ms</span>
                  </span>
                  <span className="text-[11px] md:text-xs font-mono text-muted-foreground tabular-nums">
                    {siteAuditReport.checkedAtIso}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5 md:gap-3.5">
                  {siteAuditReport.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="rounded-xl border border-border bg-muted/35 p-3 md:p-4 space-y-1.5 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs md:text-sm font-bold">
                        <span className="truncate">{chk.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] md:text-xs font-mono shrink-0 ${
                            chk.status === 'PASS'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : chk.status === 'FAIL'
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {chk.status}
                        </span>
                      </div>
                      <p className="text-xs md:text-sm text-muted-foreground">{chk.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <StopGatesAuditClean onOpenLogsModal={() => setIsLogsModalOpen(true)} />
          </div>
          )}

          {/* 4. General Utilities + Real Job History */}
          {activeTab === 'utilities' && (
          <div id="security-utilities" className="space-y-6 min-w-0">

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Central Job Dispatcher History */}
              <div className="lg:col-span-7 xl:col-span-8 bento-card p-5 md:p-6 space-y-4 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm md:text-base lg:text-lg text-foreground">
                    <History className="h-4 w-4 md:h-5 md:w-5 text-indigo-500" />
                    <span>ประวัติคำสั่ง crd-job-dispatcher ({jobHistory.length})</span>
                  </div>
                  <span className="text-[11px] md:text-xs font-mono text-muted-foreground">
                    REAL RUNTIME AUDIT STREAM
                  </span>
                </div>

                {jobHistory.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-4 md:p-5 text-xs md:text-sm text-muted-foreground text-center">
                    ยังไม่มี Event การสั่งงานในเซสชันนี้ — ทุกการกด WORK 1–9 หรือพิมพ์/สำรอง Drive จะถูกบันทึกที่นี่อัตโนมัติ
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {jobHistory.slice(0, 12).map((job) => (
                      <div
                        key={job.jobId}
                        className="rounded-xl border border-border bg-muted/30 px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm flex items-center justify-between gap-2 min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-foreground truncate">
                            {job.action}
                          </div>
                          <div className="text-[11px] md:text-xs text-muted-foreground truncate">
                            source: {job.source} · id: {job.jobId}
                          </div>
                        </div>
                        <span className="text-[10px] md:text-xs font-mono text-muted-foreground shrink-0">
                          {job.timestamp.slice(11, 19)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick System Utilities & Plan Documentation Links */}
              <div className="lg:col-span-5 xl:col-span-4 bento-card p-5 md:p-6 space-y-4 min-w-0">
                <div className="flex items-center gap-2 font-bold text-sm md:text-base lg:text-lg text-foreground">
                  <BookOpen className="h-4 w-4 md:h-5 md:w-5 text-indigo-500" />
                  <span>เครื่องมือและแผนงานระบบ (Utilities &amp; Docs)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:gap-3 text-xs md:text-sm">
                  <Link
                    to="/work/plan"
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 md:p-3.5 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-semibold">แผนงาน WORK 1–9</span>
                    <ExternalLink className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                  </Link>
                  <Link
                    to="/site-map"
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 md:p-3.5 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-semibold inline-flex items-center gap-1.5">
                      <MapIcon className="h-3.5 w-3.5 md:h-4 md:w-4" />
                      Site Map
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                  </Link>
                  <Link
                    to="/about"
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 md:p-3.5 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-semibold">เกี่ยวกับ CRD WEB</span>
                    <ExternalLink className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveWorkId(4);
                      navigate('/work/4/plan');
                    }}
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 md:p-3.5 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                  >
                    <span className="font-semibold">สเปก WORK 4 (A6)</span>
                    <ShieldAlert className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0 text-amber-500" />
                  </button>
                </div>
              </div>
            </div>
          </div>
          )}
        </section>
      )}

      {/* Shared Clean Modals (Zero Secrets Embedded) */}
      <GasCodeModal isOpen={isGasModalOpen} onClose={() => setIsGasModalOpen(false)} />
      <ExportCodeModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onOpenGasModal={() => {
          setIsExportModalOpen(false);
          setIsGasModalOpen(true);
        }}
      />
      <BackendGatewayModal
        isOpen={isGatewayModalOpen}
        onClose={() => setIsGatewayModalOpen(false)}
        onOpenLogsDrawer={() => {
          setIsGatewayModalOpen(false);
          setIsLogsModalOpen(true);
        }}
      />
      <PayloadLogsModal isOpen={isLogsModalOpen} onClose={() => setIsLogsModalOpen(false)} />
    </div>
  );
}
