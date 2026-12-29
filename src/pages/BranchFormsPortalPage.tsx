import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileCheck2,
  Minus,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import { useLiff } from '@/context/LiffContext';
import defaultCatalogSnapshot from '@/data/onedriveCatalogSnapshot.json';
import {
  BRANCH_INTAKE_CATEGORIES,
  FTC_10_BRANCH_CENTERS,
  buildBranchIntakeReceipt,
  createEmptyBranchCounts,
  detectPiiInBranchNote,
  evaluateCycleTiming,
  formatReportMonthThai,
  formatZeroPiiLineSummary,
  getDefaultReportMonth,
  type BranchCategoryCounts,
  type BranchIntakeSubmissionReceipt,
} from '@/lib/branch-forms-portal';

const LOCAL_RECEIPTS_KEY = 'crd_branch_forms_zeropii_receipts_v1';

interface SnapshotBranchEntry {
  branchId: string;
  branchName: string;
  status: string;
  received: boolean;
  totalFiles: number;
  formResponseCount: number;
}

function loadSavedReceipts(): BranchIntakeSubmissionReceipt[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BranchIntakeSubmissionReceipt =>
        Boolean(item && item.zeroPiiVerified === true && typeof item.branchCode === 'string')
    );
  } catch {
    return [];
  }
}

function saveReceiptToLocal(receipt: BranchIntakeSubmissionReceipt): BranchIntakeSubmissionReceipt[] {
  const prev = loadSavedReceipts().filter(
    (r) => !(r.branchCode === receipt.branchCode && r.reportMonth === receipt.reportMonth)
  );
  const next = [receipt, ...prev].slice(0, 20);
  try {
    window.localStorage.setItem(LOCAL_RECEIPTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export default function BranchFormsPortalPage(): React.ReactElement {
  const liff = useLiff();
  const [activeTab, setActiveTab] = useState<'intake' | 'status'>('intake');
  const [branchCode, setBranchCode] = useState<string>('');
  const [reportMonth, setReportMonth] = useState<string>(() => getDefaultReportMonth());
  const [counts, setCounts] = useState<BranchCategoryCounts>(() => createEmptyBranchCounts());
  const [attachmentSentViaEmail, setAttachmentSentViaEmail] = useState<boolean>(true);
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [latestReceipt, setLatestReceipt] = useState<BranchIntakeSubmissionReceipt | null>(null);
  const [savedReceipts, setSavedReceipts] = useState<BranchIntakeSubmissionReceipt[]>(() =>
    loadSavedReceipts()
  );
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const cycleTiming = useMemo(() => evaluateCycleTiming(), []);
  const notePiiCheck = useMemo(() => detectPiiInBranchNote(note), [note]);

  const totalItems = useMemo(
    () =>
      BRANCH_INTAKE_CATEGORIES.reduce((sum, cat) => sum + Math.max(0, Number(counts[cat.id] ?? 0)), 0),
    [counts]
  );

  const snapshotBranches = useMemo<SnapshotBranchEntry[]>(() => {
    const raw = (
      defaultCatalogSnapshot as {
        coordinationCenter202611?: {
          receiptSummary?: { branches?: SnapshotBranchEntry[] };
        };
      }
    ).coordinationCenter202611?.receiptSummary?.branches;
    return Array.isArray(raw) ? raw : [];
  }, []);

  const updateCategoryCount = (catId: string, nextValue: number) => {
    const clean = Number.isFinite(nextValue) ? Math.max(0, Math.min(9999, Math.trunc(nextValue))) : 0;
    setCounts((prev) => ({ ...prev, [catId]: clean }));
    setFormError('');
  };

  const handleResetAllZero = () => {
    setCounts(createEmptyBranchCounts());
    setFormError('');
    toast.info('ตั้งค่าเป็น "ไม่มีรายการ (0)" ทุกหมวดแล้ว (ZERO_CONFIRMED)', {});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      const receipt = buildBranchIntakeReceipt({
        branchCode,
        reportMonth,
        counts,
        attachmentSentViaEmail,
        note,
      });
      const updated = saveReceiptToLocal(receipt);
      setSavedReceipts(updated);
      setLatestReceipt(receipt);
      setCopiedSummary(false);
      toast.success(
        `บันทึกรายงานสรุป ศปง. สำเร็จ (${receipt.branchName} · งวด ${receipt.reportMonthThaiLabel})`,
        {}
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้';
      setFormError(msg);
    }
  };

  const handleCopyLineSummary = async () => {
    if (!latestReceipt) return;
    const text = formatZeroPiiLineSummary(latestReceipt);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      toast.success('คัดลอกข้อความสรุปส่ง LINE แล้ว (Zero-PII 100%)', {});
    } catch {
      setFormError('เบราว์เซอร์ไม่อนุญาตให้คัดลอกอัตโนมัติ กรุณาคัดลอกจากกล่องข้อความด้านล่าง');
    }
  };

  const handleDownloadReceiptJson = () => {
    if (!latestReceipt) return;
    const blob = new Blob([JSON.stringify(latestReceipt, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${latestReceipt.receiptId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      id="crd-branch-forms-portal"
      data-route="/forms"
      data-liff-active={liff.isLiffMode ? 'true' : 'false'}
      className="min-h-[100dvh] w-full overflow-x-hidden crd-canvas-frost text-slate-900 dark:text-slate-100 flex flex-col"
    >
      {/* Top Compact Mobile-First Header (LIFF Safe-Area Aware, No Overlapping Controls) */}
      <header className="sticky top-0 z-30 w-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-600 text-white font-bold text-xs shrink-0 shadow-xs">
              FTC
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                  ส่งรายงาน 10 ศปง.
                </span>
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold crd-badge-verified">
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  Zero-PII
                </span>
                {liff.isLiffMode && (
                  <span
                    data-testid="liff-fullscreen-badge"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold bg-emerald-600/12 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30"
                  >
                    <Smartphone className="h-3 w-3 shrink-0" />
                    LINE LIFF
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                สหกรณ์เครดิตยูเนี่ยนฟรีเทรด จำกัด · ตัดรอบวันที่ 20
              </p>
            </div>
          </div>

          {liff.isInLineClient ? (
            <button
              type="button"
              onClick={liff.closeAppOrGoHome}
              className="crd-btn-secondary !min-h-[44px] !px-3.5 text-xs font-semibold shrink-0"
              aria-label="ปิดหน้าต่าง LINE LIFF"
            >
              <X className="h-4 w-4 shrink-0" />
              <span>ปิด</span>
            </button>
          ) : (
            <Link
              to="/"
              className="crd-btn-secondary !min-h-[44px] !px-3.5 text-xs font-semibold shrink-0"
              aria-label="กลับหน้าหลัก CRD WEB"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>หน้าหลัก</span>
            </Link>
          )}
        </div>
      </header>

      {/* Main Content — Pure Document Flow (No Overlapping Floating Payload / Bottom Dock) */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] space-y-4">
        {/* Hero Banner Card */}
        <section className="bento-card p-4 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 px-3 py-1 text-xs font-semibold text-indigo-800 dark:text-indigo-200">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              CRD Branch Intake Portal (/forms)
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                cycleTiming.isOnTimeWindow ? 'crd-badge-verified' : 'crd-badge-pending'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5 shrink-0" />
              {cycleTiming.badgeLabel}
            </span>
          </div>

          <div>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              ระบบแจ้งยอดส่งรายงานประจำเดือน ศูนย์ประสานงาน 10 แห่ง
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {cycleTiming.cutoffHint} · หน้านี้รับเฉพาะ <strong>จำนวนรายการสรุปรายหมวด (Zero-PII)</strong>{' '}
              โดยไฟล์แนบรายชื่อส่งผ่านอีเมลศูนย์ประสานงานตามปกติ
            </p>
          </div>

          {/* 2-Tab Water-Drop Switcher */}
          <div className="pt-1">
            <div className="crd-waterdrop-track w-full grid grid-cols-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'intake'}
                data-active={activeTab === 'intake'}
                onClick={() => setActiveTab('intake')}
                className="crd-waterdrop-pill !min-h-[44px] justify-center text-xs sm:text-sm font-semibold"
              >
                <FileCheck2 className="h-4 w-4 shrink-0" />
                <span>1. แจ้งยอดส่งรายงาน</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'status'}
                data-active={activeTab === 'status'}
                onClick={() => setActiveTab('status')}
                className="crd-waterdrop-pill !min-h-[44px] justify-center text-xs sm:text-sm font-semibold"
              >
                <Building2 className="h-4 w-4 shrink-0" />
                <span>2. สถานะ 10 ศปง.</span>
              </button>
            </div>
          </div>
        </section>

        {activeTab === 'intake' ? (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Step 1: Select Branch & Report Cycle */}
            <section className="bento-card p-4 sm:p-6 space-y-4">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                ส่วนที่ 1 · เลือกศูนย์ประสานงานและงวดรายงาน
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="branch-center-select"
                    className="block text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    ศูนย์ประสานงาน (10 แห่ง) <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="branch-center-select"
                    value={branchCode}
                    onChange={(e) => {
                      setBranchCode(e.target.value);
                      setFormError('');
                    }}
                    required
                    className="w-full min-h-[46px] rounded-2xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    <option value="">-- เลือกศูนย์ประสานงาน --</option>
                    {FTC_10_BRANCH_CENTERS.map((b) => (
                      <option key={b.code} value={b.code}>
                        [{b.code}] {b.name} ({b.region})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="branch-report-month"
                    className="block text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    งวดเดือนรายงาน <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="branch-report-month"
                    type="month"
                    value={reportMonth}
                    onChange={(e) => {
                      setReportMonth(e.target.value);
                      setFormError('');
                    }}
                    required
                    className="w-full min-h-[46px] rounded-2xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    งวด พ.ศ.: <strong>{formatReportMonthThai(reportMonth)}</strong>
                  </p>
                </div>
              </div>
            </section>

            {/* Step 2: 7 Standard Categories (8 Count Rows) */}
            <section className="bento-card p-4 sm:p-6 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    ส่วนที่ 2 · จำนวนรายการรายหมวด (7 หมวดมาตรฐาน)
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    หากเดือนนี้ไม่มีรายการในหมวดใด ให้คงค่าเป็น <span className="font-mono font-semibold">0</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetAllZero}
                  className="crd-btn-secondary !min-h-[44px] !px-3.5 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>ตั้งเป็น 0 ทุกหมวด</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {BRANCH_INTAKE_CATEGORIES.map((cat) => {
                  const val = counts[cat.id] ?? 0;
                  const isNonZero = val > 0;
                  return (
                    <div
                      key={cat.id}
                      className={`rounded-2xl border p-3.5 transition-colors ${
                        isNonZero
                          ? 'border-indigo-400/70 bg-indigo-50/55 dark:bg-indigo-950/30 dark:border-indigo-700/70'
                          : 'border-slate-200/90 bg-white/80 dark:bg-slate-900/60 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                              {cat.numberLabel}
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {cat.title}
                            </span>
                            {cat.ruleBadge && (
                              <span className="rounded-full bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                                {cat.ruleBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {cat.subtitle}
                          </p>
                        </div>

                        {/* Mobile-Friendly 44px+ Stepper Controls */}
                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCategoryCount(cat.id, val - 1)}
                            disabled={val <= 0}
                            aria-label={`ลดจำนวน ${cat.title}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 active:scale-95"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={9999}
                            value={val}
                            onChange={(e) => updateCategoryCount(cat.id, Number(e.target.value))}
                            aria-label={`จำนวนรายการ ${cat.title}`}
                            className="h-11 w-20 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                          />
                          <button
                            type="button"
                            onClick={() => updateCategoryCount(cat.id, val + 1)}
                            aria-label={`เพิ่มจำนวน ${cat.title}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 active:scale-95"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Step 3: Email Attachment Check, Zero-PII Note & Inline Submit Button */}
            <section className="bento-card p-4 sm:p-6 space-y-4">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                ส่วนที่ 3 · ยืนยันการส่งไฟล์ทางอีเมลและบันทึกสรุป
              </h2>

              <label className="flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 p-3.5 cursor-pointer min-h-[48px]">
                <input
                  type="checkbox"
                  checked={attachmentSentViaEmail}
                  onChange={(e) => setAttachmentSentViaEmail(e.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                />
                <span className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  ส่งไฟล์แนบรายละเอียด (.xlsx / .pdf) จากอีเมลประจำศูนย์ประสานงานเข้าเมลกลางเรียบร้อยแล้ว
                  (หรือไม่มีไฟล์แนบเนื่องจากเป็นงวด <span className="font-mono">ZERO_CONFIRMED</span>)
                </span>
              </label>

              <div>
                <label
                  htmlFor="branch-zeropii-note"
                  className="block text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  หมายเหตุการส่งงาน (ไม่บังคับ · ห้ามใส่ชื่อ/เลขสมาชิก/บัตรประชาชน/เบอร์โทร)
                </label>
                <input
                  id="branch-zeropii-note"
                  type="text"
                  maxLength={240}
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setFormError('');
                  }}
                  placeholder="เช่น ส่งเมลแล้ว 2 ไฟล์ เมื่อ 10:30 น."
                  className="w-full min-h-[46px] rounded-2xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                {notePiiCheck.hasPii && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{notePiiCheck.reason}</span>
                  </p>
                )}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 p-3.5 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  ยอดรวมทั้งสิ้น:{' '}
                  <strong className="font-mono text-sm text-slate-900 dark:text-white tabular-nums">
                    {totalItems}
                  </strong>{' '}
                  รายการ{' '}
                  {totalItems === 0 && (
                    <span className="font-mono text-emerald-700 dark:text-emerald-400">
                      (ZERO_CONFIRMED)
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={notePiiCheck.hasPii}
                  className="crd-btn-primary !min-h-[48px] !px-6 text-sm font-bold w-full sm:w-auto justify-center disabled:opacity-50"
                >
                  <Send className="h-4 w-4 shrink-0" />
                  <span>ยืนยันแจ้งยอดรายงาน ศปง.</span>
                </button>
              </div>
            </section>

            {/* Receipt & 1-Tap LINE Summary Copy Card */}
            {latestReceipt && (
              <section
                aria-live="polite"
                className="bento-card p-4 sm:p-6 border-emerald-400/70 dark:border-emerald-700/70 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-emerald-800 dark:text-emerald-300">
                        บันทึกสรุปรายงานสำเร็จ (Zero-PII Verified)
                      </h3>
                      <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {latestReceipt.receiptId}
                      </p>
                    </div>
                  </div>
                </div>

                <pre className="rounded-2xl bg-slate-900 text-slate-100 p-3.5 text-xs font-mono whitespace-pre-wrap break-words overflow-x-auto">
                  {formatZeroPiiLineSummary(latestReceipt)}
                </pre>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyLineSummary}
                    className="crd-btn-primary !min-h-[46px] justify-center text-xs sm:text-sm font-semibold"
                  >
                    {copiedSummary ? (
                      <Check className="h-4 w-4 shrink-0" />
                    ) : (
                      <ClipboardCopy className="h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {copiedSummary ? 'คัดลอกสรุปส่ง LINE แล้ว' : 'คัดลอกสรุปส่งกลุ่ม LINE ศปง.'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadReceiptJson}
                    className="crd-btn-secondary !min-h-[46px] justify-center text-xs sm:text-sm font-semibold"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>ดาวน์โหลดใบรับ (JSON Zero-PII)</span>
                  </button>
                </div>
              </section>
            )}
          </form>
        ) : (
          /* Tab 2: 10-Branch Status Overview */
          <section className="bento-card p-4 sm:p-6 space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  สถานะศูนย์ประสานงานทั้ง 10 แห่ง (Zero-PII Overview)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  แสดงเฉพาะสถานะการส่งรายงานและจำนวนไฟล์รวมรายศูนย์
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FTC_10_BRANCH_CENTERS.map((center) => {
                const localHit = savedReceipts.find(
                  (r) => r.branchCode === center.code && r.reportMonth === reportMonth
                );
                const snapHit = snapshotBranches.find(
                  (s) =>
                    s.branchId.toUpperCase() === center.code ||
                    s.branchName.includes(center.shortName)
                );
                const isSubmitted = Boolean(localHit || snapHit?.received);
                return (
                  <div
                    key={center.code}
                    className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/65 p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          {center.code}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {center.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {localHit
                          ? `แจ้งยอดในเครื่องแล้ว (${localHit.totalItems} รายการ · ${localHit.reportMonth})`
                          : snapHit
                          ? `ซิงก์ล่าสุด: ${snapHit.totalFiles} ไฟล์`
                          : center.region}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isSubmitted ? 'crd-badge-verified' : 'crd-badge-pending'
                      }`}
                    >
                      {isSubmitted ? 'รับแล้ว' : 'รอส่ง'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
