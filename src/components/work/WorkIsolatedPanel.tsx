import React, { useMemo, useState } from 'react';
import {
  Play,
  Code2,
  ChevronDown,
  ChevronUp,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Printer,
  Copy,
  Check,
  PauseCircle,
} from 'lucide-react';
import { WORK_CONFIGS, useWorkStore } from '@/lib/crd-work-store';
import { LiquidNavbar, NimbusIcons } from '@/components/ui/liquid-glass-navbar';
import { useThemeTone } from '@/lib/use-theme-tone';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import {
  backendGateway,
  normalizeMemId,
  VerifiedCorsAck,
} from '@/lib/backend-gateway';
import { toast } from '@/components/ui/toaster';

interface WorkIsolatedPanelProps {
  selectedWorkId?: number;
  onSelectWorkId?: (workId: number) => void;
}

const WORK_ACTION_MAP: Record<
  number,
  {
    action: string;
    sampleMemId: string;
    sampleNewLoanId: string;
    sampleLoanDetailId: string;
    extra: Record<string, unknown>;
  }
> = {
  1: {
    action: 'WORK1_GMAIL_PULL',
    sampleMemId: '00001',
    sampleNewLoanId: 'LN-2026-W1-0001',
    sampleLoanDetailId: 'DTL-W1-0001-A',
    extra: { month: '2026-11', window: '21-5', branches: '9+1' },
  },
  2: {
    action: 'WORK2_EXPEL_SYNC',
    sampleMemId: '00012',
    sampleNewLoanId: 'LN-2026-W2-0012',
    sampleLoanDetailId: 'DTL-W2-0012-B',
    extra: { backlogCount: 15, rule: 'RESOLUTION_NOT_EQUAL_ACTUAL_EXPULSION' },
  },
  3: {
    action: 'WORK3_LONGTERM_FOLLOWUP',
    sampleMemId: '00045',
    sampleNewLoanId: 'LN-2026-W3-0045',
    sampleLoanDetailId: 'DTL-W3-0045-A',
    extra: { mode: 'PER_CONTRACT_TIMELINE' },
  },
  4: {
    action: 'WORK4_QUEUE_PRINT_JOB',
    sampleMemId: '00088',
    sampleNewLoanId: 'LN-2026-W4-0088',
    sampleLoanDetailId: 'DTL-W4-0088-EMS',
    extra: { paper: 0, categories: 9, noticeSequence: 'KOR2_ORDERED' },
  },
  5: {
    action: 'WORK5_ON_HOLD_GUARD',
    sampleMemId: '00000',
    sampleNewLoanId: 'ON-HOLD',
    sampleLoanDetailId: 'ON-HOLD',
    extra: { status: 'ON_HOLD', blocked: true },
  },
  6: {
    action: 'WORK6_CHECKLIST_VERIFY',
    sampleMemId: '00104',
    sampleNewLoanId: 'LN-2026-W6-0104',
    sampleLoanDetailId: 'DTL-W6-0104-CHK',
    extra: { filesCount: 39, completionGate: 'HUMAN_VERIFIED' },
  },
  7: {
    action: 'WORK7_EXCEL_DATA_SYNC',
    sampleMemId: '00137',
    sampleNewLoanId: 'LN-2026-W7-0137',
    sampleLoanDetailId: 'DTL-W7-0137-EXL',
    extra: { sourceSheet: 'DATA_DIRECT' },
  },
  8: {
    action: 'WORK8_BANK_DEDUCT_EXPORT',
    sampleMemId: '00209',
    sampleNewLoanId: 'LN-2026-W8-0209',
    sampleLoanDetailId: 'DTL-W8-0209-BNK',
    extra: { preserveOriginalTemplate: true, csvForbidden: true },
  },
  9: {
    action: 'WORK9_SINGLE_LETTER_PREVIEW',
    sampleMemId: '00315',
    sampleNewLoanId: 'LN-2026-W9-0315',
    sampleLoanDetailId: 'DTL-W9-0315-LTR',
    extra: { registryMode: 'READ_ONLY' },
  },
};

interface RunOutcome {
  status: 'idle' | 'loading' | 'success' | 'error';
  ack?: VerifiedCorsAck;
  errorMessage?: string;
}

export default function WorkIsolatedPanel({
  selectedWorkId: controlledWorkId,
  onSelectWorkId,
}: WorkIsolatedPanelProps) {
  const { workConfigs = WORK_CONFIGS, activeWorkId, setActiveWorkId } = useWorkStore();
  const { tone } = useThemeTone();

  const currentWorkId = controlledWorkId ?? activeWorkId ?? 1;
  const [showPayload, setShowPayload] = useState<boolean>(false);
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);
  const [runStates, setRunStates] = useState<Record<number, RunOutcome>>({});

  const activeWork = useMemo(
    () => workConfigs.find((w) => w.id === currentWorkId) || workConfigs[0],
    [workConfigs, currentWorkId]
  );

  const actionMeta = WORK_ACTION_MAP[activeWork.id] || WORK_ACTION_MAP[1];

  const structuredPayload = useMemo(
    () => ({
      action: actionMeta.action,
      workstream: `WORK${activeWork.id}`,
      workId: activeWork.id,
      Mem_ID: normalizeMemId(actionMeta.sampleMemId),
      NewLoanID: actionMeta.sampleNewLoanId,
      Loan_ID_Detial: actionMeta.sampleLoanDetailId,
      aggregateCrossContracts: false,
      aiFinancialMath: false,
      zeroPii: true,
      paper: 0,
      ...actionMeta.extra,
    }),
    [activeWork.id, actionMeta]
  );

  const handleSelectWork = (nextWorkId: number, workName: string) => {
    setShowPayload(false);
    dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
      workId: nextWorkId,
      workName,
      source: 'work-isolated-panel',
      scrollTarget: false,
      onSelectWorkStage: (resolvedId: number) => {
        if (onSelectWorkId) {
          onSelectWorkId(resolvedId);
        } else if (setActiveWorkId) {
          setActiveWorkId(resolvedId);
        }
      },
    });
  };

  const handleRunWork = async () => {
    if (activeWork.id === 5) {
      toast.error(
        'WORK 5 อยู่ในสถานะพักไว้ (ON HOLD) ไม่สามารถสั่งรันกระบวนการได้ตามกฎปฏิบัติงาน'
      );
      return;
    }

    dispatchCrdJob(actionMeta.action, {
      ...structuredPayload,
      source: 'work-isolated-panel',
    });

    setRunStates((prev) => ({
      ...prev,
      [activeWork.id]: { status: 'loading' },
    }));

    try {
      const ack = await backendGateway.dispatchWork(
        activeWork.id,
        actionMeta.action,
        structuredPayload
      );
      setRunStates((prev) => ({
        ...prev,
        [activeWork.id]: { status: 'success', ack },
      }));
      toast.success(
        `WORK ${activeWork.id} ยืนยัน CORS JSON ACK สำเร็จ (${ack.latencyMs} ms · ${ack.eventId})`
      );
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : `ไม่สามารถรัน WORK ${activeWork.id} ได้`;
      setRunStates((prev) => ({
        ...prev,
        [activeWork.id]: { status: 'error', errorMessage: errMsg },
      }));
      toast.error(`WORK ${activeWork.id}: ${errMsg}`);
    }
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(structuredPayload, null, 2));
      setCopiedPayload(true);
      toast.success(`คัดลอก Zero-PII Payload ของ WORK ${activeWork.id} แล้ว`);
      setTimeout(() => setCopiedPayload(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const currentRun = runStates[activeWork.id] || { status: 'idle' };
  const isWork5Hold = activeWork.id === 5;
  const isWork4Print = activeWork.id === 4;

  return (
    <section
      id="work-isolated-panel"
      className="work-list scroll-mt-20 md:scroll-mt-28 space-y-4"
      aria-label="แผงควบคุมปฏิบัติการแบบแยกขั้นตอน WORK 1 ถึง WORK 9"
    >
      {/* Horizontal Scrollable WORK 1-9 Tab Selector (LiquidNavbar #2 Preserved) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 font-semibold text-indigo-700 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Work-by-Work Isolation · WORK 1–9</span>
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
            Active Stage: WORK {activeWork.id} / 9
          </span>
        </div>

        <div
          className="overflow-x-auto scrollbar-hide py-1.5 -mx-1 px-1"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <LiquidNavbar
            tone={tone}
            compact={false}
            sound={false}
            active={Math.max(
              0,
              workConfigs.findIndex((w) => w.id === activeWork.id)
            )}
            items={workConfigs.map((w) => ({
              label: `WORK ${w.id}`,
              icon:
                w.id === 1
                  ? NimbusIcons.home
                  : w.id === 4
                  ? NimbusIcons.drop
                  : w.id === 6
                  ? NimbusIcons.tag
                  : w.id % 2 === 0
                  ? NimbusIcons.work
                  : NimbusIcons.grid,
              fx: w.id === 4 ? 'drop' : w.id === 9 ? 'wave' : 'pop',
              onClick: () => handleSelectWork(w.id, w.name),
            }))}
          />
        </div>
      </div>

      {/* Clean High-Contrast Frosted Glass Isolated Work Card */}
      <div className="crd-glass-card rounded-[28px] p-5 sm:p-7 space-y-5">
        {/* Card Header: Human-Readable Operational Summary */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white dark:bg-indigo-600">
                WORK {activeWork.id}
              </span>
              <span
                className={`font-semibold px-2.5 py-0.5 rounded-full border text-[11px] ${activeWork.badgeColor}`}
              >
                {activeWork.status}
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {activeWork.count}
              </span>
            </div>

            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {activeWork.name}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              {activeWork.desc}
            </p>
          </div>

          {/* Uniform 2-Tier Pill Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={currentRun.status === 'loading' || isWork5Hold}
              onClick={handleRunWork}
              className="crd-btn-primary whitespace-nowrap"
            >
              {currentRun.status === 'loading' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isWork5Hold ? (
                <PauseCircle className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>
                {isWork5Hold
                  ? 'WORK 5 (ON HOLD)'
                  : `Run WORK ${activeWork.id}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowPayload((prev) => !prev)}
              aria-expanded={showPayload}
              className="crd-btn-secondary whitespace-nowrap"
            >
              <Code2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>{showPayload ? 'Hide Payload' : 'View Payload'}</span>
              {showPayload ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Workflow Spec & Ledger Grain Guardrails (Human-Readable, Zero Clutter) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="rounded-2xl bg-white/75 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Process Flow
            </div>
            <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
              {activeWork.processFlow}
            </p>
          </div>

          <div className="rounded-2xl bg-white/75 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Ledger Grain (Per Contract)
            </div>
            <div className="font-mono text-xs text-slate-800 dark:text-slate-100 space-y-0.5">
              <div>
                Mem_ID: <span className="font-bold text-indigo-600 dark:text-indigo-400">&quot;{structuredPayload.Mem_ID}&quot;</span>
              </div>
              <div className="truncate">
                NewLoanID: <span className="font-semibold">{structuredPayload.NewLoanID}</span>
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                Loan_ID_Detial: {structuredPayload.Loan_ID_Detial}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/75 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Invariants &amp; Output
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              {activeWork.outputSpec}
            </p>
            <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 pt-0.5">
              Zero-PII · Zero AI Financial Math · Paper = 0
            </div>
          </div>
        </div>

        {/* Dedicated WORK 4 Printing & EMS Notice Safe-Area Highlight */}
        {isWork4Print && (
          <div className="rounded-2xl bg-sky-50/90 dark:bg-sky-950/50 border border-sky-200/90 dark:border-sky-800/70 p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Printer className="h-4 w-4" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                WORK 4 · Printing &amp; EMS Notice (ลำดับเลข ก.2 · 9 หมวดบริษัท)
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                พื้นที่ปฏิบัติงาน WORK 4 รองรับระยะปลอดภัย iOS Safari Safe-Area ด้านล่างโดยไม่ถูกแถบนำทางบัง
                และยึดหลักออกรายงานดิจิทัล Paper = 0
              </p>
            </div>
          </div>
        )}

        {/* Execution Status Strip (True CORS ACK or Fail-Closed Error) */}
        {currentRun.status === 'success' && currentRun.ack && (
          <div className="rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200">
            <span className="inline-flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>ยืนยัน CORS JSON ACK สำเร็จ ({currentRun.ack.latencyMs} ms)</span>
            </span>
            <span className="font-mono text-[11px]">
              eventId: {currentRun.ack.eventId} · syncedAt: {currentRun.ack.syncedAt}
            </span>
          </div>
        )}

        {currentRun.status === 'error' && currentRun.errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50/90 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 p-3.5 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-relaxed">{currentRun.errorMessage}</span>
          </div>
        )}

        {/* Collapsible Raw JSON Payload Inspector (Hidden by Default) */}
        {showPayload && (
          <div className="rounded-2xl bg-slate-950 text-slate-100 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-indigo-300">
                Zero-PII Outbound Payload · WORK {activeWork.id} ({actionMeta.action})
              </span>
              <button
                type="button"
                onClick={handleCopyPayload}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              >
                {copiedPayload ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedPayload ? 'คัดลอกแล้ว' : 'คัดลอก JSON'}</span>
              </button>
            </div>
            <pre className="text-xs font-mono text-sky-200 bg-slate-900/90 rounded-xl p-3.5 overflow-x-auto leading-relaxed">
              {JSON.stringify(structuredPayload, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
