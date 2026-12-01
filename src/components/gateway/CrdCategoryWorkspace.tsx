import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { LiquidNavbar, NimbusIcons, type LiquidNavItem } from '@/components/ui/liquid-glass-navbar';
import { useThemeTone } from '@/lib/use-theme-tone';
import type { CrdGatewayCategory } from '@/lib/workspace-ui-store';
import { openBackendModal } from '@/lib/backend-store';
import { setActiveWorkId, WORK_CONFIGS } from '@/lib/crd-work-store';
import {
  subscribeCrdJobHistory,
  type CrdJobRecord,
} from '@/lib/crd-job-dispatcher';
import { backendGateway } from '@/services/backendGateway';
import type { SiteAuditReport } from '@/types';

// Category 1 (Front-End · Operations & Work) real components
import HeroCarousel from '@/components/home/HeroCarousel';
import WorkProcessSection from '@/components/crd/WorkProcessSection';
import Work4A6PreviewPanel from '@/components/crd/Work4A6PreviewPanel';

// Category 2 (Back-End · Engine & Scripts) real components
import SmartFirstScriptFlow, {
  type SmartScriptDraft,
} from '@/components/crd/SmartFirstScriptFlow';
import LiveScriptRunnerStudio from '@/components/crd/LiveScriptRunnerStudio';
import AiWorkflowPipelineRunner from '@/components/crd/AiWorkflowPipelineRunner';
import { AICommandDispatcher } from '@/components/AICommandDispatcher';
import { SelfEvolvingDesignStudio } from '@/components/SelfEvolvingDesignStudio';
import { ScopeBuilderClean } from '@/components/ScopeBuilderClean';
import { GasCodeSection } from '@/components/GasCodeSection';
import { GasCodeModal } from '@/components/GasCodeModal';
import { ExportCodeModal } from '@/components/ExportCodeModal';

// Category 3 (Security & Others · Gateway, Manifest, Logs, Rules & Utilities) real components
import GlassBoxGatewayHub from '@/components/crd/GlassBoxGatewayHub';
import { StopGatesAuditClean } from '@/components/StopGatesAuditClean';
import { CrdArchitecture3DView } from '@/components/CrdArchitecture3DView';
import { BackendGatewayModal } from '@/components/BackendGatewayModal';
import { PayloadLogsModal } from '@/components/PayloadLogsModal';

interface CrdCategoryWorkspaceProps {
  activeCategory: CrdGatewayCategory;
  onSelectCategory: (category: CrdGatewayCategory) => void;
}

const SECURITY_RULES_MATRIX = [
  {
    code: 'SEC-01',
    title: 'Zero-PII 100% Guard',
    detail: 'คัดกรองข้อมูลส่วนบุคคลใน Payload (เลขบัตร 13 หลัก / อีเมล / เบอร์โทร / ชื่อ-สกุล) ใช้รหัสจำลอง 5 หลัก 00001–00003 เท่านั้น',
    badge: 'ENFORCED · sanitizeZeroPiiPayload',
  },
  {
    code: 'SEC-02',
    title: 'Fail-Closed CRD_GATEWAY_TOKEN & Zero-Secret Client',
    detail: 'ไม่ฝัง CRD_GATEWAY_TOKEN หรือ GEMINI_API_KEY ในโค้ด Frontend หรือไฟล์ dist/ — จัดเก็บเฉพาะเบราว์เซอร์ผู้ใช้และ ScriptProperties ฝั่ง GAS',
    badge: 'FAIL-CLOSED VERIFIED',
  },
  {
    code: 'SEC-03',
    title: 'CORS JSON ACK Verification',
    detail: 'สื่อสารกับ GAS /exec ด้วย Content-Type: text/plain;charset=utf-8 และตรวจสอบ JSON response (ห้ามยิง mode: no-cors แบบไม่รอผล)',
    badge: 'CORS JSON ACK',
  },
  {
    code: 'SEC-04',
    title: 'NO_AUTO_PRINT & NO_AUTO_SEND Boundaries',
    detail: 'WORK 4 A6 ล็อก NO_AUTO_PRINT (Paper = 0) และ Gmail Workspace สร้างเฉพาะ Draft (NO_AUTO_SEND) พร้อมบันทึกตรวจสอบแทนโมดูล SC4MSG ที่ไม่มีในโค้ดเบส',
    badge: 'PAPER=0 · DRAFT-ONLY',
  },
];

function scrollSmoothToId(id: string) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (!el) return;
  const headerOffset = window.innerWidth >= 768 ? 92 : 68;
  const targetTop = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
  window.scrollTo({ top: targetTop, behavior: 'smooth' });
}

export default function CrdCategoryWorkspace({
  activeCategory,
  onSelectCategory,
}: CrdCategoryWorkspaceProps) {
  const navigate = useNavigate();
  const { tone } = useThemeTone();

  // Sub-section active pill per category view
  const [subNavIndex, setSubNavIndex] = useState(0);

  // Back-End category states (strictly isolated to Back-End view)
  const [scriptDraft, setScriptDraft] = useState<SmartScriptDraft | null>(null);
  const [isGasModalOpen, setIsGasModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Security & Shared Logs Modals
  const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [siteAuditReport, setSiteAuditReport] = useState<SiteAuditReport | null>(null);
  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [jobHistory, setJobHistory] = useState<CrdJobRecord[]>([]);

  useEffect(() => {
    setSubNavIndex(0);
  }, [activeCategory]);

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
    setTimeout(() => scrollSmoothToId('crd-script-runner'), 80);
  }, []);

  const handleSelectWorkFromGateway = useCallback(
    (workId: number) => {
      setActiveWorkId(workId);
      onSelectCategory('frontend');
      setTimeout(() => scrollSmoothToId('active-work-control-panel'), 120);
    },
    [onSelectCategory]
  );

  // Sub-navigation items for the currently isolated category (ZERO storefront links)
  const viewSubNavItems: LiquidNavItem[] = useMemo(() => {
    if (activeCategory === 'frontend') {
      return [
        {
          label: 'WORK 1–9 Ops',
          icon: NimbusIcons.work,
          fx: 'pop',
          onClick: () => scrollSmoothToId('work-isolated-panel'),
        },
        {
          label: 'WORK 4 A6 Preview',
          icon: NimbusIcons.grid,
          fx: 'drop',
          onClick: () => scrollSmoothToId('work4-a6-preview-panel'),
        },
        {
          label: 'Drive 16 Folders',
          icon: NimbusIcons.globe,
          fx: 'spin',
          onClick: () => scrollSmoothToId('work-drive-folders'),
        },
        {
          label: 'Workspace & Drafts',
          icon: NimbusIcons.home,
          fx: 'glow',
          onClick: () => scrollSmoothToId('google-workspace-hub-bento'),
        },
      ];
    }

    if (activeCategory === 'backend') {
      return [
        {
          label: 'Smart First Script',
          icon: NimbusIcons.drop,
          fx: 'glow',
          onClick: () => scrollSmoothToId('smart-first-script-flow'),
        },
        {
          label: 'Sandbox Runner',
          icon: NimbusIcons.grid,
          fx: 'pop',
          onClick: () => scrollSmoothToId('crd-script-runner'),
        },
        {
          label: 'AI 9-Step Pipeline',
          icon: NimbusIcons.work,
          fx: 'spin',
          onClick: () => scrollSmoothToId('backend-ai-pipeline'),
        },
        {
          label: 'Engine & Code.gs',
          icon: NimbusIcons.globe,
          fx: 'wave',
          onClick: () => scrollSmoothToId('backend-engine-tools'),
        },
      ];
    }

    return [
      {
        label: 'Gateway & Manifest',
        icon: NimbusIcons.home,
        fx: 'glow',
        onClick: () => scrollSmoothToId('security-gateway-hub'),
      },
      {
        label: 'Audit & Stop Gates',
        icon: NimbusIcons.globe,
        fx: 'spin',
        onClick: () => scrollSmoothToId('security-audit-panel'),
      },
      {
        label: 'Security Rules',
        icon: NimbusIcons.work,
        fx: 'pop',
        onClick: () => scrollSmoothToId('security-rules-matrix'),
      },
      {
        label: '3D & Utilities',
        icon: NimbusIcons.grid,
        fx: 'wave',
        onClick: () => scrollSmoothToId('security-utilities'),
      },
    ];
  }, [activeCategory]);

  return (
    <div id="crd-category-workspace" className="w-full min-w-0 crd-canvas-frost">
      {/* Clean Inside-View LiquidNavbar Navigation Bar (CRD WEB Sections Only) */}
      <div className="border-b border-border/70 bg-background/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-[#141414] text-[#ece7dd] shrink-0">
              {activeCategory === 'frontend' ? (
                <>
                  <Layers className="h-3 w-3" />
                  <span>01 · FRONT-END</span>
                </>
              ) : activeCategory === 'backend' ? (
                <>
                  <Terminal className="h-3 w-3" />
                  <span>02 · BACK-END</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3" />
                  <span>03 · SECURITY &amp; OTHERS</span>
                </>
              )}
            </span>
            <span className="text-xs font-medium text-muted-foreground truncate">
              {activeCategory === 'frontend'
                ? 'Operations & Work · WORK 1–9, WORK 4 A6 Preview & Workspace Backup'
                : activeCategory === 'backend'
                  ? 'Engine & Scripts · Smart First Script, Sandbox Runner & AI Pipeline'
                  : 'Gateway, 00_Project_Manifest.json, Logs, Rules & Architecture Utilities'}
            </span>
          </div>

          <div className="max-w-full overflow-x-auto scrollbar-hide">
            <LiquidNavbar
              items={viewSubNavItems}
              active={subNavIndex}
              tone={tone}
              onChange={(idx) => setSubNavIndex(idx)}
            />
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* CATEGORY 1: FRONT-END (Operations & Work — Strictly Isolated)        */}
      {/* ==================================================================== */}
      {activeCategory === 'frontend' && (
        <div key="category-frontend" className="min-w-0 space-y-2 pb-12">
          <HeroCarousel workSlides={WORK_CONFIGS} />
          <WorkProcessSection />
          <Work4A6PreviewPanel />
        </div>
      )}

      {/* ==================================================================== */}
      {/* CATEGORY 2: BACK-END (Engine & Scripts — Smart First Script Clean)   */}
      {/* ==================================================================== */}
      {activeCategory === 'backend' && (
        <section
          key="category-backend"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8 min-w-0"
        >
          {/* Smart First Script (Analyze input first -> Create New or Update Existing, zero hardcoded presets) */}
          <SmartFirstScriptFlow onApplyDraft={handleApplySmartDraft} />

          {/* Live Script Runner Studio (starts completely empty until Smart First Script or user input) */}
          <LiveScriptRunnerStudio startBlank={true} externalDraft={scriptDraft} />

          {/* AI 9-Stage Pipeline Runner */}
          <div id="backend-ai-pipeline" className="min-w-0">
            <AiWorkflowPipelineRunner
              onClose={undefined}
              onNavigateWork={(workId: number) => handleSelectWorkFromGateway(workId)}
            />
          </div>

          {/* Script Generation, UI Evolution, Scope Builder & GAS Code.gs */}
          <div id="backend-engine-tools" className="space-y-6 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                  BACK-END ENGINE SUITE
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                  เครื่องมือควบคุม Scope, AI Command Dispatcher &amp; Code.gs
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsGasModalOpen(true)}
                  className="bento-pill-btn h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>ดูโค้ด Code.gs เต็ม</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsExportModalOpen(true)}
                  className="bento-pill-primary h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>ส่งออก &amp; ติดตั้ง (Export)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="min-w-0">
                <AICommandDispatcher
                  onOpenLogsModal={() => setIsLogsModalOpen(true)}
                  onOpenScopeBuilder={() => scrollSmoothToId('backend-scope-builder')}
                />
              </div>
              <div className="min-w-0">
                <SelfEvolvingDesignStudio
                  onOpenLogsModal={() => setIsLogsModalOpen(true)}
                  onOpenScopeBuilder={() => scrollSmoothToId('backend-scope-builder')}
                />
              </div>
            </div>

            <div id="backend-scope-builder" className="min-w-0">
              <ScopeBuilderClean onOpenLogsModal={() => setIsLogsModalOpen(true)} />
            </div>

            <GasCodeSection onOpenGasModal={() => setIsGasModalOpen(true)} />
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* CATEGORY 3: SECURITY & OTHERS (Gateway, Manifest, Logs & Rules)      */}
      {/* ==================================================================== */}
      {activeCategory === 'security' && (
        <section
          key="category-security"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8 min-w-0"
        >
          {/* Quick Security Action Bar */}
          <div className="bento-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                SECURITY, GATEWAY &amp; MANIFEST OPERATIONS
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">
                การตั้งค่า Token/Gateway, ตรวจสอบ Manifest, Site Audit &amp; Logs
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsGatewayModalOpen(true)}
                className="bento-pill-btn h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
                <span>ตั้งค่า Gateway / Token</span>
              </button>
              <button
                type="button"
                onClick={() => openBackendModal()}
                className="bento-pill-btn h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ServerCog className="h-3.5 w-3.5" />
                <span>Webhook / User Config</span>
              </button>
              <button
                type="button"
                onClick={() => setIsLogsModalOpen(true)}
                className="bento-pill-btn h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>Payload Logs &amp; Modules</span>
              </button>
              <button
                type="button"
                onClick={handleRunSiteAudit}
                disabled={isRunningAudit}
                className="h-9 px-4 rounded-full bg-[#141414] text-[#ece7dd] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRunningAudit ? 'animate-spin' : ''}`} />
                <span>รัน Site Audit &amp; CORS ACK</span>
              </button>
            </div>
          </div>

          {/* 1. Unified GlassBox Gateway & 00_Project_Manifest.json Hub */}
          <div id="security-gateway-hub" className="min-w-0">
            <GlassBoxGatewayHub onSelectWork={handleSelectWorkFromGateway} />
          </div>

          {/* 2. Live Site Audit Verification + 16 PDPA Stop Gates */}
          <div id="security-audit-panel" className="space-y-6 min-w-0">
            {siteAuditReport && (
              <div className="bento-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/70">
                  <div>
                    <div className="text-xs font-mono font-bold text-foreground">
                      LIVE SITE AUDIT REPORT · OVERALL: {siteAuditReport.overallStatus}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {siteAuditReport.recommendedAction} · Latency: {siteAuditReport.latencyMs}ms
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {siteAuditReport.checkedAtIso}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {siteAuditReport.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="rounded-2xl border border-border bg-muted/35 p-3.5 space-y-1 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="truncate">{chk.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono shrink-0 ${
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
                      <p className="text-xs text-muted-foreground">{chk.detail}</p>
                      {chk.meta && (
                        <div className="text-[10px] font-mono text-muted-foreground/80 truncate">
                          {chk.meta}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <StopGatesAuditClean onOpenLogsModal={() => setIsLogsModalOpen(true)} />
          </div>

          {/* 3. Enforced Security & Governance Rules Matrix */}
          <div id="security-rules-matrix" className="bento-card p-5 sm:p-7 space-y-4 min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              <Lock className="h-4 w-4" />
              <span>ZERO-PII, FAIL-CLOSED &amp; SAFETY ENFORCEMENT RULES</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SECURITY_RULES_MATRIX.map((rule) => (
                <div
                  key={rule.code}
                  className="rounded-2xl border border-border bg-card/70 p-4 space-y-2 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-foreground">
                      {rule.code} · {rule.title}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      {rule.badge}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{rule.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 4. 3D Topology & General Utilities + Real Job History */}
          <div id="security-utilities" className="space-y-6 min-w-0">
            <CrdArchitecture3DView />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Central Job Dispatcher History */}
              <div className="lg:col-span-7 bento-card p-5 space-y-4 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                    <History className="h-4 w-4 text-indigo-500" />
                    <span>ประวัติคำสั่ง crd-job-dispatcher ({jobHistory.length})</span>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    REAL RUNTIME AUDIT STREAM
                  </span>
                </div>

                {jobHistory.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground text-center">
                    ยังไม่มี Event การสั่งงานในเซสชันนี้ — ทุกการกด WORK 1–9 หรือพิมพ์/สำรอง Drive จะถูกบันทึกที่นี่อัตโนมัติ
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {jobHistory.slice(0, 12).map((job) => (
                      <div
                        key={job.jobId}
                        className="rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs flex items-center justify-between gap-2 min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-foreground truncate">
                            {job.action}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            source: {job.source} · id: {job.jobId}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                          {job.timestamp.slice(11, 19)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick System Utilities & Plan Documentation Links */}
              <div className="lg:col-span-5 bento-card p-5 space-y-4 min-w-0">
                <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                  <BookOpen className="h-4 w-4 text-indigo-500" />
                  <span>เครื่องมือและแผนงานระบบ (Utilities &amp; Docs)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <Link
                    to="/work/plan"
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-semibold">แผนงาน WORK 1–9</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                  <Link
                    to="/site-map"
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-semibold inline-flex items-center gap-1">
                      <MapIcon className="h-3.5 w-3.5" />
                      Site Map
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                  <Link
                    to="/about"
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-semibold">เกี่ยวกับ CRD WEB</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveWorkId(4);
                      navigate('/work/4/plan');
                    }}
                    className="rounded-xl border border-border bg-card/80 hover:border-foreground/40 p-3 flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                  >
                    <span className="font-semibold">สเปก WORK 4 (A6)</span>
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  </button>
                </div>
              </div>
            </div>
          </div>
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
