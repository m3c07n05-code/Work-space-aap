import React, { useState } from 'react';
import { Link } from 'react-router-dom';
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
  Code2,
  Lock,
  Download,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import { LiquidCard, CardContent } from '@/components/ui/liquid-glass-card';
import { backendGateway } from '@/lib/backend-gateway';
import { dispatchCrdJob } from '@/lib/crd-job-dispatcher';
import { focusBoardElement } from '@/lib/board-tabs';
import { setActiveWorkId } from '@/lib/crd-work-store';
import { resolveGateLockAction, useCrdGateSync } from '@/lib/workspace-ui-store';

export const CRD_APPSHEET_SHORTCUT_URL =
  'https://www.appsheet.com/newshortcut/545c8e25-4d3b-44e4-8267-cf06caca4f15';

export const LIVE_RUNNER_URL = 'http://100.124.240.34:2223/';

export interface LiveOpItem {
  id: 'work1' | 'work2' | 'work4' | 'work6';
  workId: number;
  title: string;
  badge: string;
  accentClass: string;
  iconBgClass: string;
  icon: React.ComponentType<{ className?: string }>;
  directLink?: {
    label: string;
    href: string;
  };
  payload: Record<string, unknown>;
}

export const CRD_LIVE_OPERATIONS: LiveOpItem[] = [
  {
    id: 'work1',
    workId: 1,
    title: 'WORK 1 · ดึงเมลสาขา',
    badge: 'รอบ 21–5',
    accentClass: 'border-blue-500/25 hover:border-blue-500/60',
    iconBgClass: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/25',
    icon: Mail,
    directLink: {
      label: 'เปิด :2223',
      href: LIVE_RUNNER_URL,
    },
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
    title: 'WORK 2 · ส่งพ้นค้าง',
    badge: '15 ราย',
    accentClass: 'border-emerald-500/25 hover:border-emerald-500/60',
    iconBgClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    icon: UserCheck,
    directLink: {
      label: 'โหลด Drive S',
      href: `${LIVE_RUNNER_URL}download/kng_master.xlsx`,
    },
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
    title: 'WORK 4 · ออก PDF',
    badge: '9 หมวด',
    accentClass: 'border-sky-500/25 hover:border-sky-500/60',
    iconBgClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
    icon: Printer,
    directLink: {
      label: 'พรีวิว PDF',
      href: LIVE_RUNNER_URL,
    },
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
    title: 'WORK 6 · ผ่อนผัน 39',
    badge: 'Checklist',
    accentClass: 'border-indigo-500/25 hover:border-indigo-500/60',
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
  errorMessage?: string;
}

export default function CrdLiveOperationsPanel({
  compact = false,
  useLiquidCards = false,
}: {
  compact?: boolean;
  useLiquidCards?: boolean;
}) {
  const gateSync = useCrdGateSync();
  const [results, setResults] = useState<Record<string, OpExecutionResult>>({});
  const [activeLogId, setActiveLogId] = useState<string | null>(null);
  const [expandedPayloads, setExpandedPayloads] = useState<Record<string, boolean>>({});
  const [copiedUrl, setCopiedUrl] = useState(false);

  const togglePayloadView = (id: string) => {
    setExpandedPayloads((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleRunOperation = async (item: LiveOpItem) => {
    if (!gateSync.isUnlocked) {
      resolveGateLockAction(gateSync.lockReason);
      return;
    }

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
      const ack = await backendGateway.dispatchWork(
        item.workId,
        String(item.payload.action),
        item.payload
      );
      setResults((prev) => ({
        ...prev,
        [item.id]: {
          status: 'success',
          latencyMs: ack.latencyMs,
          timestamp: new Date().toLocaleTimeString('th-TH', { hour12: false }),
          responseJson: ack.raw,
        },
      }));
      toast.success(`${item.title} สำเร็จ (${ack.latencyMs} ms)`);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : 'เชื่อมต่อ Gateway ไม่ได้';
      setResults((prev) => ({
        ...prev,
        [item.id]: {
          status: 'error',
          timestamp: new Date().toLocaleTimeString('th-TH', { hour12: false }),
          errorMessage: errMsg,
        },
      }));
      toast.error(`${item.title}: ${errMsg}`);
    }
  };

  const handleCopyEndpoint = async () => {
    const activeEndpoint = backendGateway.getEndpointUrl();
    if (!activeEndpoint) {
      dispatchCrdJob('OPEN_GATEWAY_SETUP');
      resolveGateLockAction('GATEWAY_UNCONFIGURED');
      return;
    }
    try {
      await navigator.clipboard.writeText(activeEndpoint);
      setCopiedUrl(true);
      toast.success('คัดลอก URL แล้ว');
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
      className="crd-glass-card rounded-2xl p-5 sm:p-6 lg:p-7 space-y-4 lg:space-y-5 min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 md:pb-4 border-b border-slate-200/80 dark:border-slate-700/70 min-w-0">
        <div className="flex flex-wrap items-center gap-2.5 md:gap-3 min-w-0">
          <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <ShieldCheck className="h-4 w-4 md:h-5 md:w-5" />
          </div>
          <h2 className="font-display text-base sm:text-lg lg:text-xl font-bold text-slate-900 dark:text-white leading-snug">
            สั่งงานด่วน 4 สายงาน
          </h2>
          {!gateSync.isUnlocked && (
            <button
              type="button"
              data-gate-lock-badge
              onClick={() => resolveGateLockAction(gateSync.lockReason)}
              className="px-2.5 py-1 md:px-3.5 md:py-1.5 rounded-full text-[11px] md:text-xs lg:text-sm font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/20 cursor-pointer shrink-0 transition-colors"
            >
              {gateSync.lockBadgeText}
            </button>
          )}
        </div>

        <div
          data-live-ops-actions
          className="w-full lg:w-auto grid grid-cols-2 sm:flex sm:flex-wrap lg:justify-end items-stretch sm:items-center gap-2 md:gap-2.5 min-w-0"
        >
          {!compact && (
            <button
              type="button"
              onClick={handleCopyEndpoint}
              className="crd-btn-secondary col-span-2 sm:col-span-auto w-full sm:w-auto min-w-0 !min-h-[44px] !h-auto py-2 !px-3 sm:!px-4 justify-center text-center leading-tight"
            >
              {copiedUrl ? (
                <Check className="h-3.5 w-3.5 md:h-4 md:w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Copy className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
              )}
              <span>{copiedUrl ? 'คัดลอกแล้ว' : 'คัดลอก URL'}</span>
            </button>
          )}

          <a
            href={`${LIVE_RUNNER_URL}download/kng_master.xlsx`}
            target="_blank"
            rel="noopener noreferrer"
            className="crd-btn-secondary col-span-2 sm:col-span-auto w-full sm:w-auto min-w-0 !min-h-[44px] !h-auto py-2 !px-3 sm:!px-4 justify-center text-center leading-tight !border-emerald-500/35 !bg-emerald-500/10 !text-emerald-700 dark:!text-emerald-300"
          >
            <Download className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
            <span>รวมส่งพ้น (Drive S)</span>
            <ExternalLink className="h-3 w-3 md:h-3.5 md:w-3.5 shrink-0 opacity-75" />
          </a>

          <Link
            to="/hub"
            className="crd-btn-secondary w-full sm:w-auto min-w-0 !min-h-[44px] !h-auto py-2 !px-2.5 sm:!px-4 justify-center text-center leading-tight"
          >
            <Smartphone className="h-3.5 w-3.5 md:h-4 md:w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Hub มือถือ</span>
          </Link>

          <a
            href={CRD_APPSHEET_SHORTCUT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="crd-btn-secondary w-full sm:w-auto min-w-0 !min-h-[44px] !h-auto py-2 !px-2.5 sm:!px-4 justify-center text-center leading-tight"
          >
            <Smartphone className="h-3.5 w-3.5 md:h-4 md:w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>AppSheet มือถือ</span>
            <ExternalLink className="h-3 w-3 md:h-3.5 md:w-3.5 shrink-0 opacity-75" />
          </a>
        </div>
      </div>

      {/* 4 Crisp Independent Trigger Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 lg:gap-5">
        {CRD_LIVE_OPERATIONS.map((item) => {
          const Icon = item.icon;
          const opState = results[item.id] || { status: 'idle' };
          const isLoading = opState.status === 'loading';
          const isSuccess = opState.status === 'success';
          const isError = opState.status === 'error';
          const isPayloadVisible = Boolean(expandedPayloads[item.id]);

          const cardInner = (
            <>
              <div className="space-y-2.5 md:space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 lg:w-11 lg:h-11 rounded-xl border shrink-0 flex items-center justify-center ${item.iconBgClass}`}
                    >
                      <Icon className="h-4 w-4 lg:h-5 lg:w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-sm md:text-[15px] lg:text-base text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] md:text-xs lg:text-sm font-mono tabular-nums text-muted-foreground">
                        <span>{item.badge}</span>
                        {opState.latencyMs != null && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            · {opState.latencyMs} ms
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {isPayloadVisible && (
                  <pre className="rounded-xl bg-slate-950 text-sky-200 border border-slate-800 px-3 py-2 font-mono text-[10px] md:text-xs overflow-x-auto leading-relaxed">
                    {JSON.stringify(item.payload, null, 2)}
                  </pre>
                )}
              </div>

              <div className="pt-2.5 md:pt-3 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 text-[11px] md:text-xs lg:text-sm">
                  {isLoading && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 shrink-0" />
                  )}
                  {isSuccess && (
                    <button
                      type="button"
                      onClick={() => setActiveLogId(item.id)}
                      className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer truncate tabular-nums"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                      <span>สำเร็จ</span>
                    </button>
                  )}
                  {isError && (
                    <button
                      type="button"
                      onClick={() => setActiveLogId(item.id)}
                      className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer truncate"
                    >
                      <AlertCircle className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                      <span>ล้มเหลว</span>
                    </button>
                  )}
                  {!isLoading && !isSuccess && !isError && (
                    <button
                      type="button"
                      onClick={() => togglePayloadView(item.id)}
                      aria-expanded={isPayloadVisible}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-foreground font-mono cursor-pointer"
                    >
                      <Code2 className="h-3 w-3 md:h-3.5 md:w-3.5" />
                      <span>{isPayloadVisible ? 'ซ่อน' : 'Payload'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.id === 'work6' && (
                    <button
                      type="button"
                      data-open-work6-checklist
                      onClick={() => {
                        setActiveWorkId(6);
                        focusBoardElement('crd-work6-checklist-studio');
                      }}
                      className="crd-btn-secondary !h-8 !min-h-[32px] md:!h-9 md:!min-h-[36px] !px-2.5 md:!px-3.5 text-xs md:text-sm !border-indigo-500/35 !bg-indigo-500/10 !text-indigo-700 dark:!text-indigo-300"
                    >
                      <CheckSquare className="h-3 w-3 md:h-3.5 md:w-3.5 shrink-0" />
                      <span>เปิด Checklist</span>
                    </button>
                  )}
                  {item.directLink && (
                    <a
                      href={item.directLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="crd-btn-secondary !h-8 !min-h-[32px] md:!h-9 md:!min-h-[36px] !px-2.5 md:!px-3.5 text-xs md:text-sm !border-emerald-500/35 !bg-emerald-500/10 !text-emerald-700 dark:!text-emerald-300"
                    >
                      <ExternalLink className="h-3 w-3 md:h-3.5 md:w-3.5 shrink-0" />
                      <span>{item.directLink.label}</span>
                    </a>
                  )}
                  {!gateSync.isUnlocked ? (
                    <button
                      type="button"
                      disabled
                      data-live-dispatch-locked
                      className="crd-btn-secondary !h-8 !min-h-[32px] md:!h-9 md:!min-h-[36px] !px-3 md:!px-3.5 text-xs md:text-sm opacity-60 cursor-not-allowed"
                    >
                      <Lock className="h-3 w-3 md:h-3.5 md:w-3.5 shrink-0" />
                      <span>ล็อกอยู่</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleRunOperation(item)}
                      className="crd-btn-primary !h-8 !min-h-[32px] md:!h-9 md:!min-h-[36px] !px-3 md:!px-3.5 text-xs md:text-sm"
                    >
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 md:h-3.5 md:w-3.5 animate-spin" />
                      ) : (
                        <Play className="h-3 w-3 md:h-3.5 md:w-3.5" />
                      )}
                      <span>รัน WORK {item.workId}</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          );

          if (useLiquidCards) {
            return (
              <LiquidCard
                key={item.id}
                className={`rounded-2xl h-full py-4 lg:py-5 border-white/85 dark:border-slate-700/70 bg-white/75 dark:bg-slate-900/65 ${item.accentClass}`}
              >
                <CardContent className="px-4 lg:px-5 flex flex-col justify-between gap-3.5 h-full">
                  {cardInner}
                </CardContent>
              </LiquidCard>
            );
          }

          return (
            <div
              key={item.id}
              className={`rounded-2xl bg-white/85 dark:bg-slate-900/65 border p-4 lg:p-5 flex flex-col justify-between gap-3.5 lg:gap-4 transition-all ${item.accentClass}`}
            >
              {cardInner}
            </div>
          );
        })}
      </div>

      {/* Live Response Inspector */}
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
              className="rounded-full px-3 py-1 bg-slate-800 text-slate-300 hover:text-white text-xs cursor-pointer"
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
