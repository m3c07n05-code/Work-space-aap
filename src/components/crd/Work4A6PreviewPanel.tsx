import React, { useEffect, useState } from 'react';
import {
  FileText,
  Lock,
  MailWarning,
  Printer,
  RefreshCw,
  ShieldAlert,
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

export default function Work4A6PreviewPanel() {
  const [statusData, setStatusData] = useState<Work4StatusResponse>(DEFAULT_OFFLINE_MOCK_DATA);
  const [selectedCode, setSelectedCode] = useState<string>('C01');
  const [marginTopMm, setMarginTopMm] = useState<number>(6);
  const [marginLeftMm, setMarginLeftMm] = useState<number>(8);
  const [preview, setPreview] = useState<Work4PreviewResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [ownerConfirmedManual, setOwnerConfirmedManual] = useState(false);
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

  const selectedCategory: Work4Category =
    statusData.categories.find((c) => c.code === selectedCode) || statusData.categories[0];

  const handleGeneratePreview = async (targetCode = selectedCode, top = marginTopMm, left = marginLeftMm) => {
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
    void handleGeneratePreview(selectedCode, marginTopMm, marginLeftMm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCode, marginTopMm, marginLeftMm]);

  const handleManualQueuePrint = async () => {
    if (!ownerConfirmedManual) {
      toast.error('NO_AUTO_PRINT Locked: กรุณาติ๊กยืนยันด้วยตนเองก่อนทดสอบส่งคิวพิมพ์');
      return;
    }

    const res = await work4Service.sendPrint({
      job_id: generateUUID(),
      idempotency_key: generateUUID(),
      category_code: selectedCategory.code,
      confirmed_by_owner: ownerConfirmedManual,
    });

    const msg = res.message || `สถานะตอบกลับ: ${res.status}`;
    setLastPrintResponse({
      status: res.status,
      message: msg,
      job_id: res.job_id,
    });

    if (res.status === 'BLOCKED_CMS2_OFFLINE') {
      toast.info(`NO_AUTO_PRINT / BLOCKED_CMS2_OFFLINE: ${msg}`);
    } else if (res.status === 'QUEUED') {
      toast.success(`ส่งคิว Spooler CMS-2 (${res.job_id}) สำเร็จ`);
    } else {
      toast.info(msg);
    }
  };

  return (
    <section
      id="work4-a6-preview-panel"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-6"
    >
      <div className="bento-card p-5 sm:p-7 space-y-6 min-w-0">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-border/70">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#141414] text-[#ece7dd]">
                <Printer className="h-3 w-3" />
                WORK 4 · A6 (105x148mm) PREVIEW STUDIO
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <Lock className="h-3 w-3" />
                NO_AUTO_PRINT · PAPER = 0
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
              พรีวิวจดหมายแจ้งหนี้ &amp; ใบฟ้า EMS ขนาด A6 (work4Service)
            </h3>
            <p className="text-xs text-muted-foreground">
              เชื่อมตรงกับ{' '}
              <code className="font-mono text-[11px]">src/services/work4Service.ts</code> · สถานะ:{' '}
              <span className="font-semibold text-foreground">{statusData.mode}</span> ({statusData.printer_status.message})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadStatus}
              disabled={isLoadingStatus}
              className="bento-pill-btn h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingStatus ? 'animate-spin' : ''}`} />
              <span>รีเฟรชสถานะ CMS-2</span>
            </button>
          </div>
        </div>

        {/* Main 2-column A6 layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: 9-category picker (C01 - C09) & Margins */}
          <div className="lg:col-span-7 space-y-5 min-w-0">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
                <span>เลือกหมวดหมู่จดหมาย 9 ชุด (C01 – C09)</span>
                <span className="font-mono">{statusData.month_label}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {statusData.categories.map((cat) => {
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
                      onClick={() => setSelectedCode(cat.code)}
                      className={`text-left p-3 rounded-2xl border transition-all cursor-pointer min-w-0 ${
                        active
                          ? 'bg-[#141414] text-[#ece7dd] border-[#141414] shadow-sm'
                          : 'bg-card/80 text-foreground border-border hover:border-foreground/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold">
                        <span>{cat.code}</span>
                        <span className={active ? 'text-[#ece7dd]/80' : statusColor}>
                          {cat.status}
                        </span>
                      </div>
                      <div className="font-semibold text-xs sm:text-sm truncate mt-1">
                        {cat.name}
                      </div>
                      <div
                        className={`text-[10px] font-mono mt-1 truncate ${
                          active ? 'text-[#ece7dd]/75' : 'text-muted-foreground'
                        }`}
                      >
                        {cat.rpt_prefix} · {cat.record_count} รายการ
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Millimeter Margin Sliders */}
            <div className="p-4 rounded-2xl border border-border bg-muted/35 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-500" />
                <span>ปรับระยะขอบเอกสาร A6 (มิลลิเมตร)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono">
                    <span>Margin Top</span>
                    <span className="font-bold">{marginTopMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    value={marginTopMm}
                    onChange={(e) => setMarginTopMm(Number(e.target.value))}
                    className="w-full accent-[#141414]"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono">
                    <span>Margin Left</span>
                    <span className="font-bold">{marginLeftMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    value={marginLeftMm}
                    onChange={(e) => setMarginLeftMm(Number(e.target.value))}
                    className="w-full accent-[#141414]"
                  />
                </label>
              </div>
            </div>

            {/* Safety Print Lock & Manual Trigger */}
            <div className="p-4 rounded-2xl border border-amber-500/35 bg-amber-500/8 space-y-3">
              <div className="flex items-start gap-2.5 text-xs">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-foreground">
                    คำสั่งล็อกปลอดภัย NO_AUTO_PRINT (Zero Auto Print)
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    ระบบไม่อนุญาตให้สั่งพิมพ์จริงอัตโนมัติ (ไม่เรียก <code className="font-mono">window.print()</code>)
                    หากต้องการทดสอบส่งคิว Spooler ต้องยืนยันด้วยตนเองและ CMS-2 ต้องออนไลน์จริงเท่านั้น
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={ownerConfirmedManual}
                    onChange={(e) => setOwnerConfirmedManual(e.target.checked)}
                    className="rounded border-border"
                  />
                  <span>ยืนยันการทดสอบคิวพิมพ์ด้วยตนเอง (Manual Confirm Gate)</span>
                </label>

                <button
                  type="button"
                  onClick={handleManualQueuePrint}
                  className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                    statusData.mode === 'OFFLINE_MOCK'
                      ? 'bg-muted text-muted-foreground border border-border'
                      : 'bg-[#141414] text-[#ece7dd] hover:opacity-90'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>
                    {statusData.mode === 'OFFLINE_MOCK'
                      ? 'CMS-2 ออฟไลน์ (ล็อกพิมพ์จริง)'
                      : 'ทดสอบส่งคิว Spooler'}
                  </span>
                </button>
              </div>

              {lastPrintResponse && (
                <div className="text-[11px] font-mono p-2.5 rounded-xl bg-background/80 border border-border">
                  JOB {lastPrintResponse.job_id.slice(0, 8)} · [{lastPrintResponse.status}]{' '}
                  {lastPrintResponse.message}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 cols: Simulated A6 Envelope / Sheet Card (Zero PII) */}
          <div className="lg:col-span-5 flex flex-col items-center space-y-4 min-w-0">
            <div className="w-full max-w-[315px] aspect-[105/148] bg-[#ece7dd] text-[#141414] border-2 border-[#141414] shadow-md relative overflow-hidden p-4 flex flex-col justify-between">
              <div
                className="w-full h-full border border-dashed border-[#141414]/45 flex flex-col justify-between transition-all"
                style={{
                  paddingTop: `${Math.max(4, marginTopMm)}px`,
                  paddingLeft: `${Math.max(4, marginLeftMm)}px`,
                  paddingRight: '10px',
                  paddingBottom: '10px',
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono border-b border-[#141414]/25 pb-1">
                    <span className="font-bold">A6 PREVIEW · NO_AUTO_PRINT</span>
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

                <div className="space-y-1.5 border border-[#141414]/25 p-2.5 bg-[#141414]/5 text-[11px] font-mono">
                  <div className="font-bold">SYNTHETIC ZERO-PII SAMPLE</div>
                  <div>MEMBER_ID: 00001 (5-DIGIT GUARD)</div>
                  <div>COUNT: {selectedCategory.record_count} RECORDS</div>
                  <div>PAGES: {preview?.total_pages ?? selectedCategory.pdf_pages} A6 SHEETS</div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono opacity-80 border-t border-[#141414]/25 pt-1.5">
                  <span>{preview?.page_size || 'A6 (105x148mm)'}</span>
                  <span>
                    {isLoadingPreview ? 'UPDATING...' : `T:${marginTopMm}mm L:${marginLeftMm}mm`}
                  </span>
                </div>
              </div>
            </div>

            {preview && (
              <div className="w-full max-w-[315px] text-[10px] font-mono text-muted-foreground break-all bg-muted/40 border border-border rounded-xl p-2.5">
                <FileText className="h-3 w-3 inline mr-1" />
                {preview.pdf_blob_url}
              </div>
            )}
          </div>
        </div>

        {/* Real Messaging & Dispatch Safeguard Clarification (No SC4MSG Invention) */}
        <div className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <MailWarning className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="min-w-0 text-xs space-y-0.5">
              <div className="font-bold text-foreground">
                กติกา Messaging / Staging (`NO_AUTO_SEND` · Gmail Draft-Only Guard)
              </div>
              <p className="text-muted-foreground">
                โค้ดเบสจริงใช้การสร้างฉบับร่าง Gmail Draft เท่านั้น (<code className="font-mono">GoogleWorkspaceHubBento</code>) และล็อก <code className="font-mono">NO_AUTO_SEND_EMAIL</code> ใน GAS Branch Portal (หมายเหตุ: โมดูลคิว SMS <code className="font-mono">SC4MSG</code> ไม่ได้อยู่ในโค้ดเบสปัจจุบัน ระบบจึงไม่สร้างปุ่มส่งข้อความปลอม)
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0 self-start sm:self-center">
            <ShieldCheck className="h-3.5 w-3.5" />
            NO_AUTO_SEND VERIFIED
          </span>
        </div>
      </div>
    </section>
  );
}
