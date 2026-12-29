import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Eraser,
  ExternalLink,
  FileText,
  Lock,
  Mail,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Stamp,
  UserSearch,
} from 'lucide-react';
import {
  OtpInput,
  type OtpInputHandle,
  type OtpStatus,
} from '@/components/ui/otp-input';
import { toast } from '@/components/ui/toaster';
import {
  WORK9_A6_LOCKED_OFFSETS,
  WORK9_LOCK_RULE_DATE,
  WORK9_OUTPUT_TABS,
  WORK9_SAMPLE_MEMBERS,
  WORK9_VERIFICATION_GATES,
  buildWork9HandoffPayload,
  canSelectWork9Contract,
  evaluateWork9PrePrintGate,
  getVisibleWork9Contracts,
  isLocalCms2Hostname,
  lookupWork9Members,
  normalizeWork9MemId,
  validateWork9AddressLine1,
  type Work9OutputKey,
  type Work9SampleContract,
  type Work9SampleMember,
} from '@/lib/work9-letter';

const A6_LANDSCAPE_BASE_WIDTH_PX = 559; // 148mm at 96 DPI
const A6_LANDSCAPE_BASE_HEIGHT_PX = 397; // 105mm at 96 DPI

export interface Work9IndividualLetterStudioProps {
  embedded?: boolean;
}

const STUDIO_STEPS = [
  { id: 'work9-step-1', num: 1, label: '1. ค้นหาสมาชิก' },
  { id: 'work9-step-2', num: 2, label: '2. เลือกสัญญา พม.' },
  { id: 'work9-step-3', num: 3, label: '3. พรีวิว 3 เอกสาร' },
  { id: 'work9-step-4', num: 4, label: '4. ตรวจก่อนพิมพ์' },
] as const;

export function Work9IndividualLetterStudio({
  embedded = false,
}: Work9IndividualLetterStudioProps): React.ReactElement {
  // Step 1 — Exact 5-digit Mem_ID lookup + free-text search fallback
  const [memIdDigits, setMemIdDigits] = useState<string>('00001');
  const [otpSeed, setOtpSeed] = useState<string>('00001');
  const [otpResetNonce, setOtpResetNonce] = useState<number>(0);
  const [freeTextQuery, setFreeTextQuery] = useState<string>('');
  const [selectedMemId, setSelectedMemId] = useState<string>('00001');
  const memIdOtpRef = useRef<OtpInputHandle | null>(null);

  // Step 2 — Strict contract separation + Standalone PM-Only rule
  const [showNonPmLocked, setShowNonPmLocked] = useState<boolean>(false);
  const [selectedContractId, setSelectedContractId] = useState<string>('PM-SAMPLE-2569-001');

  // Step 3 — 3-Output Preview Switcher (Notice A4 / Dispatch Cover A4 / EMS A6)
  const [activeOutput, setActiveOutput] = useState<Work9OutputKey>('notice');
  const a6StageRef = useRef<HTMLDivElement | null>(null);
  const [a6Scale, setA6Scale] = useState<number>(0.85);

  // Step 4 — Pre-Print Verification Gate & Fail-Closed Handoff
  const [checkedGateIds, setCheckedGateIds] = useState<Record<string, boolean>>({});
  const [showHandoffJson, setShowHandoffJson] = useState<boolean>(false);
  const [copiedHandoff, setCopiedHandoff] = useState<boolean>(false);

  // Active step indicator
  const [activeStepNum, setActiveStepNum] = useState<number>(1);

  const isLocalCms2Runtime = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return isLocalCms2Hostname(window.location.hostname);
  }, []);

  const lookupResult = useMemo(
    () => lookupWork9Members(memIdDigits, freeTextQuery, WORK9_SAMPLE_MEMBERS),
    [memIdDigits, freeTextQuery]
  );

  const otpStatus: OtpStatus = useMemo(() => {
    if (memIdDigits.length === 5) {
      return lookupResult.exactMismatch ? 'error' : 'success';
    }
    return 'idle';
  }, [memIdDigits.length, lookupResult.exactMismatch]);

  const activeMember: Work9SampleMember | null = useMemo(() => {
    if (lookupResult.matches.length === 0) return null;
    const found = lookupResult.matches.find((m) => m.memId === selectedMemId);
    return found ?? lookupResult.matches[0];
  }, [lookupResult.matches, selectedMemId]);

  const visibleContracts = useMemo<Work9SampleContract[]>(() => {
    if (!activeMember) return [];
    return getVisibleWork9Contracts(activeMember.contracts, showNonPmLocked);
  }, [activeMember, showNonPmLocked]);

  const activeContract: Work9SampleContract | null = useMemo(() => {
    if (!activeMember) return null;
    const eligible = activeMember.contracts.filter(canSelectWork9Contract);
    if (eligible.length === 0) return null;
    const match = eligible.find((c) => c.newLoanId === selectedContractId);
    return match ?? eligible[0];
  }, [activeMember, selectedContractId]);

  // Keep selected member & contract IDs aligned when lookup narrows
  useEffect(() => {
    if (activeMember && activeMember.memId !== selectedMemId) {
      setSelectedMemId(activeMember.memId);
    }
  }, [activeMember, selectedMemId]);

  useEffect(() => {
    if (activeContract && activeContract.newLoanId !== selectedContractId) {
      setSelectedContractId(activeContract.newLoanId);
    }
  }, [activeContract, selectedContractId]);

  // Scale-to-fit true 148x105mm landscape A6 slip so 390px mobile has 0px overflow
  useEffect(() => {
    if (activeOutput !== 'ems_a6') return;
    const el = a6StageRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = el.clientWidth;
      if (available > 0) {
        const next = Math.min(1, Math.max(0.45, available / A6_LANDSCAPE_BASE_WIDTH_PX));
        setA6Scale(Number(next.toFixed(4)));
      }
    };

    const raf = requestAnimationFrame(updateScale);
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateScale);
      observer.observe(el);
      return () => {
        cancelAnimationFrame(raf);
        observer.disconnect();
      };
    }
    window.addEventListener('resize', updateScale);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScale);
    };
  }, [activeOutput, activeMember, activeContract]);

  const addressCheck = useMemo(
    () => validateWork9AddressLine1(activeMember?.addressLine1 ?? ''),
    [activeMember?.addressLine1]
  );

  const gateEval = useMemo(
    () => evaluateWork9PrePrintGate(checkedGateIds, activeContract, isLocalCms2Runtime),
    [checkedGateIds, activeContract, isLocalCms2Runtime]
  );

  const handoffPayload = useMemo(
    () =>
      buildWork9HandoffPayload(
        activeMember,
        activeContract,
        activeOutput,
        checkedGateIds,
        isLocalCms2Runtime
      ),
    [activeMember, activeContract, activeOutput, checkedGateIds, isLocalCms2Runtime]
  );

  const handleSelectSampleMember = (sampleMemId: string) => {
    const normalized = normalizeWork9MemId(sampleMemId);
    setFreeTextQuery('');
    setMemIdDigits(normalized);
    setOtpSeed(normalized);
    setSelectedMemId(normalized);
    setOtpResetNonce((n) => n + 1);
    setCheckedGateIds({});
    setActiveStepNum(2);
  };

  const handleClearOtp = () => {
    memIdOtpRef.current?.clear();
    setMemIdDigits('');
    setOtpSeed('');
    setOtpResetNonce((n) => n + 1);
  };

  const handleScrollToStep = (stepNum: number, elementId: string) => {
    setActiveStepNum(stepNum);
    if (typeof document !== 'undefined') {
      document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOutputTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const currentIndex = WORK9_OUTPUT_TABS.findIndex((t) => t.key === activeOutput);
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (currentIndex + delta + WORK9_OUTPUT_TABS.length) % WORK9_OUTPUT_TABS.length;
    const nextTab = WORK9_OUTPUT_TABS[nextIdx];
    if (nextTab) {
      setActiveOutput(nextTab.key);
      document.getElementById(`work9-output-tab-${nextTab.key}`)?.focus();
    }
  };

  const handleToggleGateCheck = (gateId: string) => {
    setCheckedGateIds((prev) => ({
      ...prev,
      [gateId]: !prev[gateId],
    }));
    setActiveStepNum(4);
  };

  const handleCheckAllGates = () => {
    const allChecked: Record<string, boolean> = {};
    for (const g of WORK9_VERIFICATION_GATES) {
      allChecked[g.id] = true;
    }
    setCheckedGateIds(allChecked);
    setActiveStepNum(4);
  };

  const handleResetGates = () => {
    setCheckedGateIds({});
    setShowHandoffJson(false);
  };

  const handleTriggerLocalHandoff = () => {
    if (!gateEval.canEnableLocalHandoff) {
      toast.info('Cloud Mode (Fail-Closed): ปิดส่งต่อพิมพ์จริงอัตโนมัติ (Paper=0)');
      return;
    }
    setShowHandoffJson(true);
    toast.info(
      'NO_AUTO_PRINT (Paper=0): พร้อมส่งต่อสคริปต์ build_work9_letter_draft.py บน CMS-2'
    );
  };

  const handleCopyHandoff = async () => {
    if (!gateEval.allChecklistPassed) {
      toast.error('กรุณาติ๊กตรวจครบทั้ง 5 ข้อก่อนคัดลอก JSON ส่งต่อ');
      return;
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(handoffPayload, null, 2));
      setCopiedHandoff(true);
      setShowHandoffJson(true);
      toast.success('คัดลอก Zero-PII Handoff JSON สำหรับ CMS-2 แล้ว');
      setTimeout(() => setCopiedHandoff(false), 1800);
    } catch {
      setShowHandoffJson(true);
      toast.info('เปิดกล่อง JSON ส่งต่อให้คัดลอกด้านล่างแล้ว');
    }
  };

  const activeOutputMeta =
    WORK9_OUTPUT_TABS.find((t) => t.key === activeOutput) ?? WORK9_OUTPUT_TABS[0];

  const studioBody = (
    <>
      {/* Header Bento Card */}
      <header className="bento-card p-5 sm:p-6 space-y-4 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 min-w-0">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span>WORK 9 · พิมพ์จดหมายเฉพาะราย</span>
              </span>
              <span
                data-work9-sample-badge
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-sky-500/12 text-sky-800 dark:text-sky-200 border border-sky-500/30"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>[SAMPLE DATA]</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold crd-badge-verified">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Standalone PM-Only ({WORK9_LOCK_RULE_DATE}) · ไม่ผูก WORK 4</span>
              </span>
              <span
                data-work9-no-auto-print-badge
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold crd-badge-pending"
              >
                <Printer className="h-3.5 w-3.5 shrink-0" />
                <span>NO_AUTO_PRINT · Paper=0</span>
              </span>
            </div>

            <div className="space-y-1 min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                ศูนย์จัดทำจดหมายเฉพาะราย WORK 9 (Standalone PM-Only)
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                ค้นหาเลขสมาชิก 5 หลัก → เลือกสัญญา พม. เดี่ยว (ห้ามรวมยอดข้ามสัญญา) → พรีวิวครบ 3 เอกสาร → ตรวจก่อนส่งต่อ CMS-2
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {embedded ? (
              <Link
                to="/work/9"
                className="crd-btn-secondary min-h-[44px] px-4 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>เปิดหน้าเต็ม (/work/9)</span>
              </Link>
            ) : (
              <Link
                to="/work/9/plan"
                className="crd-btn-secondary min-h-[44px] px-4 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>ดูพิมพ์เขียว WORK 9</span>
              </Link>
            )}
          </div>
        </div>

        {/* 4-Step Interactive Progress Strip (Liquid Water-Drop Track) */}
        <div
          role="navigation"
          aria-label="ขั้นตอนการทำงาน WORK 9"
          className="crd-waterdrop-track crd-waterdrop-track-fill xl:w-fit"
        >
          {STUDIO_STEPS.map((st) => {
            const isActive = activeStepNum === st.num;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={isActive}
                onClick={(e) => {
                  handleScrollToStep(st.num, st.id);
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                className="crd-waterdrop-pill tabular-nums"
              >
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Responsive Workbench Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start min-w-0">
        {/* Left Column: Step 1 (Lookup), Step 2 (Contract), Step 4 (Pre-Print Gate) */}
        <div className="xl:col-span-5 space-y-5 min-w-0">
          {/* STEP 1 — Member Lookup */}
          <section
            id="work9-step-1"
            data-work9-step1
            aria-label="ขั้นตอนที่ 1 ค้นหาสมาชิก"
            className="bento-card p-4 sm:p-5 space-y-4 min-w-0 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/75 dark:border-slate-700/70">
              <div className="flex items-center gap-2 min-w-0">
                <UserSearch className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  ขั้นตอนที่ 1 · ค้นหาสมาชิก (Mem_ID)
                </h2>
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                READ-ONLY
              </span>
            </div>

            <div className="space-y-3 min-w-0">
              <OtpInput
                key={`work9-otp-${otpResetNonce}`}
                ref={memIdOtpRef}
                length={5}
                mode="numeric"
                groupEvery={0}
                defaultValue={otpSeed}
                status={otpStatus}
                label="รหัสสมาชิก 5 หลัก (Mem_ID — ค้นหาตรงตัว)"
                hint="พิมพ์หรือวางตัวเลข 5 หลัก เช่น 00001, 00002, 00003"
                errorMessage="ไม่พบรหัสสมาชิก 5 หลักนี้ในชุดข้อมูลตัวอย่าง"
                successMessage="พบข้อมูลสมาชิกตัวอย่างตรงตัว (Read-Only)"
                onChange={(val) => {
                  setMemIdDigits(val);
                  if (val.length === 5) {
                    setSelectedMemId(val);
                  }
                }}
                onComplete={(val) => {
                  setMemIdDigits(val);
                  setSelectedMemId(val);
                  setActiveStepNum(2);
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="crd-waterdrop-track sm:w-fit"
                  role="group"
                  aria-label="เลือกเลขสมาชิกตัวอย่าง"
                >
                  {WORK9_SAMPLE_MEMBERS.map((m) => {
                    const active = memIdDigits === m.memId;
                    return (
                      <button
                        key={m.memId}
                        type="button"
                        data-work9-sample-pick={m.memId}
                        aria-pressed={active}
                        onClick={() => handleSelectSampleMember(m.memId)}
                        className="crd-waterdrop-pill crd-waterdrop-pill-sm font-mono tabular-nums"
                      >
                        {m.memId}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-work9-clear-otp
                  onClick={handleClearOtp}
                  className="crd-btn-secondary min-h-[44px] px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Eraser className="h-3.5 w-3.5 shrink-0" />
                  <span>ล้าง 5 หลัก</span>
                </button>
              </div>
            </div>

            {/* Optional Free-Text Fallback */}
            <div className="space-y-1.5 min-w-0">
              <label
                htmlFor="work9-freetext-search"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                ค้นหาสำรอง (ข้อความอิสระ — ชื่อตัวอย่าง / สาขา / NewLoanID)
              </label>
              <div className="relative min-w-0">
                <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="work9-freetext-search"
                  data-work9-freetext-input
                  type="text"
                  value={freeTextQuery}
                  onChange={(e) => {
                    setFreeTextQuery(e.target.value);
                    if (e.target.value.trim().length > 0 && memIdDigits.length === 5) {
                      setMemIdDigits('');
                      setOtpSeed('');
                      setOtpResetNonce((n) => n + 1);
                    }
                  }}
                  placeholder="เช่น SAMPLE-A หรือ PM-SAMPLE-2569-014"
                  className="w-full min-h-[44px] rounded-2xl border border-slate-300/90 dark:border-slate-700 bg-white/90 dark:bg-slate-900/75 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/45"
                />
              </div>
            </div>

            {/* Free-text multi-match chooser */}
            {lookupResult.mode !== 'exact_memid' && lookupResult.matches.length > 1 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  พบสมาชิกตัวอย่าง {lookupResult.matches.length} ราย (คลิกเพื่อเลือก):
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {lookupResult.matches.map((m) => {
                    const isPicked = activeMember?.memId === m.memId;
                    return (
                      <button
                        key={m.memId}
                        type="button"
                        aria-pressed={isPicked}
                        onClick={() => handleSelectSampleMember(m.memId)}
                        className={`w-full min-h-[44px] text-left rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isPicked
                            ? 'crd-waterdrop-card-active'
                            : 'bg-white/75 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {m.displayName}
                        </span>
                        <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                          {m.memId}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Matched Member Summary Card */}
            {activeMember ? (
              <div
                data-work9-member-summary
                className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/55 dark:bg-indigo-950/30 p-3.5 space-y-2 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-800 dark:text-indigo-200 tabular-nums">
                    Mem_ID: {activeMember.memId}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold crd-badge-verified">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>{activeMember.statusBadge}</span>
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeMember.displayName}
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300">
                  {activeMember.branchLabel}
                </div>
                <div className="pt-2 border-t border-indigo-200/70 dark:border-indigo-800/50 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-semibold">ที่อยู่บรรทัดที่ 1 (EMS A6 ≤ 42 ตัวอักษร):</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        addressCheck.valid
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {addressCheck.length}/{addressCheck.maxChars}
                    </span>
                  </div>
                  <div className="break-words">{activeMember.addressLine1}</div>
                  <div className="break-words">
                    {activeMember.addressLine2} · {activeMember.postalCode}
                  </div>
                </div>
              </div>
            ) : (
              <div
                role="alert"
                data-work9-lookup-empty
                className="rounded-2xl border border-rose-300/80 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/35 p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">ไม่พบข้อมูลสมาชิกที่ตรงกัน</div>
                  <p>
                    ระบบค้นหาเลขสมาชิกแบบตรงตัวเท่านั้น (ห้ามเดา/จับคู่คลุมเครือ) กรุณาเลือกตัวอย่าง{' '}
                    <span className="font-mono font-bold">00001</span>,{' '}
                    <span className="font-mono font-bold">00002</span> หรือ{' '}
                    <span className="font-mono font-bold">00003</span>
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* STEP 2 — Contract Selector (Strict Separation + Standalone PM-Only) */}
          <section
            id="work9-step-2"
            data-work9-step2
            aria-label="ขั้นตอนที่ 2 เลือกสัญญา พม."
            className="bento-card p-4 sm:p-5 space-y-4 min-w-0 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/75 dark:border-slate-700/70">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  ขั้นตอนที่ 2 · เลือกสัญญาเดี่ยว (PM-Only)
                </h2>
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold crd-badge-verified">
                ห้ามรวมยอดข้ามสัญญา
              </span>
            </div>

            <div className="rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
              <strong className="font-semibold">กฎ Standalone PM-Only ({WORK9_LOCK_RULE_DATE}):</strong>{' '}
              เลือกได้เฉพาะสัญญาเงินกู้ พม. ทีละ 1 สัญญา (<span className="font-mono">NewLoanID</span>) และไม่ผูกคิวพิมพ์กับ WORK 4
            </div>

            {/* Liquid Water-Drop Contract Filter */}
            <div
              className="crd-waterdrop-track crd-waterdrop-track-fill"
              role="group"
              aria-label="กรองประเภทสัญญา WORK 9"
            >
              <button
                type="button"
                data-work9-filter="pm-only"
                aria-pressed={!showNonPmLocked}
                onClick={() => setShowNonPmLocked(false)}
                className="crd-waterdrop-pill crd-waterdrop-pill-sm"
              >
                เฉพาะ พม. (PM-Only)
              </button>
              <button
                type="button"
                data-work9-filter="all"
                aria-pressed={showNonPmLocked}
                onClick={() => setShowNonPmLocked(true)}
                className="crd-waterdrop-pill crd-waterdrop-pill-sm"
              >
                ดูทั้งหมด (สัญญาอื่นถูกล็อก)
              </button>
            </div>

            <div className="space-y-2.5 min-w-0">
              {visibleContracts.length > 0 ? (
                visibleContracts.map((contract) => {
                  const eligible = canSelectWork9Contract(contract);
                  const isSelected = eligible && activeContract?.newLoanId === contract.newLoanId;

                  if (!eligible) {
                    return (
                      <button
                        key={contract.newLoanId}
                        type="button"
                        disabled
                        data-work9-contract-row={contract.newLoanId}
                        data-work9-contract-locked="true"
                        className="w-full min-h-[44px] text-left rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/40 p-3.5 opacity-80 cursor-not-allowed space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                            {contract.newLoanId}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold crd-badge-fail">
                            <Ban className="h-3.5 w-3.5 shrink-0" />
                            <span>ล็อก (ไม่ใช่ พม.)</span>
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {contract.contractTypeLabel} · {contract.blockedReason}
                        </div>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={contract.newLoanId}
                      type="button"
                      data-work9-contract-row={contract.newLoanId}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedContractId(contract.newLoanId);
                        setCheckedGateIds({});
                        setActiveStepNum(3);
                      }}
                      className={`w-full min-h-[44px] text-left rounded-2xl border p-3.5 transition-[color,background-color,border-color,box-shadow,transform] cursor-pointer space-y-2 min-w-0 ${
                        isSelected
                          ? 'crd-waterdrop-card-active'
                          : 'bg-white/80 dark:bg-slate-900/60 border-slate-200/90 dark:border-slate-700 hover:border-sky-300'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                          {contract.newLoanId}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold crd-badge-verified">
                          {isSelected && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                          <span>พม. (PM-Only)</span>
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                        {contract.letterReason}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                        <span>Key: {contract.loanDetailId}</span>
                        <span>ค้าง: {contract.overdueInstallments} งวด</span>
                        <span>Comment: {contract.commentSlots.length} ช่อง</span>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-600 dark:text-slate-300">
                  ไม่พบสัญญา พม. ในสมาชิกที่เลือก
                </div>
              )}
            </div>
          </section>

          {/* STEP 4 — Pre-Print Verification Gate */}
          <section
            id="work9-step-4"
            data-work9-step4
            aria-label="ขั้นตอนที่ 4 ตรวจก่อนพิมพ์"
            className="bento-card p-4 sm:p-5 space-y-4 min-w-0 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/75 dark:border-slate-700/70">
              <div className="flex items-center gap-2 min-w-0">
                <ClipboardCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  ขั้นตอนที่ 4 · ด่านตรวจก่อนพิมพ์ (Pre-Print Gate)
                </h2>
              </div>
              <span
                data-work9-gate-counter
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-bold tabular-nums ${
                  gateEval.allChecklistPassed ? 'crd-badge-verified' : 'crd-badge-pending'
                }`}
              >
                {gateEval.passedCount}/{gateEval.totalCount} ผ่านแล้ว
              </span>
            </div>

            <div className="space-y-2.5">
              {WORK9_VERIFICATION_GATES.map((gate) => {
                const checked = Boolean(checkedGateIds[gate.id]);
                return (
                  <label
                    key={gate.id}
                    className={`flex items-start gap-3 p-3 rounded-2xl border min-h-[44px] cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-50/75 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                        : 'bg-white/75 dark:bg-slate-900/55 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      data-work9-gate-check={gate.id}
                      checked={checked}
                      onChange={() => handleToggleGateCheck(gate.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 accent-indigo-600 shrink-0 cursor-pointer"
                    />
                    <span className="space-y-0.5 min-w-0">
                      <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">
                        {gate.title}
                      </span>
                      <span className="block text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {gate.detail}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-work9-check-all
                onClick={handleCheckAllGates}
                className="crd-btn-secondary min-h-[44px] px-4 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>ติ๊กตรวจครบ 5 ข้อ</span>
              </button>
              <button
                type="button"
                data-work9-reset-gates
                onClick={handleResetGates}
                className="crd-btn-secondary min-h-[44px] px-4 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>ล้างเช็กลิสต์</span>
              </button>
            </div>

            {/* Fail-Closed Handoff Box */}
            <div
              data-work9-handoff-status
              className={`rounded-2xl border p-3.5 space-y-3 text-xs ${
                gateEval.canEnableLocalHandoff
                  ? 'border-emerald-300/90 bg-emerald-50/75 dark:bg-emerald-950/30 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'border-amber-300/90 bg-amber-50/75 dark:bg-amber-950/30 dark:border-amber-800 text-amber-950 dark:text-amber-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold">{gateEval.handoffStatus}</span>
                <span className="font-mono font-semibold tabular-nums">Paper=0 · NO_AUTO_PRINT</span>
              </div>
              <p className="leading-relaxed">{gateEval.statusMessage}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  data-work9-local-handoff-btn
                  disabled={!gateEval.canEnableLocalHandoff}
                  onClick={handleTriggerLocalHandoff}
                  className="crd-btn-primary min-h-[44px] px-4 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Printer className="h-4 w-4 shrink-0" />
                  <span>
                    {isLocalCms2Runtime ? 'เปิดคำสั่ง CMS-2 Dry-Run' : 'CMS-2 เท่านั้น (Cloud ล็อก)'}
                  </span>
                </button>

                <button
                  type="button"
                  data-work9-copy-handoff-btn
                  disabled={!gateEval.allChecklistPassed}
                  onClick={handleCopyHandoff}
                  className="crd-btn-secondary min-h-[44px] px-4 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {copiedHandoff ? (
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Copy className="h-4 w-4 shrink-0" />
                  )}
                  <span>{copiedHandoff ? 'คัดลอกแล้ว' : 'คัดลอก Handoff JSON'}</span>
                </button>
              </div>
            </div>

            {showHandoffJson && (
              <div className="rounded-2xl bg-slate-950 text-slate-100 border border-slate-800 p-3.5 space-y-2">
                <div className="font-mono text-xs font-semibold text-sky-300">
                  Zero-PII Handoff Payload (WORK 9 Standalone PM-Only)
                </div>
                <pre className="text-xs font-mono text-sky-100 bg-slate-900 rounded-xl p-3 overflow-x-auto leading-relaxed">
                  {JSON.stringify(handoffPayload, null, 2)}
                </pre>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Step 3 — 3-Output Preview Studio (Receipt-Checkout Preview Style) */}
        <section
          id="work9-step-3"
          data-work9-step3
          aria-label="ขั้นตอนที่ 3 พรีวิวชุดเอกสาร 3 แบบ"
          className="xl:col-span-7 bento-card p-4 sm:p-6 space-y-5 min-w-0 scroll-mt-24"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/75 dark:border-slate-700/70">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  ขั้นตอนที่ 3 · พรีวิวชุดเอกสาร 3 แบบ (Standalone WORK 9)
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {activeOutputMeta.subtitle} · {activeOutputMeta.paperSize}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold crd-badge-pending shrink-0 w-fit">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>NO_AUTO_PRINT · Paper=0</span>
            </span>
          </div>

          {/* Compact Receipt Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/75 dark:bg-slate-900/55 px-3 py-2 min-w-0">
              <div className="text-slate-500 dark:text-slate-400 font-semibold">Mem_ID</div>
              <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums truncate">
                {activeMember?.memId ?? '-'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/75 dark:bg-slate-900/55 px-3 py-2 min-w-0">
              <div className="text-slate-500 dark:text-slate-400 font-semibold">NewLoanID</div>
              <div className="font-mono font-bold text-indigo-700 dark:text-indigo-300 tabular-nums truncate">
                {activeContract?.newLoanId ?? '-'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/75 dark:bg-slate-900/55 px-3 py-2 min-w-0">
              <div className="text-slate-500 dark:text-slate-400 font-semibold">โหมด</div>
              <div className="font-mono font-bold text-emerald-700 dark:text-emerald-300 truncate">
                PM-Only
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/75 dark:bg-slate-900/55 px-3 py-2 min-w-0">
              <div className="text-slate-500 dark:text-slate-400 font-semibold">ชุดข้อมูล</div>
              <div className="font-mono font-bold text-sky-800 dark:text-sky-300 truncate">
                [SAMPLE DATA]
              </div>
            </div>
          </div>

          {/* 3-Output Liquid Water-Drop Tab Switcher */}
          <div
            role="tablist"
            aria-label="เลือกพรีวิวเอกสาร WORK 9"
            onKeyDown={handleOutputTabKeyDown}
            className="crd-waterdrop-track crd-waterdrop-track-fill"
          >
            {WORK9_OUTPUT_TABS.map((tab) => {
              const selected = activeOutput === tab.key;
              return (
                <button
                  key={tab.key}
                  id={`work9-output-tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`work9-preview-panel-${tab.key}`}
                  tabIndex={selected ? 0 : -1}
                  data-work9-output-tab={tab.key}
                  onClick={(e) => {
                    setActiveOutput(tab.key);
                    setActiveStepNum(3);
                    e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                  }}
                  className="crd-waterdrop-pill"
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Receipt-Checkout Preview Paper Stage */}
          <div
            id={`work9-preview-panel-${activeOutput}`}
            role="tabpanel"
            aria-labelledby={`work9-output-tab-${activeOutput}`}
            data-work9-preview-panel={activeOutput}
            className="rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/60 p-3 sm:p-5 min-w-0"
          >
            {!activeMember || !activeContract ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-600 bg-white/85 dark:bg-slate-950/60 p-8 text-center text-sm text-slate-600 dark:text-slate-300">
                กรุณาเลือกสมาชิกและสัญญา พม. (PM-Only) ในขั้นตอนที่ 1 และ 2 เพื่อแสดงพรีวิวเอกสาร
              </div>
            ) : activeOutput === 'notice' ? (
              /* OUTPUT 1: หนังสือแจ้งชำระหนี้ (Notice Letter A4) */
              <article className="bg-white text-slate-900 border-2 border-dashed border-slate-300 rounded-2xl shadow-sm p-4 sm:p-6 space-y-5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-slate-300 text-xs font-mono">
                  <span className="font-bold text-indigo-800">
                    [SAMPLE DATA] · หนังสือแจ้งชำระหนี้ (A4)
                  </span>
                  <span className="font-semibold text-amber-800">
                    NO_AUTO_PRINT · Paper=0
                  </span>
                </div>

                <div className="text-center space-y-1">
                  <div className="font-display text-base sm:text-lg font-bold text-slate-900">
                    สหกรณ์ออมทรัพย์ [ตัวอย่าง — ไม่ใช่เอกสารจริง]
                  </div>
                  <div className="text-xs text-slate-600">
                    ฝ่ายสมาชิกสัมพันธ์และติดตามหนี้ · WORK 9 Standalone PM-Only
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-y border-slate-200 py-3">
                  <div>
                    <span className="text-slate-500">เลขที่หนังสือ: </span>
                    <span className="font-mono font-bold">{activeContract.docRefNo}</span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-slate-500">วันที่: </span>
                    <span className="font-semibold">
                      [แปลงวันที่ไทยตอนพิมพ์จริงบน CMS-2]
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">เรื่อง: </span>
                    <span className="font-bold">{activeContract.letterReason}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">เรียน: </span>
                    <span className="font-bold">{activeMember.displayName}</span>{' '}
                    <span className="font-mono text-indigo-700">
                      (Mem_ID: {activeMember.memId})
                    </span>
                  </div>
                  <div className="sm:col-span-2 text-slate-700 break-words">
                    ที่อยู่: {activeMember.addressLine1} {activeMember.addressLine2}{' '}
                    {activeMember.postalCode}
                  </div>
                </div>

                {/* Single-Contract Financial Placeholder Box */}
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2 font-semibold">รายการ (เฉพาะสัญญาเดียว)</th>
                        <th className="px-3 py-2 font-semibold text-right">ค่าตัวอย่าง / สถานะ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="px-3 py-2 font-medium">เลขที่สัญญา (NewLoanID)</td>
                        <td className="px-3 py-2 font-mono font-bold text-right tabular-nums">
                          {activeContract.newLoanId}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium">รหัสย่อย (Loan_ID_Detial)</td>
                        <td className="px-3 py-2 font-mono text-right tabular-nums">
                          {activeContract.loanDetailId}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium">เงินต้นคงเหลือ</td>
                        <td className="px-3 py-2 text-right">{activeContract.principalDisplay}</td>
                      </tr>
                      <tr className="bg-amber-50/70">
                        <td className="px-3 py-2 font-semibold text-amber-900">
                          ดอกเบี้ยค้างรับ
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-right text-amber-900">
                          {activeContract.accruedInterestDisplay}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium">ค่าปรับ / ค่าใช้จ่าย</td>
                        <td className="px-3 py-2 text-right">{activeContract.penaltyDisplay}</td>
                      </tr>
                      <tr className="bg-slate-50">
                        <td className="px-3 py-2 font-bold">ยอดรวมหนี้สุทธิ</td>
                        <td className="px-3 py-2 font-bold text-right">
                          {activeContract.totalDebtDisplay}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Comment Template Slots */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700">
                    ตำแหน่ง Comment Mapping ในแม่แบบ Word (เติมเฉพาะจุด ไม่แก้ข้อความเดิม)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeContract.commentSlots.map((slot) => (
                      <div
                        key={slot.slotId}
                        className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs space-y-0.5 min-w-0"
                      >
                        <div className="font-mono font-semibold text-indigo-700 truncate">
                          {slot.commentTag}
                        </div>
                        <div className="text-slate-600 truncate">
                          {slot.label}: <span className="font-medium text-slate-900">{slot.sampleValue}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Signature & Integrity Footer */}
                <div className="pt-4 border-t border-dashed border-slate-300 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs">
                  <div className="space-y-1 text-slate-600">
                    <div className="font-mono font-semibold text-emerald-700">
                      ตารางท้ายเอกสาร = {activeContract.appendixTableCount} · ลายเซ็นต้นฉบับ = คงเดิม
                    </div>
                    <div>ตัวอักษร: {activeContract.thaiBahtTextDisplay}</div>
                  </div>
                  <div className="text-center sm:min-w-[180px] space-y-1 pt-2 sm:pt-0">
                    <div className="border-b border-slate-400 pb-1 font-mono text-slate-500">
                      [ลายเซ็นต้นฉบับ — PRESERVED]
                    </div>
                    <div className="font-semibold text-slate-700">
                      เจ้าหน้าที่ผู้มีอำนาจ [SAMPLE]
                    </div>
                  </div>
                </div>
              </article>
            ) : activeOutput === 'cover' ? (
              /* OUTPUT 2: ใบนำส่ง A4 (Dispatch Cover Sheet A4) */
              <article className="bg-white text-slate-900 border-2 border-dashed border-slate-300 rounded-2xl shadow-sm p-4 sm:p-6 space-y-5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-slate-300 text-xs font-mono">
                  <span className="font-bold text-indigo-800">
                    [SAMPLE DATA] · ใบนำส่ง A4 (Standalone WORK 9)
                  </span>
                  <span className="font-semibold text-amber-800">
                    NO_AUTO_PRINT · Paper=0
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-display text-lg font-bold text-slate-900">
                      ใบนำส่งเอกสารเฉพาะราย (A4)
                    </div>
                    <div className="text-xs text-slate-600">
                      โหมดอิสระ Standalone PM-Only ({WORK9_LOCK_RULE_DATE}) — ไม่ผูกคิว WORK 4
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-800 font-mono text-xs font-bold w-fit">
                    <Stamp className="h-3.5 w-3.5 shrink-0" />
                    <span>1 สัญญา / 1 ชุด</span>
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2 font-semibold">ลำดับ</th>
                        <th className="px-3 py-2 font-semibold">Mem_ID</th>
                        <th className="px-3 py-2 font-semibold">NewLoanID</th>
                        <th className="px-3 py-2 font-semibold">ประเภท</th>
                        <th className="px-3 py-2 font-semibold">เอกสารแนบ</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-100">
                        <td className="px-3 py-2.5 font-mono tabular-nums">1</td>
                        <td className="px-3 py-2.5 font-mono font-bold tabular-nums">
                          {activeMember.memId}
                        </td>
                        <td className="px-3 py-2.5 font-mono font-bold text-indigo-800 tabular-nums">
                          {activeContract.newLoanId}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">พม. เฉพาะราย</td>
                        <td className="px-3 py-2.5">จดหมายแจ้งฯ A4 + ใบฟ้า EMS A6</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
                  {[
                    'ผู้จัดทำเอกสาร (CMS-2)',
                    'ผู้ตรวจทาน (Owner Gate)',
                    'ลงรับไปรษณีย์ / เลข EMS',
                  ].map((roleLabel) => (
                    <div
                      key={roleLabel}
                      className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 space-y-5 text-center"
                    >
                      <div className="font-semibold text-slate-700">{roleLabel}</div>
                      <div className="border-b border-slate-400 pt-2 font-mono text-slate-500">
                        ลงชื่อ ................................
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600">
                  <span>ผู้รับ: {activeMember.displayName}</span>
                  <span>สถานะ: DRY-RUN PREVIEW ONLY (Paper=0)</span>
                </div>
              </article>
            ) : (
              /* OUTPUT 3: ใบฟ้า EMS A6 (148×105mm Landscape Slip, ResizeObserver Scaled) */
              <div className="space-y-4 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-full bg-white border border-sky-300 text-sky-900 font-bold tabular-nums">
                    {WORK9_A6_LOCKED_OFFSETS.widthMm}×{WORK9_A6_LOCKED_OFFSETS.heightMm}mm
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-sky-300 text-sky-900 font-bold tabular-nums">
                    X+{WORK9_A6_LOCKED_OFFSETS.offsetXmm.toFixed(1)}mm
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-sky-300 text-sky-900 font-bold tabular-nums">
                    Y+{WORK9_A6_LOCKED_OFFSETS.offsetYmm.toFixed(1)}mm
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-sky-300 text-sky-900 font-bold tabular-nums">
                    Zip Y+{WORK9_A6_LOCKED_OFFSETS.zipOffsetYmm.toFixed(1)}mm
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-indigo-900 font-bold">
                    Bold ({WORK9_A6_LOCKED_OFFSETS.primaryFont} / {WORK9_A6_LOCKED_OFFSETS.secondaryFont})
                  </span>
                </div>

                <div
                  ref={a6StageRef}
                  className="w-full max-w-[559px] mx-auto flex justify-center overflow-hidden min-w-0"
                >
                  <div
                    style={{
                      width: `${Math.round(A6_LANDSCAPE_BASE_WIDTH_PX * a6Scale)}px`,
                      height: `${Math.round(A6_LANDSCAPE_BASE_HEIGHT_PX * a6Scale)}px`,
                    }}
                    className="relative overflow-hidden shrink-0"
                  >
                    <div
                      data-work9-a6-sheet="148x105mm"
                      style={{
                        width: `${A6_LANDSCAPE_BASE_WIDTH_PX}px`,
                        height: `${A6_LANDSCAPE_BASE_HEIGHT_PX}px`,
                        transform: `scale(${a6Scale})`,
                        transformOrigin: 'top left',
                      }}
                      className="bg-sky-100 text-slate-950 border-2 border-sky-700 rounded-xl shadow-md p-5 flex flex-col justify-between relative overflow-hidden"
                    >
                      <div className="w-full h-full border border-dashed border-sky-800/50 rounded-lg p-4 flex flex-col justify-between">
                        {/* Top Slip Header */}
                        <div className="flex items-start justify-between gap-3 border-b border-sky-800/30 pb-2.5">
                          <div className="space-y-0.5">
                            <div className="text-xs font-mono font-bold text-sky-950">
                              EMS · ใบฟ้าเฉพาะราย (Standalone PM-Only)
                            </div>
                            <div className="text-xs font-bold text-slate-800">
                              ผู้ส่ง: ฝ่ายสมาชิกสัมพันธ์ สหกรณ์ฯ [SAMPLE DATA]
                            </div>
                          </div>
                          <div className="px-2.5 py-1 rounded-md border border-sky-800 bg-white/85 font-mono text-xs font-bold text-sky-950 tabular-nums shrink-0">
                            148×105mm
                          </div>
                        </div>

                        {/* Recipient Block (Bold) */}
                        <div className="my-auto py-3 px-4 rounded-lg bg-white/70 border border-sky-700/25 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-mono text-sky-900">
                            <span className="font-bold">ผู้รับ [SAMPLE DATA] · Bold</span>
                            <span className="tabular-nums">
                              Mem_ID: {activeMember.memId} · {activeContract.newLoanId}
                            </span>
                          </div>
                          <div className="text-lg font-bold text-slate-950 leading-snug">
                            {activeMember.displayName}
                          </div>
                          <div className="text-sm font-bold text-slate-900 leading-snug">
                            {activeMember.addressLine1}
                          </div>
                          <div className="text-sm font-bold text-slate-900 leading-snug">
                            {activeMember.addressLine2}
                          </div>
                        </div>

                        {/* Bottom Row: Offset Note + 5-Box Zip Code */}
                        <div className="flex items-end justify-between gap-3 pt-2 border-t border-sky-800/30">
                          <div className="space-y-1 text-xs font-mono text-sky-950 tabular-nums">
                            <div className="font-bold">
                              X+{WORK9_A6_LOCKED_OFFSETS.offsetXmm.toFixed(1)}mm · Y+
                              {WORK9_A6_LOCKED_OFFSETS.offsetYmm.toFixed(1)}mm · NO_AUTO_PRINT
                            </div>
                            <div
                              className={`font-semibold ${
                                addressCheck.valid ? 'text-emerald-800' : 'text-rose-800'
                              }`}
                            >
                              บรรทัดที่ 1: {addressCheck.length}/{addressCheck.maxChars} ตัวอักษร
                            </div>
                          </div>

                          <div className="text-right space-y-1 shrink-0">
                            <div className="text-xs font-mono font-bold text-sky-950 tabular-nums">
                              Zip Y+{WORK9_A6_LOCKED_OFFSETS.zipOffsetYmm.toFixed(1)}mm
                            </div>
                            <div className="inline-flex items-center gap-1">
                              {activeMember.postalCode.split('').map((digit, idx) => (
                                <span
                                  key={`${digit}-${idx}`}
                                  className="w-7 h-8 rounded border-2 border-sky-900 bg-white font-mono text-base font-bold text-slate-950 inline-flex items-center justify-center tabular-nums"
                                >
                                  {digit}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );

  if (embedded) {
    return (
      <section
        id="crd-work9-studio"
        data-work9-studio
        aria-label="WORK 9 Individual Letter Studio"
        className="space-y-5 min-w-0"
      >
        {studioBody}
      </section>
    );
  }

  return (
    <div
      data-work9-studio
      className="min-h-screen crd-canvas-frost pt-4 pb-16 min-w-0"
    >
      <div className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 space-y-5 min-w-0">
        {/* Canonical Route Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-2 font-semibold hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>กลับหน้าหลัก CRD</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
              /work/9
            </span>
          </div>
          <span className="font-mono text-slate-600 dark:text-slate-400">
            Canonical WORK 9 Portal · Zero-PII Cloud Preview
          </span>
        </div>

        {studioBody}
      </div>
    </div>
  );
}

export default Work9IndividualLetterStudio;
