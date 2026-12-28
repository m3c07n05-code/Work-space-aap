import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Code2,
  ChevronDown,
  ChevronUp,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Printer,
  Copy,
  Check,
  PauseCircle,
  Lock,
  Info,
  RotateCcw,
  Eraser,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { WORK_CONFIGS, useWorkStore } from '@/lib/crd-work-store';
import {
  OtpInput,
  type OtpInputHandle,
  type OtpStatus,
} from '@/components/ui/otp-input';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import {
  backendGateway,
  normalizeMemId,
  VerifiedCorsAck,
} from '@/lib/backend-gateway';
import { resolveGateLockAction, useCrdGateSync } from '@/lib/workspace-ui-store';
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
  const gateSync = useCrdGateSync();

  const currentWorkId = controlledWorkId ?? activeWorkId ?? 1;
  const [showPayload, setShowPayload] = useState<boolean>(false);
  const [showTechInfo, setShowTechInfo] = useState<boolean>(false);
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);
  const [runStates, setRunStates] = useState<Record<number, RunOutcome>>({});

  const activeWork = useMemo(
    () => workConfigs.find((w) => w.id === currentWorkId) || workConfigs[0],
    [workConfigs, currentWorkId]
  );

  const actionMeta = WORK_ACTION_MAP[activeWork.id] || WORK_ACTION_MAP[1];
  const sampleMemDigits = actionMeta.sampleMemId.replace(/\D/g, '').slice(0, 5);
  const [memIdOtpValue, setMemIdOtpValue] = useState<string>(sampleMemDigits);
  const [memIdOtpStatus, setMemIdOtpStatus] = useState<OtpStatus>('idle');
  const [memIdSeedKey, setMemIdSeedKey] = useState<string>(sampleMemDigits);
  const [memIdResetNonce, setMemIdResetNonce] = useState<number>(0);
  const memIdOtpRef = useRef<OtpInputHandle | null>(null);

  useEffect(() => {
    const nextDigits = actionMeta.sampleMemId.replace(/\D/g, '').slice(0, 5);
    setMemIdOtpValue(nextDigits);
    setMemIdSeedKey(nextDigits);
    setMemIdOtpStatus('idle');
    setMemIdResetNonce((n) => n + 1);
  }, [activeWork.id, actionMeta.sampleMemId]);

  const effectiveMemId = useMemo(
    () =>
      memIdOtpValue.length > 0
        ? memIdOtpValue.padStart(5, '0')
        : normalizeMemId(actionMeta.sampleMemId),
    [memIdOtpValue, actionMeta.sampleMemId]
  );

  const structuredPayload = useMemo(
    () => ({
      action: actionMeta.action,
      workstream: `WORK${activeWork.id}`,
      workId: activeWork.id,
      Mem_ID: normalizeMemId(effectiveMemId),
      NewLoanID: actionMeta.sampleNewLoanId,
      Loan_ID_Detial: actionMeta.sampleLoanDetailId,
      aggregateCrossContracts: false,
      aiFinancialMath: false,
      zeroPii: true,
      paper: 0,
      ...actionMeta.extra,
    }),
    [activeWork.id, actionMeta, effectiveMemId]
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
      toast.info('WORK 5 พักชั่วคราว');
      return;
    }
    if (memIdOtpValue.length > 0 && memIdOtpValue.length < 5) {
      setMemIdOtpStatus('error');
      toast.error('กรุณากรอกรหัสสมาชิก (Mem_ID) ให้ครบ 5 หลัก');
      return;
    }
    if (!gateSync.isUnlocked) {
      resolveGateLockAction(gateSync.lockReason);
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
      toast.success(`WORK ${activeWork.id} สำเร็จ (${ack.latencyMs} ms)`);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : `รัน WORK ${activeWork.id} ไม่สำเร็จ`;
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
      toast.success('คัดลอก JSON แล้ว');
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
      className="work-list scroll-mt-20 md:scroll-mt-28 space-y-3 md:space-y-4"
      aria-label="แถบเลือกขั้นตอน WORK 1–9"
    >
      <div
        role="tablist"
        aria-label="เลือกขั้นตอนงาน WORK 1 ถึง 9"
        className="crd-waterdrop-track crd-waterdrop-track-fill xl:w-fit"
      >
        {workConfigs.map((w) => {
          const isSelected = w.id === activeWork.id;
          return (
            <button
              key={w.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={(e) => {
                handleSelectWork(w.id, w.name);
                e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
              }}
              className="crd-waterdrop-pill crd-waterdrop-pill-sm tabular-nums"
            >
              <span>WORK {w.id}</span>
            </button>
          );
        })}
      </div>

      {/* Crisp Operator Card */}
      <div className="crd-glass-card rounded-2xl p-5 sm:p-6 lg:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm">
              <span className="font-mono font-bold px-2.5 py-0.5 md:px-3 md:py-1 rounded-full bg-slate-900 text-white dark:bg-indigo-600 tabular-nums">
                WORK {activeWork.id}
              </span>
              <span
                className={`font-semibold px-2.5 py-0.5 md:px-3 md:py-1 rounded-full border text-[11px] md:text-xs lg:text-sm ${activeWork.badgeColor}`}
              >
                {activeWork.status}
              </span>
              <span className="font-mono tabular-nums text-[11px] md:text-xs lg:text-sm text-slate-500 dark:text-slate-400">
                {activeWork.count}
              </span>
            </div>

            <h3 className="font-display text-base sm:text-lg lg:text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
              {activeWork.name}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:gap-2.5 shrink-0">
            {!gateSync.isUnlocked && !isWork5Hold && (
              <button
                type="button"
                data-gate-lock-badge
                onClick={() => resolveGateLockAction(gateSync.lockReason)}
                className="px-3 py-1.5 md:px-3.5 md:py-2 rounded-full text-xs md:text-sm font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/20 cursor-pointer transition-colors"
              >
                {gateSync.lockBadgeText}
              </button>
            )}

            <button
              type="button"
              disabled={currentRun.status === 'loading' || isWork5Hold || !gateSync.isUnlocked}
              data-isolated-dispatch-btn
              onClick={handleRunWork}
              className="crd-btn-primary !h-9 !min-h-[36px] md:!h-10 md:!min-h-[40px] md:!px-5 whitespace-nowrap"
            >
              {currentRun.status === 'loading' ? (
                <Loader2 className="h-3.5 w-3.5 md:h-4 md:w-4 animate-spin" />
              ) : isWork5Hold ? (
                <PauseCircle className="h-3.5 w-3.5 md:h-4 md:w-4" />
              ) : !gateSync.isUnlocked ? (
                <Lock className="h-3.5 w-3.5 md:h-4 md:w-4" />
              ) : (
                <Play className="h-3.5 w-3.5 md:h-4 md:w-4" />
              )}
              <span>
                {isWork5Hold ? 'รอเชื่อม' : `รัน WORK ${activeWork.id}`}
              </span>
            </button>

            {activeWork.id === 9 && (
              <Link
                to="/work/9"
                data-isolated-work9-link
                className="crd-btn-secondary !h-9 !min-h-[44px] md:!h-10 md:!min-h-[40px] !px-3.5 md:!px-4 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5 md:h-4 md:w-4 text-indigo-600 dark:text-indigo-400" />
                <span>เปิด WORK 9 (/work/9)</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setShowTechInfo((prev) => !prev)}
              aria-expanded={showTechInfo}
              title="ข้อมูลสเปกและโครงสร้าง"
              className="crd-btn-secondary !h-9 !min-h-[36px] md:!h-10 md:!min-h-[40px] !px-3 md:!px-3.5"
            >
              <Info className="h-3.5 w-3.5 md:h-4 md:w-4 text-indigo-600 dark:text-indigo-400" />
            </button>

            <button
              type="button"
              onClick={() => setShowPayload((prev) => !prev)}
              aria-expanded={showPayload}
              className="crd-btn-secondary !h-9 !min-h-[36px] md:!h-10 md:!min-h-[40px] md:!px-4 whitespace-nowrap"
            >
              <Code2 className="h-3.5 w-3.5 md:h-4 md:w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Payload</span>
              {showPayload ? (
                <ChevronUp className="h-3.5 w-3.5 md:h-4 md:w-4" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 md:h-4 md:w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Interactive 5-Digit Member ID (Mem_ID) Entry for Isolated Action */}
        <div
          data-isolated-memid-otp
          className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white/75 dark:bg-slate-900/55 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 min-w-0"
        >
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <span>รหัสสมาชิก 5 หลัก (Mem_ID — ซิงก์ JSON Payload)</span>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 tabular-nums">
                Mem_ID: {structuredPayload.Mem_ID}
              </span>
            </div>
            <OtpInput
              key={`${activeWork.id}-${memIdResetNonce}`}
              ref={memIdOtpRef}
              length={5}
              mode="numeric"
              groupEvery={0}
              defaultValue={memIdSeedKey}
              disabled={isWork5Hold}
              status={memIdOtpStatus}
              label="รหัสสมาชิก 5 หลัก (Mem_ID — ซิงก์ Payload อัตโนมัติ)"
              hint="พิมพ์หรือวางตัวเลข 5 หลัก (0–9)"
              errorMessage="กรุณากรอกรหัสสมาชิกให้ครบ 5 หลัก"
              successMessage="ซิงก์รหัสสมาชิก 5 หลักเข้า JSON Payload แล้ว"
              onChange={(val) => {
                setMemIdOtpValue(val);
                setMemIdOtpStatus(val.length === 5 ? 'success' : 'idle');
              }}
              onComplete={() => setMemIdOtpStatus('success')}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-isolated-memid-clear
              disabled={isWork5Hold}
              onClick={() => {
                memIdOtpRef.current?.clear();
                setMemIdOtpValue('');
                setMemIdOtpStatus('idle');
              }}
              className="crd-btn-secondary !min-h-[44px] sm:!min-h-[38px] sm:!h-[38px] !px-3.5 text-xs font-semibold whitespace-nowrap"
            >
              <Eraser className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
              <span>ล้าง 5 หลัก</span>
            </button>
            <button
              type="button"
              data-isolated-memid-reset
              disabled={isWork5Hold}
              onClick={() => {
                setMemIdOtpValue(sampleMemDigits);
                setMemIdSeedKey(sampleMemDigits);
                setMemIdOtpStatus('idle');
                setMemIdResetNonce((n) => n + 1);
              }}
              className="crd-btn-secondary !min-h-[44px] sm:!min-h-[38px] sm:!h-[38px] !px-3.5 text-xs font-semibold whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>ค่าตัวอย่าง {sampleMemDigits}</span>
            </button>
          </div>
        </div>

        {/* Discreet Technical Spec Drawer ([ⓘ] Collapsed by Default) */}
        {showTechInfo && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 pt-1">
            <div className="rounded-xl bg-white/75 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3 md:p-4 space-y-1">
              <div className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-slate-500">
                Process
              </div>
              <p className="text-xs md:text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                {activeWork.processFlow}
              </p>
            </div>

            <div className="rounded-xl bg-white/75 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3 md:p-4 space-y-1 font-mono text-xs md:text-sm">
              <div className="text-[10px] md:text-xs font-sans font-semibold uppercase tracking-wide text-slate-500">
                Sample Keys
              </div>
              <div>Mem_ID: &quot;{structuredPayload.Mem_ID}&quot;</div>
              <div className="truncate">NewLoanID: {structuredPayload.NewLoanID}</div>
            </div>

            <div className="rounded-xl bg-white/75 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3 md:p-4 space-y-1">
              <div className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-slate-500">
                Output
              </div>
              <p className="text-xs md:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {activeWork.outputSpec}
              </p>
            </div>
          </div>
        )}

        {isWork4Print && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 md:px-3.5 rounded-full bg-sky-500/10 border border-sky-500/25 text-xs md:text-sm font-semibold text-sky-700 dark:text-sky-300">
            <Printer className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
            <span>A6 · NO_AUTO_PRINT · Paper=0</span>
          </div>
        )}

        {activeWork.id === 9 && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 md:px-3.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs md:text-sm font-semibold text-emerald-800 dark:text-emerald-200">
            <Lock className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
            <span>Standalone PM-Only · 3-Output Preview · NO_AUTO_PRINT · Paper=0</span>
          </div>
        )}

        {currentRun.status === 'success' && currentRun.ack && (
          <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm text-emerald-800 dark:text-emerald-200 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>ACK ({currentRun.ack.latencyMs} ms)</span>
            </span>
            <span className="font-mono text-[11px] md:text-xs">{currentRun.ack.eventId}</span>
          </div>
        )}

        {currentRun.status === 'error' && currentRun.errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50/90 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 px-3.5 py-2.5 flex items-center gap-2 text-xs md:text-sm text-rose-700 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span className="truncate">{currentRun.errorMessage}</span>
          </div>
        )}

        {/* Collapsible Raw JSON Payload Inspector (Hidden by Default) */}
        {showPayload && (
          <div className="rounded-2xl bg-slate-950 text-slate-100 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs md:text-sm font-semibold text-indigo-300">
                Zero-PII Outbound Payload · WORK {activeWork.id} ({actionMeta.action})
              </span>
              <button
                type="button"
                onClick={handleCopyPayload}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] md:text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              >
                {copiedPayload ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedPayload ? 'คัดลอกแล้ว' : 'คัดลอก JSON'}</span>
              </button>
            </div>
            <pre className="text-xs md:text-sm font-mono text-sky-200 bg-slate-900/90 rounded-xl p-3.5 overflow-x-auto leading-relaxed">
              {JSON.stringify(structuredPayload, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
