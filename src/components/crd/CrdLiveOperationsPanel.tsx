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
  ArrowRight,
  Eye,
  Layers,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import { LiquidCard, CardContent } from '@/components/ui/liquid-glass-card';
import { backendGateway } from '@/lib/backend-gateway';
import { dispatchCrdJob } from '@/lib/crd-job-dispatcher';
import { resolveGateLockAction, useCrdGateSync } from '@/lib/workspace-ui-store';
import work1LiveStatusRaw from '@/data/work1LiveStatus.json';
import crdSystemSnapshotRaw from '@/data/crdSystemSnapshot.json';

export const CRD_APPSHEET_SHORTCUT_URL =
  'https://www.appsheet.com/newshortcut/545c8e25-4d3b-44e4-8267-cf06caca4f15';

export const LIVE_RUNNER_URL = 'http://100.124.240.34:2223/';

/* Latest status snapshots (counts only — Zero-PII) */
interface Work1LiveStatusLite {
  report_month: string;
  agenda_441: number;
  agenda_442: number;
  total_cases: number;
  branches_with_w1: number;
  missing_branches: string[];
}

interface SnapshotWorkLite {
  id: string;
  status: string;
  progress: number;
}

const W1_LIVE = work1LiveStatusRaw as Work1LiveStatusLite;
const SNAPSHOT_WORKS = (crdSystemSnapshotRaw as { works: SnapshotWorkLite[] }).works;

const STATUS_LABEL_TH: Record<string, string> = {
  LOCKED: 'ล็อกสคริปต์',
  MANUAL: 'ทำมือ',
  AUTO_SYNC: 'ซิงก์อัตโนมัติ',
  IN_PROGRESS: 'กำลังพัฒนา',
  ON_HOLD: 'พักไว้',
};

const snapshotBadge = (workKey: string, fallback: string): string => {
  const w = SNAPSHOT_WORKS.find((item) => item.id === workKey);
  if (!w) return fallback;
  return `${STATUS_LABEL_TH[w.status] ?? w.status} · ${w.progress}%`;
};

const formatReportMonth = (ym: string): string => {
  const [y, m] = ym.split('-');
  return y && m ? `${m}/${y}` : ym;
};

export const WORK1_LIVE_BADGE = `${formatReportMonth(W1_LIVE.report_month)} · ${W1_LIVE.total_cases} ราย (${W1_LIVE.agenda_441}/${W1_LIVE.agenda_442})`;

export interface LiveOpItem {
  id: 'work1' | 'work2' | 'work4' | 'work6';
  workId: number;
  title: string;
  subtitle: string;
  badge: string;
  accentClass: string;
  iconBgClass: string;
  icon: React.ComponentType<{ className?: string }>;
  /** `href` = external (new tab), `to` = internal react-router route */
  directLink?: {
    label: string;
    href?: string;
    to?: string;
  };
  payload: Record<string, unknown>;
}

export interface SecondaryWorkChip {
  id: number;
  label: string;
  count: string;
  isOnHold?: boolean;
}

export const DEFAULT_SECONDARY_WORKS: SecondaryWorkChip[] = [
  { id: 3, label: 'WORK 3 ติดตามหนี้ระยะยาว', count: '5 รายการ' },
  { id: 5, label: 'WORK 5 พักไว้ (ON HOLD)', count: 'พักไว้', isOnHold: true },
  { id: 7, label: 'WORK 7 อนุมัติผ่อนผัน Excel', count: '4 รายการ' },
  { id: 8, label: 'WORK 8 ส่งหักนอกระบบ', count: '9 รายการ' },
  { id: 9, label: 'WORK 9 จดหมายเฉพาะราย', count: '22 ฉบับ' },
];

export const CRD_LIVE_OPERATIONS: LiveOpItem[] = [
  {
    id: 'work1',
    workId: 1,
    title: 'WORK 1 · ดึงเมลสาขา',
    subtitle: 'รับเรื่อง / มติพ้นสมาชิกภาพ',
    badge: WORK1_LIVE_BADGE,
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
      month: W1_LIVE.report_month,
      window: '21-5',
      zeroPii: true,
    },
  },
  {
    id: 'work2',
    workId: 2,
    title: 'WORK 2 · ส่งพ้นค้าง',
    subtitle: 'ติดตามพ้นจริง / ทะเบียน 2-Lock',
    badge: snapshotBadge('WORK_2', '15 ราย'),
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
    subtitle: 'ระบบจดหมาย / ซองใบฟ้า A6',
    badge: snapshotBadge('WORK_4', '9 หมวด'),
    accentClass: 'border-sky-500/25 hover:border-sky-500/60',
    iconBgClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25',
    icon: Printer,
    directLink: {
      label: 'พรีวิว PDF (:2223)',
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
    subtitle: 'AI ตรวจ PDF Checklist 21 ช่อง',
    badge: snapshotBadge('WORK_6', 'Checklist'),
    accentClass: 'border-indigo-500/25 hover:border-indigo-500/60',
    iconBgClass: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
    icon: CheckSquare,
    directLink: {
      label: 'เปิดแผน WORK 6',
      to: '/work/6/plan',
    },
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
  selectedWorkId,
  onSelectWorkId,
  onOpenWorkWindow,
  secondaryWorks = DEFAULT_SECONDARY_WORKS,
}: {
  compact?: boolean;
  useLiquidCards?: boolean;
  selectedWorkId?: number;
  onSelectWorkId?: (workId: number) => void;
  onOpenWorkWindow?: (workId: number) => void;
  secondaryWorks?: SecondaryWorkChip[];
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
      className="scroll-mt-24 crd-glass-card rounded-2xl p-5 sm:p-6 space-y-4 min-w-0"
    >
      {/* Unified Header: ขั้นตอนงาน WORK 1–9 + Header-Only Lock Pill + Quick Links */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-slate-700/70">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
            ขั้นตอนงาน WORK 1–9 · สั่งงานด่วน
          </h2>
          {!gateSync.isUnlocked && (
            <button
              type="button"
              data-gate-lock-badge
              title={gateSync.lockBadgeText}
              onClick={() => resolveGateLockAction(gateSync.lockReason)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/20 cursor-pointer shrink-0 transition-colors"
            >
              <Lock className="h-3 w-3 shrink-0" />
              <span>ล็อกอยู่</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          {!compact && (
            <button
              type="button"
              onClick={handleCopyEndpoint}
              className="crd-btn-secondary !h-9 !min-h-[36px] whitespace-nowrap"
            >
              {copiedUrl ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedUrl ? 'คัดลอกแล้ว' : 'คัดลอก URL'}</span>
            </button>
          )}

          <a
            href={`${LIVE_RUNNER_URL}download/kng_master.xlsx`}
            target="_blank"
            rel="noopener noreferrer"
            className="crd-btn-secondary !h-9 !min-h-[36px] whitespace-nowrap !border-emerald-500/35 !bg-emerald-500/10 !text-emerald-700 dark:!text-emerald-300"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>รวมส่งพ้น (Drive S)</span>
            <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
          </a>

          <Link
            to="/hub"
            className="crd-btn-secondary !h-9 !min-h-[36px] whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Hub มือถือ</span>
          </Link>

          <a
            href={CRD_APPSHEET_SHORTCUT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="crd-btn-secondary !h-9 !min-h-[36px] whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>AppSheet มือถือ</span>
            <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
          </a>
        </div>
      </div>

      {/* Single Set of 4 Primary Cards: WORK 1, 2, 4, 6 (Click card to inspect Active WORK below + Direct Live Buttons) */}
      <div
        data-work-primary-grid
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
      >
        {CRD_LIVE_OPERATIONS.map((item) => {
          const Icon = item.icon;
          const opState = results[item.id] || { status: 'idle' };
          const isLoading = opState.status === 'loading';
          const isSuccess = opState.status === 'success';
          const isError = opState.status === 'error';
          const isPayloadVisible = Boolean(expandedPayloads[item.id]);
          const isSelected = selectedWorkId === item.workId;

          const selectThisWork = () => {
            onSelectWorkId?.(item.workId);
          };

          const cardInner = (
            <>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl border shrink-0 flex items-center justify-center mt-0.5 ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-2xs'
                          : item.iconBgClass
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono tabular-nums text-muted-foreground">
                        <span>{item.badge}</span>
                        {opState.latencyMs != null && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            · {opState.latencyMs} ms
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {onOpenWorkWindow && (
                    <button
                      type="button"
                      title={`เปิดหน้าต่างรายละเอียด WORK ${item.workId}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectWorkId?.(item.workId);
                        onOpenWorkWindow(item.workId);
                      }}
                      className="h-7 w-7 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-800/70 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-300 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {isPayloadVisible && (
                  <pre
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-xl bg-slate-950 text-sky-200 border border-slate-800 px-3 py-2 font-mono text-[10px] overflow-x-auto leading-relaxed"
                  >
                    {JSON.stringify(item.payload, null, 2)}
                  </pre>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 text-[11px]">
                  {onSelectWorkId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectThisWork();
                      }}
                      className={`inline-flex items-center gap-1 font-semibold cursor-pointer truncate transition-colors ${
                        isSelected
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                          isSelected ? 'bg-indigo-600' : 'bg-slate-400'
                        }`}
                      />
                      <span>{isSelected ? 'กำลังดูตาราง' : 'ดูตาราง ↓'}</span>
                    </button>
                  )}

                  {isLoading && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 shrink-0" />
                  )}
                  {isSuccess && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveLogId(item.id);
                      }}
                      className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer truncate tabular-nums"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>สำเร็จ</span>
                    </button>
                  )}
                  {isError && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveLogId(item.id);
                      }}
                      className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer truncate"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>ล้มเหลว</span>
                    </button>
                  )}
                  {!isLoading && !isSuccess && !isError && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePayloadView(item.id);
                      }}
                      aria-expanded={isPayloadVisible}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-foreground font-mono cursor-pointer shrink-0"
                    >
                      <Code2 className="h-3 w-3" />
                      <span>{isPayloadVisible ? 'ซ่อน' : 'Payload'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.directLink?.to && (
                    <Link
                      to={item.directLink.to}
                      onClick={(e) => e.stopPropagation()}
                      className="crd-btn-secondary !h-8 !min-h-[32px] !px-3 text-xs font-semibold !border-indigo-500/40 !bg-indigo-500/12 !text-indigo-700 dark:!text-indigo-300 hover:!bg-indigo-500/20"
                    >
                      <span>{item.directLink.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                  )}
                  {item.directLink?.href && (
                    <a
                      href={item.directLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="crd-btn-secondary !h-8 !min-h-[32px] !px-3 text-xs font-semibold !border-emerald-500/40 !bg-emerald-500/12 !text-emerald-700 dark:!text-emerald-300 hover:!bg-emerald-500/20"
                    >
                      {item.id === 'work2' ? (
                        <Download className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{item.directLink.label}</span>
                    </a>
                  )}
                  {gateSync.isUnlocked && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRunOperation(item);
                      }}
                      className="crd-btn-primary !h-8 !min-h-[32px] !px-3 text-xs"
                    >
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                      <span>รัน WORK {item.workId}</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          );

          const activeCardClasses = isSelected
            ? 'border-indigo-500 ring-2 ring-indigo-500/25 bg-white dark:bg-slate-900'
            : `bg-white/85 dark:bg-slate-900/65 ${item.accentClass}`;

          if (useLiquidCards) {
            return (
              <LiquidCard
                key={item.id}
                data-work-card={item.workId}
                onClick={onSelectWorkId ? selectThisWork : undefined}
                className={`rounded-2xl h-full py-4 ${activeCardClasses} ${
                  onSelectWorkId ? 'cursor-pointer' : ''
                }`}
              >
                <CardContent className="px-4 flex flex-col justify-between gap-3 h-full">
                  {cardInner}
                </CardContent>
              </LiquidCard>
            );
          }

          return (
            <div
              key={item.id}
              data-work-card={item.workId}
              onClick={onSelectWorkId ? selectThisWork : undefined}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${activeCardClasses} ${
                onSelectWorkId ? 'cursor-pointer' : ''
              }`}
            >
              {cardInner}
            </div>
          );
        })}
      </div>

      {/* Clean Trailing Secondary Chips Strip: WORK 3, 5, 7, 8, 9 */}
      {secondaryWorks.length > 0 && (
        <div
          data-work-secondary-row
          className="pt-2.5 border-t border-slate-200/75 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0"
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
            <Layers className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <span>สายงานรอง (WORK 3, 5, 7, 8, 9):</span>
          </span>

          <div
            className="flex items-center gap-2 max-w-full overflow-x-auto sm:flex-wrap scrollbar-hide py-0.5"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {secondaryWorks.map((chip) => {
              const isChipSelected = selectedWorkId === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  data-work-card={chip.id}
                  onClick={() => onSelectWorkId?.(chip.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isChipSelected
                      ? 'border-indigo-500 bg-indigo-600 text-white font-semibold shadow-2xs'
                      : 'border-slate-200/90 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-indigo-400/60 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  <span className="font-medium">{chip.label}</span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                      isChipSelected
                        ? 'bg-white/20 text-white'
                        : chip.isOnHold
                        ? 'bg-slate-500/12 text-slate-500 dark:text-slate-400'
                        : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
