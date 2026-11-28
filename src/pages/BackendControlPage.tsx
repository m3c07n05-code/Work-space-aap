import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ServerCog,
  Wifi,
  Terminal,
  Zap,
  LayoutGrid,
  ShieldCheck,
  ShieldAlert,
  Activity,
  Layers,
} from 'lucide-react';
import { BackOfficeAdminHub } from '@/components/BackOfficeAdminHub';
import CrdLiveOperationsPanel from '@/components/crd/CrdLiveOperationsPanel';
import GlassBoxGatewayHub from '@/components/crd/GlassBoxGatewayHub';
import LiveScriptRunnerStudio from '@/components/crd/LiveScriptRunnerStudio';
import AiWorkflowPipelineRunner from '@/components/crd/AiWorkflowPipelineRunner';
import {
  dispatchCrdJob,
  CRD_JOB_ACTIONS,
} from '@/lib/crd-job-dispatcher';
import {
  CONFIRM_GATE_STATUSES,
  SYNCED_REPO_META,
  useBackendGatewayState,
} from '@/lib/user-backend-service';

type BackendSectionFilter = 'all' | 'backoffice-4cat' | 'live-ops' | 'gateway' | 'script' | 'pipeline';

const VALID_SECTIONS: ReadonlySet<BackendSectionFilter> = new Set([
  'all',
  'backoffice-4cat',
  'live-ops',
  'gateway',
  'script',
  'pipeline',
]);

export default function BackendControlPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sectionFilter, setSectionFilter] = useState<BackendSectionFilter>(() => {
    const raw = searchParams.get('section') as BackendSectionFilter | null;
    return raw && VALID_SECTIONS.has(raw) ? raw : 'all';
  });
  const { manifestState, telemetry } = useBackendGatewayState();

  const handleSelectSection = (nextSection: BackendSectionFilter) => {
    setSectionFilter(nextSection);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextSection === 'all') {
          next.delete('section');
        } else {
          next.set('section', nextSection);
        }
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    const raw = searchParams.get('section') as BackendSectionFilter | null;
    const resolved: BackendSectionFilter = raw && VALID_SECTIONS.has(raw) ? raw : 'all';
    if (resolved !== sectionFilter) {
      setSectionFilter(resolved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const currentGate =
    manifestState?.gateStatus === CONFIRM_GATE_STATUSES.APPROVED
      ? CONFIRM_GATE_STATUSES.APPROVED
      : CONFIRM_GATE_STATUSES.WAITING;
  const isApproved = currentGate === CONFIRM_GATE_STATUSES.APPROVED;

  const handleReturnToWork = (workId?: number) => {
    if (typeof workId === 'number') {
      navigate('/');
      setTimeout(() => {
        dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
          workId,
          source: 'backend-control-page',
          scrollTarget: 'active-work-control-panel',
        });
      }, 120);
      return;
    }
    dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
      targetId: 'crd-work-section',
      source: 'backend-control-page',
      execute: () => navigate('/'),
    });
  };

  const handleNavigateWorkFromPipeline = (workId: number) => {
    navigate('/');
    setTimeout(() => {
      dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_WORK_WINDOW, {
        workId,
        source: 'backend-ai-pipeline',
      });
    }, 120);
  };

  const filterTabs: Array<{
    key: BackendSectionFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'all', label: 'ทั้งหมด (Unified Hub + 4 แผง)', icon: LayoutGrid },
    { key: 'backoffice-4cat', label: 'Back Office 4 หมวดหมู่', icon: Layers },
    { key: 'live-ops', label: 'CRD Live Operations', icon: Activity },
    { key: 'gateway', label: 'Gateway & Manifest', icon: Wifi },
    { key: 'script', label: 'Script Runner', icon: Terminal },
    { key: 'pipeline', label: 'AI Pipeline', icon: Zap },
  ];

  return (
    <section
      id="crd-backend-control-page"
      className="min-h-screen bg-background pt-24 sm:pt-28 pb-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Clean SaaS Breadcrumb & Backend Control Center Header */}
        <div className="bento-card p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={() => handleReturnToWork()}
                  className="hover:text-foreground transition-colors cursor-pointer font-medium"
                >
                  CRD WEB
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  โหมดหลังบ้าน (Unified Back Office Control Center)
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {SYNCED_REPO_META.repo} ({SYNCED_REPO_META.commit})
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl shrink-0 bg-indigo-500/12 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <ServerCog className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-xl sm:text-2xl font-extrabold text-foreground tracking-tight text-balance">
                    ศูนย์ควบคุมระบบหลังบ้าน CRD WEB (4 หมวดหมู่มาตรฐาน)
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                    ศูนย์รวมเครื่องมือผู้ดูแลระบบและผู้พัฒนาครบวงจร: Connection & Status, AI & Scope Operations, Audit & Architecture (16 PDPA Stop Gates & 3D View), Code & Export และ Live Operations
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleReturnToWork()}
                className="bento-pill-primary h-10 px-5 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>กลับหน้างานหลัก (WORK 1–9)</span>
              </button>
            </div>
          </div>

          {/* Unboxed Metadata Bar & Client-Side Section Filter Tabs */}
          <div className="pt-4 border-t border-border/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  isApproved
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {isApproved ? (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="font-mono">{currentGate}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Latency: {telemetry.lastLatencyMs != null ? `${telemetry.lastLatencyMs}ms` : 'พร้อมวัด'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                โมดูลใน Manifest: {manifestState?.modulesCount ?? 0}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-foreground">Zero-PII 100% (Fail-Closed Token)</span>
            </div>

            <div
              role="tablist"
              aria-label="กรองแผงควบคุมหลังบ้าน"
              className="inline-flex items-center gap-1 p-1 rounded-full bg-muted/70 border border-border/80 self-start md:self-auto overflow-x-auto max-w-full"
            >
              {filterTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = sectionFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectSection(tab.key)}
                    className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-card text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Unified 4-Category Back Office Hub */}
        <div className={sectionFilter === 'all' || sectionFilter === 'backoffice-4cat' ? 'block' : 'hidden'}>
          <BackOfficeAdminHub defaultActiveView="ai-studio" />
        </div>

        {/* Technical Control Modules (Kept mounted via CSS visibility so code editor & pipeline state never reset) */}
        <div className={sectionFilter === 'all' || sectionFilter === 'live-ops' ? 'block' : 'hidden'}>
          <CrdLiveOperationsPanel />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'gateway' ? 'block' : 'hidden'}>
          <GlassBoxGatewayHub onSelectWork={(workId: number) => handleReturnToWork(workId)} />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'script' ? 'block' : 'hidden'}>
          <LiveScriptRunnerStudio />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'pipeline' ? 'block' : 'hidden'}>
          <AiWorkflowPipelineRunner
            onClose={undefined}
            onNavigateWork={handleNavigateWorkFromPipeline}
          />
        </div>
      </div>
    </section>
  );
}
