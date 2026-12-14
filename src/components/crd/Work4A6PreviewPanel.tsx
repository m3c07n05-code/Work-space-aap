import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Info,
  Lock,
  Printer,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import {
  DEFAULT_OFFLINE_MOCK_DATA,
  generateUUID,
  work4Service,
} from '@/services/work4Service';
import type {
  Work4Category,
  Work4PreviewResponse,
  Work4StatusResponse,
} from '@/types';

const A6_BASE_WIDTH_PX = 397; // 105mm at 96 DPI
const A6_BASE_HEIGHT_PX = 559; // 148mm at 96 DPI

type FormGroupKey = 'CLT' | 'PRM';
type MobilePreviewTab = 'invoice' | 'a6';

function isPrmCategory(cat: Work4Category): boolean {
  return cat.form_type.includes('ใบฟ้า') || ['C07', 'C08', 'C09'].includes(cat.code);
}

export default function Work4A6PreviewPanel() {
  const [statusData, setStatusData] = useState<Work4StatusResponse>(DEFAULT_OFFLINE_MOCK_DATA);
  const [groupFilter, setGroupFilter] = useState<FormGroupKey>('CLT');
  const [selectedCode, setSelectedCode] = useState<string>('C01');
  const [recordIndex, setRecordIndex] = useState<number>(1);
  const [mobileTab, setMobileTab] = useState<MobilePreviewTab>('invoice');
  const [showMetaInfo, setShowMetaInfo] = useState(false);

  const [marginTopMm, setMarginTopMm] = useState<number>(6);
  const [marginLeftMm, setMarginLeftMm] = useState<number>(8);
  const [preview, setPreview] = useState<Work4PreviewResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [ownerConfirmedManual, setOwnerConfirmedManual] = useState(false);

  const a6StageRef = useRef<HTMLDivElement | null>(null);
  const [a6Scale, setA6Scale] = useState<number>(0.72);

  useEffect(() => {
    const el = a6StageRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth;
      if (availableWidth > 0) {
        const nextScale = Math.min(1, Math.max(0.45, availableWidth / A6_BASE_WIDTH_PX));
        setA6Scale(Number(nextScale.toFixed(4)));
      }
    };

    const rafId = requestAnimationFrame(updateScale);
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateScale);
      observer.observe(el);
      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
      };
    }
    window.addEventListener('resize', updateScale);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScale);
    };
  }, [mobileTab]);

  const [lastPrintResponse, setLastPrintResponse] = useState<{
    status: string;
    message: string;
    job_id: string;
  } | null>(null);

  const loadStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const res = await work4Service.getStatus();
      setStatusData(res);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const filteredCategories = useMemo(() => {
    return statusData.categories.filter((cat) =>
      groupFilter === 'PRM' ? isPrmCategory(cat) : !isPrmCategory(cat)
    );
  }, [statusData.categories, groupFilter]);

  const selectedCategory: Work4Category =
    filteredCategories.find((c) => c.code === selectedCode) ||
    filteredCategories[0] ||
    statusData.categories[0];

  const totalRecords = Math.max(1, selectedCategory.record_count || 0);
  const safeRecordIndex = Math.min(Math.max(1, recordIndex), totalRecords);

  const handleSelectGroup = (nextGroup: FormGroupKey) => {
    setGroupFilter(nextGroup);
    const groupItems = statusData.categories.filter((cat) =>
      nextGroup === 'PRM' ? isPrmCategory(cat) : !isPrmCategory(cat)
    );
    if (groupItems.length > 0) {
      setSelectedCode(groupItems[0].code);
    }
    setRecordIndex(1);
  };

  const handleSelectCategory = (code: string) => {
    setSelectedCode(code);
    setRecordIndex(1);
  };

  const handleGeneratePreview = async (
    targetCode = selectedCategory.code,
    top = marginTopMm,
    left = marginLeftMm
  ) => {
    setIsLoadingPreview(true);
    try {
      const res = await work4Service.getPreview({
        category_code: targetCode,
        year: statusData.selected_year,
        month: statusData.selected_month,
        margin_top_mm: top,
        margin_left_mm: left,
      });
      setPreview(res);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  useEffect(() => {
    void handleGeneratePreview(selectedCategory.code, marginTopMm, marginLeftMm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory.code, marginTopMm, marginLeftMm]);

  const handleManualQueuePrint = async () => {
    if (!ownerConfirmedManual) {
      toast.error('กรุณาติ๊ก "ตรวจแบบฟอร์มแล้ว" ก่อนส่งคิว');
      return;
    }

    const res = await work4Service.sendPrint({
      job_id: generateUUID(),
      idempotency_key: generateUUID(),
      category_code: selectedCategory.code,
      confirmed_by_owner: ownerConfirmedManual,
    });

    const msg = res.message || res.status;
    setLastPrintResponse({
      status: res.status,
      message: msg,
      job_id: res.job_id,
    });

    if (res.status === 'BLOCKED_CMS2_OFFLINE') {
      toast.info(`NO_AUTO_PRINT · BLOCKED_CMS2_OFFLINE`);
    } else if (res.status === 'QUEUED') {
      toast.success(`ส่งคิวพิมพ์ (${res.job_id.slice(0, 8)}) สำเร็จ`);
    } else {
      toast.info(msg);
    }
  };

  const sampleMemberCode = String(safeRecordIndex).padStart(5, '0');

  return (
    <section
      id="work4-a6-preview-panel"
      className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 pb-8 space-y-4"
    >
      <div className="bento-card rounded-2xl p-4 sm:p-6 space-y-5 min-w-0">
        {/* Compact Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/70">
          <div className="min-w-0 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
              <Printer className="h-3 w-3" />
              WORK 4 · 105×148mm
            </span>
            <h3 className="font-display text-base sm:text-lg font-bold text-foreground truncate">
              ตรวจแบบฟอร์ม &amp; ซอง A6
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              <Lock className="h-3 w-3" />
              NO_AUTO_PRINT · Paper=0
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowMetaInfo((v) => !v)}
              aria-expanded={showMetaInfo}
              className="bento-pill-btn h-8 px-2.5 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Info className="h-3.5 w-3.5 text-indigo-500" />
              <span>ข้อมูลระบบ</span>
            </button>
            <button
              type="button"
              onClick={loadStatus}
              disabled={isLoadingStatus}
              className="bento-pill-btn h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingStatus ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>
          </div>
        </div>

        {showMetaInfo && (
          <div className="px-3.5 py-2 rounded-xl border border-indigo-200/70 dark:border-indigo-800/50 bg-indigo-50/60 dark:bg-indigo-950/30 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
            <span>
              work4Service.ts · {statusData.mode} · {statusData.month_label}
            </span>
            <span>NO_AUTO_PRINT · Gmail Draft-Only</span>
          </div>
        )}

        {/* Group Filter Pills (CLT / PRM) + < 1 / N > Stepper */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-border/70">
            <button
              type="button"
              data-work4-group="CLT"
              onClick={() => handleSelectGroup('CLT')}
              className={`h-8 px-3.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                groupFilter === 'CLT'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              CLT (ก.2)
            </button>
            <button
              type="button"
              data-work4-group="PRM"
              onClick={() => handleSelectGroup('PRM')}
              className={`h-8 px-3.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                groupFilter === 'PRM'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              PRM (ใบฟ้า)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-1.5 py-1">
              <button
                type="button"
                data-work4-step-prev
                aria-label="รายการก่อนหน้า"
                onClick={() => setRecordIndex((i) => Math.max(1, i - 1))}
                disabled={safeRecordIndex <= 1}
                className="w-6 h-6 rounded-full flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span
                data-work4-record-counter
                className="px-2 text-xs font-mono font-bold text-foreground tabular-nums"
              >
                {safeRecordIndex} / {totalRecords}
              </span>
              <button
                type="button"
                data-work4-step-next
                aria-label="รายการถัดไป"
                onClick={() => setRecordIndex((i) => Math.min(totalRecords, i + 1))}
                disabled={safeRecordIndex >= totalRecords}
                className="w-6 h-6 rounded-full flex items-center justify-center text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              <ShieldCheck className="h-3 w-3" />
              SAMPLE DATA
            </span>
          </div>
        </div>

        {/* Mobile View Switcher: [ใบแจ้งหนี้] | [ซอง A6] */}
        <div className="md:hidden grid grid-cols-2 gap-1.5 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-border/70">
          <button
            type="button"
            data-work4-mobile-tab="invoice"
            onClick={() => setMobileTab('invoice')}
            className={`h-8 rounded-full text-xs font-bold transition-all cursor-pointer ${
              mobileTab === 'invoice'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-xs'
                : 'text-muted-foreground'
            }`}
          >
            ใบแจ้งหนี้
          </button>
          <button
            type="button"
            data-work4-mobile-tab="a6"
            onClick={() => setMobileTab('a6')}
            className={`h-8 rounded-full text-xs font-bold transition-all cursor-pointer ${
              mobileTab === 'a6'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-xs'
                : 'text-muted-foreground'
            }`}
          >
            ซอง A6
          </button>
        </div>

        {/* Desktop Side-by-Side / Mobile Single Active Tab */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 xl:gap-6 items-start">
          {/* Left 7/8 cols: ใบแจ้งหนี้ (Categories + Margins + Confirm Gate) */}
          <div
            className={`md:col-span-7 xl:col-span-8 space-y-4 min-w-0 ${
              mobileTab === 'invoice' ? 'block' : 'hidden md:block'
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 xl:gap-3">
              {filteredCategories.map((cat) => {
                const active = cat.code === selectedCategory.code;
                const statusColor =
                  cat.status === 'FOUND'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : cat.status === 'ERROR'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400';
                return (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => handleSelectCategory(cat.code)}
                    className={`text-left p-3 rounded-2xl border transition-all cursor-pointer min-w-0 ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-card/85 text-foreground border-border hover:border-indigo-400/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold">
                      <span>{cat.code}</span>
                      <span className={active ? 'text-white/90' : statusColor}>
                        {cat.status === 'FOUND' ? 'พร้อมใช้' : cat.status === 'ERROR' ? 'ล็อกอยู่' : 'ว่าง'}
                      </span>
                    </div>
                    <div className="font-semibold text-xs sm:text-sm truncate mt-1">
                      {cat.name}
                    </div>
                    <div
                      className={`text-[10px] font-mono mt-1 truncate tabular-nums ${
                        active ? 'text-white/80' : 'text-muted-foreground'
                      }`}
                    >
                      {cat.rpt_prefix} · {cat.record_count}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Millimeter Margin Sliders + Single Check & Print Trigger (Side-by-side on xl/2xl) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
              <div className="xl:col-span-7 p-3.5 rounded-2xl border border-border bg-muted/30 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-500" />
                  <span>ระยะขอบเอกสาร (mm)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1 text-xs">
                    <div className="flex justify-between font-mono tabular-nums">
                      <span>Top</span>
                      <span className="font-bold">{marginTopMm} mm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={25}
                      value={marginTopMm}
                      onChange={(e) => setMarginTopMm(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <div className="flex justify-between font-mono tabular-nums">
                      <span>Left</span>
                      <span className="font-bold">{marginLeftMm} mm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={25}
                      value={marginLeftMm}
                      onChange={(e) => setMarginLeftMm(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                </div>
              </div>

              <div className="xl:col-span-5 p-3.5 rounded-2xl border border-border bg-card/80 flex flex-col sm:flex-row xl:flex-col 2xl:flex-row sm:items-center xl:items-stretch 2xl:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={ownerConfirmedManual}
                    onChange={(e) => setOwnerConfirmedManual(e.target.checked)}
                    className="rounded border-border accent-indigo-600"
                  />
                  <span>ตรวจแบบฟอร์มแล้ว</span>
                </label>

                <button
                  type="button"
                  onClick={handleManualQueuePrint}
                  className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                    statusData.mode === 'OFFLINE_MOCK'
                      ? 'bg-muted text-muted-foreground border border-border'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>
                    {statusData.mode === 'OFFLINE_MOCK' ? 'CMS-2 ออฟไลน์' : 'ส่งคิวพิมพ์'}
                  </span>
                </button>
              </div>
            </div>

            {lastPrintResponse && (
              <div className="text-[11px] font-mono p-2.5 rounded-xl bg-muted/40 border border-border tabular-nums">
                JOB {lastPrintResponse.job_id.slice(0, 8)} · [{lastPrintResponse.status}]
              </div>
            )}
          </div>

          {/* Right 5/4 cols: ซอง A6 Preview (Scale-to-Fit 105×148mm) */}
          <div
            className={`md:col-span-5 xl:col-span-4 flex-col items-center space-y-3 min-w-0 w-full ${
              mobileTab === 'a6' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div
              ref={a6StageRef}
              className="w-full max-w-[397px] mx-auto flex justify-center overflow-hidden min-w-0"
            >
              <div
                style={{
                  width: `${Math.round(A6_BASE_WIDTH_PX * a6Scale)}px`,
                  height: `${Math.round(A6_BASE_HEIGHT_PX * a6Scale)}px`,
                }}
                className="relative overflow-hidden shrink-0"
              >
                <div
                  data-a6-sheet="105x148mm"
                  style={{
                    width: `${A6_BASE_WIDTH_PX}px`,
                    height: `${A6_BASE_HEIGHT_PX}px`,
                    transform: `scale(${a6Scale})`,
                    transformOrigin: 'top left',
                  }}
                  className="bg-[#f8fafc] text-slate-900 border-2 border-slate-800 shadow-[0_12px_32px_rgba(15,23,42,0.10)] relative overflow-hidden p-5 flex flex-col justify-between"
                >
                  <div
                    className="w-full h-full border border-dashed border-slate-700/45 flex flex-col justify-between transition-all"
                    style={{
                      paddingTop: `${Math.max(4, marginTopMm)}px`,
                      paddingLeft: `${Math.max(4, marginLeftMm)}px`,
                      paddingRight: '10px',
                      paddingBottom: '10px',
                    }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono border-b border-slate-700/25 pb-1 tabular-nums">
                        <span className="font-bold">A6 · NO_AUTO_PRINT · Paper=0</span>
                        <span>{selectedCategory.code}</span>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-mono uppercase opacity-70">
                          {selectedCategory.form_type}
                        </div>
                        <div className="text-sm font-bold leading-tight">{selectedCategory.name}</div>
                        <div className="text-[11px] font-mono">RPT: {selectedCategory.rpt_prefix}</div>
                      </div>
                    </div>

                    <div className="space-y-1.5 border border-slate-700/25 p-2.5 bg-slate-900/5 text-[11px] font-mono tabular-nums">
                      <div className="font-bold">[SAMPLE DATA]</div>
                      <div>MEM_ID: {sampleMemberCode}</div>
                      <div>ITEM: {safeRecordIndex} / {totalRecords}</div>
                      <div>SHEETS: {preview?.total_pages ?? selectedCategory.pdf_pages}</div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono opacity-80 border-t border-slate-700/25 pt-1.5 tabular-nums">
                      <span>{preview?.page_size || '105x148mm'}</span>
                      <span>
                        {isLoadingPreview ? 'SYNC...' : `T:${marginTopMm}mm L:${marginLeftMm}mm`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {preview && (
              <div className="w-full max-w-[397px] text-[10px] font-mono text-muted-foreground break-all bg-muted/40 border border-border rounded-xl p-2 flex items-center gap-1.5">
                <FileText className="h-3 w-3 shrink-0" />
                <span className="truncate">{preview.pdf_blob_url}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
