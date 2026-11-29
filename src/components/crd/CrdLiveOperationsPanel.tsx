import React, { useState } from 'react';
import {
  Mail,
  UserCheck,
  Printer,
  CheckSquare,
  Smartphone,
  ExternalLink,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Terminal,
  Copy,
  Check,
  Play,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import { getUserBackendConfig, sanitizeZeroPiiPayload } from '@/lib/user-backend-service';
import { backendGateway } from '@/services/backendGateway';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';

export const CRD_LIVE_OPS_GAS_URL = '';

export const CRD_APPSHEET_SHORTCUT_URL =
  'https://www.appsheet.com/newshortcut/545c8e25-4d3b-44e4-8267-cf06caca4f15';

export interface LiveOpItem {
  id: 'work1' | 'work2' | 'work4' | 'work6';
  workId: number;
  title: string;
  subtitle: string;
  badge: string;
  accentClass: string;
  iconBgClass: string;
  icon: React.ComponentType<{ className?: string }>;
  payload: Record<string, unknown>;
}

export const CRD_LIVE_OPERATIONS: LiveOpItem[] = [
  {
    id: 'work1',
    workId: 1,
    title: 'WORK 1 · ดึงเมลสาขา 9+1 ศูนย์ (รอบ 21–5)',
    subtitle: 'ดึงข้อมูลรอบมติสาขา 9 แห่ง + 1 ศูนย์กลาง ช่วงวันที่ 21–5 แบบ Zero-PII 100%',
    badge: 'WORK1_GMAIL_PULL',
    accentClass: 'border-blue-500/30 hover:border-blue-500/70',
    iconBgClass: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/25',
    icon: Mail,
    payload: {
      action: 'WORK1_GMAIL_PULL',
      workstream: 'WORK1',
      month: '2026-11',
      window: '21-5',
      zeroPii: true,
    },
  },
  {
    id: 'work2',
    workId: 2,
    title: 'WORK 2 · ส่งพ้น & ชำระล่าสุด (ค้าง 15 ราย)',
    subtitle: 'ซิงค์สถานะส่งพ้นและตรวจชำระล่าสุดสำหรับรายการค้างตรวจ 15 ราย (มีมติพ้น ≠ พ้นจริง)',
    badge: 'WORK2_EXPEL_SYNC',
    accentClass: 'border-emerald-500/30 hover:border-emerald-500/70',
    iconBgClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    icon: UserCheck,
    payload: {
      action: 'WORK2_EXPEL_SYNC',
      workstream: 'WORK2',
      backlogCount: 15,
      zeroPii: true,
    },
  },
  {
    id: 'work4',
    workId: 4,
    title: 'WORK 4 · ออก PDF .RPT บริษัท (9 หมวด)',
    subtitle: 'สั่งคิวออกรายงาน PDF จากไฟล์ .RPT แยกครบ 9 หมวดบริษัท โดยไม่ใช้กระดาษ (Paper = 0)',
    badge: 'WORK4_QUEUE_PRINT_JOB',
    accentClass: 'border-sky-500/30 hover:border-sky-500/70',
    iconBgClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
    icon: Printer,
    payload: {
      action: 'WORK4_QUEUE_PRINT_JOB',
      workstream: 'WORK4',
      paper: 0,
      zeroPii: true,
    },
  },
  {
    id: 'work6',
    workId: 6,
    title: 'WORK 6 · เช็คลิสต์ผ่อนผัน (39 ไฟล์)',
    subtitle: 'ตรวจสอบชุดไฟล์เอกสารขอผ่อนผัน 39 ไฟล์เทียบเกณฑ์ Checklist มาตรฐาน',
    badge: 'WORK6_CHECKLIST_VERIFY',
    accentClass: 'border-indigo-500/30 hover:border-indigo-500/70',
    iconBgClass: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
    icon: CheckSquare,
    payload: {
      action: 'WORK6_CHECKLIST_VERIFY',
      workstream: 'WORK6',
      zeroPii: true,
    },
  },
];

interface OpExecutionResult {
  status: 'idle' | 'loading' | 'success' | 'error';
  latencyMs?: number;
  timestamp?: string;
  responseJson?: unknown;
  rawText?: string;
  errorMessage?: string;
}

export function resolveConfiguredGasEndpoint(): { url: string; token: string } {
  const gatewayCfg = backendGateway.getConfig();
  const userCfg = getUserBackendConfig();
  const url = (gatewayCfg.baseUrl || userCfg.webhookUrl || userCfg.baseUrl || CRD_LIVE_OPS_GAS_URL || '').trim();
  const token = (gatewayCfg.apiKey || userCfg.apiKey || '').trim();
  return { url, token };
}

/**
 * Executes a CORS-safe POST request to the configured CRD Live Operations GAS endpoint.
 * Enforces fail-closed CRD_GATEWAY_TOKEN check and real CORS-readable ACK.
 */
export async function postCrdLiveOperation(payload: Record<string, unknown>) {
  const { url, token } = resolveConfiguredGasEndpoint();
  if (!url) {
    throw new Error('Fail-Closed: ยังไม่ได้ตั้งค่า GAS Web App URL (/exec) ใน Gateway Settings');
  }
  if (!token) {
    throw new Error('Fail-Closed Security: ยังไม่ได้ตั้งค่า CRD_GATEWAY_TOKEN ใน Gateway Settings');
  }

  const cleanPayload = {
    ...(sanitizeZeroPiiPayload(payload) as Record<string, unknown>),
    token,
  };
  const startedAt = performance.now();

  const response = await fetch(url, {
    method: 'POST',
    mode: 'cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(cleanPayload),
  });

  const latencyMs = Math.round(performance.now() - startedAt);
  const rawText = await response.text();

  let parsed: any = null;
  try {
    parsed = JSON.parse(rawText);
  } catch (parseErr) {
    throw new Error(
      `เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${response.status}): ${rawText.slice(0, 180)}`
    );
  }

  if (!response.ok) {
    throw new Error(
      parsed?.error || parsed?.message || `HTTP Error ${response.status}`
    );
  }

  return {
    parsed,
    rawText,
    latencyMs,
    httpStatus: response.status,
  };
}

export default function CrdLiveOperationsPanel({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [results, setResults] = useState<Record<string, OpExecutionResult>>({});
  const [activeLogId, setActiveLogId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleRunOperation = async (item: LiveOpItem) => {
    // Record job in central CRD job dispatcher
    dispatchCrdJob(String(item.payload.action), {
      ...item.payload,
      workId: item.workId,
      source: 'crd-live-operations-panel',
    });

    setResults((prev) => ({
      ...prev,
      [item.id]: {
        status: 'loading',
        timestamp: new Date().toLocaleTimeString('th-TH', { hour12: false }),
      },
    }));
    setActiveLogId(item.id);

    try {
      const { parsed, rawText, latencyMs } = await postCrdLiveOperation(item.payload);
      const isLogicalError = parsed && parsed.success === false && parsed.ok !== true;

      if (isLogicalError) {
        const errMsg = parsed.error || parsed.message || 'คำสั่งถูกปฏิเสธจาก Apps Script';
        setResults((prev) => ({
          ...prev,
          [item.id]: {
            status: 'error',
            latencyMs,
            timestamp: new Date().toLocaleTimeString('th-TH', { hour12: false }),
            responseJson: parsed,
            rawText,
            errorMessage: errMsg,
          },
        }));
        toast.error(`${item.title}: ${errMsg}`);
        return;
      }

      setResults((prev) => ({
        ...prev,
        [item.id]: {
          status: 'success',
          latencyMs,
          timestamp: new Date().toLocaleTimeString('th-TH', { hour12: false }),
          responseJson: parsed,
          rawText,
        },
      }));
      toast.success(`ส่งคำสั่ง ${item.payload.action} สำเร็จ (${latencyMs} ms)`);
    } catch (err: any) {
      const errMsg = err?.message || 'ไม่สามารถเชื่อมต่อ GAS Endpoint ได้';
      setResults((prev) => ({
        ...prev,
        [item.id]: {
          status: 'error',
          timestamp: new Date().toLocaleTimeString('th-TH', { hour12: false }),
          errorMessage: errMsg,
        },
      }));
      toast.error(`${item.title} ล้มเหลว: ${errMsg}`);
    }
  };

  const handleCopyEndpoint = async () => {
    try {
      const { url } = resolveConfiguredGasEndpoint();
      if (!url) {
        toast.error('ยังไม่ได้ตั้งค่า URL /exec ใน Gateway Settings');
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      toast.success('คัดลอก URL ปลายทาง CRD Live Operations แล้ว');
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const selectedResult = activeLogId ? results[activeLogId] : null;
  const selectedItem = CRD_LIVE_OPERATIONS.find((i) => i.id === activeLogId);

  return (
    <div
      id="crd-live-operations-panel"
      className="bento-card p-5 sm:p-7 space-y-5"
    >
      {/* Top Header & AppSheet Mobile Shortcut Button */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border/70">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold border border-indigo-500/20">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>CRD Live Operations · 4 สายงานอิสระ</span>
            </span>
            <span className="text-muted-foreground font-mono">
              Zero-PII 100% · Paper = 0 · text/plain;charset=utf-8
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-foreground tracking-tight">
            แผงควบคุมปฏิบัติการสด 4 สายงาน (WORK 1 · WORK 2 · WORK 4 · WORK 6)
          </h2>
          {!compact && (
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              แต่ละปุ่มแยกส่งคำสั่ง HTTP POST อิสระไปยัง Google Apps Script Endpoint โดยตรงด้วย{' '}
              <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">
                text/plain;charset=utf-8
              </code>{' '}
              และอ่านผลกลับด้วย <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">response.text()</code> →{' '}
              <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">JSON.parse()</code>
            </p>
          )}
        </div>

        {/* Dedicated AppSheet Mobile Shortcut Link (Opens in new tab target="_blank") */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyEndpoint}
            className="bento-pill-btn h-10 px-3.5 text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            title={CRD_LIVE_OPS_GAS_URL}
          >
            {copiedUrl ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedUrl ? 'คัดลอก /exec แล้ว' : 'คัดลอก URL /exec'}</span>
          </button>

          <a
            href={CRD_APPSHEET_SHORTCUT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bento-pill-primary h-10 px-4 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            <span>เปิด AppSheet มือถือ</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-90" />
          </a>
        </div>
      </div>

      {/* 4 Independent Workstream Operation Buttons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CRD_LIVE_OPERATIONS.map((item) => {
          const Icon = item.icon;
          const opState = results[item.id] || { status: 'idle' };
          const isLoading = opState.status === 'loading';
          const isSuccess = opState.status === 'success';
          const isError = opState.status === 'error';

          return (
            <div
              key={item.id}
              className={`rounded-2xl bg-background/80 dark:bg-slate-900/60 border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${item.accentClass}`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border shrink-0 flex items-center justify-center ${item.iconBgClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-muted text-foreground">
                          {item.badge}
                        </span>
                        {opState.latencyMs != null && (
                          <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                            {opState.latencyMs} ms
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-sm sm:text-base text-foreground mt-1.5 leading-snug">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.subtitle}
                </p>

                {/* Outbound Payload Preview */}
                <div className="rounded-xl bg-muted/60 border border-border/70 px-3 py-2 font-mono text-[11px] text-muted-foreground overflow-x-auto">
                  {JSON.stringify(item.payload)}
                </div>
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-3">
                <div className="text-xs flex items-center gap-1.5 min-w-0">
                  {isLoading && (
                    <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-semibold">
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      <span>กำลังส่ง POST...</span>
                    </span>
                  )}
                  {isSuccess && (
                    <button
                      type="button"
                      onClick={() => setActiveLogId(item.id)}
                      className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer truncate"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>สำเร็จ ({opState.timestamp}) · ดูผลลัพธ์</span>
                    </button>
                  )}
                  {isError && (
                    <button
                      type="button"
                      onClick={() => setActiveLogId(item.id)}
                      className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer truncate"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">ผิดพลาด · ดูรายละเอียด</span>
                    </button>
                  )}
                  {opState.status === 'idle' && (
                    <span className="text-muted-foreground">พร้อมส่งคำสั่งอิสระ</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_WORK_WINDOW, {
                        workId: item.workId,
                        source: 'crd-live-operations-panel',
                      })
                    }
                    className="bento-pill-btn h-9 px-3 text-xs font-semibold text-foreground inline-flex items-center gap-1 cursor-pointer"
                    title={`เปิดหน้าต่างปฏิบัติงาน WORK ${item.workId}`}
                  >
                    <span>เปิด WORK {item.workId}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleRunOperation(item)}
                    className="bento-pill-primary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>รันคำสั่ง {item.payload.workstream as string}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Response Inspector (Shows parsed JSON from response.text() -> JSON.parse()) */}
      {selectedItem && selectedResult && selectedResult.status !== 'idle' && (
        <div className="rounded-2xl bg-slate-950 text-slate-100 border border-slate-800 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono">
              <Terminal className="h-4 w-4 text-indigo-400" />
              <span className="font-bold text-indigo-300">
                Response · {selectedItem.badge}
              </span>
              {selectedResult.latencyMs != null && (
                <span className="text-emerald-400">({selectedResult.latencyMs} ms)</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveLogId(null)}
              className="text-slate-400 hover:text-white text-xs cursor-pointer"
            >
              ซ่อนผลลัพธ์
            </button>
          </div>

          {selectedResult.errorMessage ? (
            <div className="text-xs font-mono text-rose-300 bg-rose-950/50 border border-rose-800/60 rounded-xl p-3">
              {selectedResult.errorMessage}
            </div>
          ) : (
            <pre className="text-xs font-mono text-emerald-300 bg-slate-900/90 rounded-xl p-3 overflow-x-auto max-h-56">
              {JSON.stringify(selectedResult.responseJson, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
