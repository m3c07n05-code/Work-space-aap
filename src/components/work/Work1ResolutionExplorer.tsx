import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronRight, Filter, Layers, RotateCcw, ShieldCheck, X } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  computeResolutionOverview,
  getRoundDrilldownForBucket,
  getWork1ResolutionSnapshot,
  type ResolutionBucketCode,
  type ResolutionFilterState,
  type ResolutionGroupFilter,
} from '@/lib/work1-live';

interface BucketStyleMeta {
  shortCode: string;
  cardClass: string;
  badgeClass: string;
  accentTextClass: string;
}

const BUCKET_STYLES: Record<ResolutionBucketCode, BucketStyleMeta> = {
  '0_รอมติ': {
    shortCode: '0 · รอมติ',
    cardClass:
      'border-amber-200/90 dark:border-amber-700/60 bg-amber-50/75 dark:bg-amber-950/25 hover:border-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
  },
  '1_พ้นจริงแล้ว': {
    shortCode: '1 · พ้นจริงแล้ว',
    cardClass:
      'border-emerald-200/90 dark:border-emerald-700/60 bg-emerald-50/75 dark:bg-emerald-950/25 hover:border-emerald-400',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
  },
  '2_ชะลอ/ชำระหลังมติ': {
    shortCode: '2 · ชะลอ/ชำระหลังมติ',
    cardClass:
      'border-sky-200/90 dark:border-sky-700/60 bg-sky-50/75 dark:bg-sky-950/25 hover:border-sky-400',
    badgeClass: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30',
    accentTextClass: 'text-sky-700 dark:text-sky-300',
  },
  '3_รอติดตาม (ยังไม่ชำระ)': {
    shortCode: '3 · รอติดตาม',
    cardClass:
      'border-orange-200/90 dark:border-orange-700/60 bg-orange-50/75 dark:bg-orange-950/25 hover:border-orange-400',
    badgeClass:
      'bg-orange-500/15 text-orange-800 dark:text-orange-300 border border-orange-500/30',
    accentTextClass: 'text-orange-700 dark:text-orange-300',
  },
  '4_ครบเกณฑ์ส่งพ้นจริง': {
    shortCode: '4 · ครบเกณฑ์ส่งพ้น',
    cardClass:
      'border-rose-200/90 dark:border-rose-700/60 bg-rose-50/80 dark:bg-rose-950/25 hover:border-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30',
    accentTextClass: 'text-rose-700 dark:text-rose-300',
  },
};

const GROUP_PILLS: Array<{ id: ResolutionGroupFilter; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'pm_only', label: 'พ้น พม.' },
  { id: 'pm_plus_other', label: 'พ้น พม+สัญญาอื่น' },
];

export default function Work1ResolutionExplorer(): React.ReactElement {
  const snapshot = useMemo(getWork1ResolutionSnapshot, []);
  const [group, setGroup] = useState<ResolutionGroupFilter>('all');
  const [roundId, setRoundId] = useState<string>('all');
  const [monthKey, setMonthKey] = useState<string>('all');
  const [activeBucketCode, setActiveBucketCode] = useState<ResolutionBucketCode | null>(null);

  const filterState: ResolutionFilterState = useMemo(
    () => ({ group, roundId, monthKey }),
    [group, roundId, monthKey]
  );

  const overview = useMemo(
    () => computeResolutionOverview(snapshot, filterState),
    [snapshot, filterState]
  );

  const selectedBucketSummary = useMemo(
    () => overview.buckets.find((b) => b.code === activeBucketCode) ?? null,
    [overview.buckets, activeBucketCode]
  );

  const drilldownRows = useMemo(() => {
    if (!activeBucketCode) return [];
    return getRoundDrilldownForBucket(snapshot, activeBucketCode, filterState);
  }, [snapshot, activeBucketCode, filterState]);

  useEffect(() => {
    if (!activeBucketCode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveBucketCode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBucketCode]);

  const hasActiveFilter = group !== 'all' || roundId !== 'all' || monthKey !== 'all';

  return (
    <div id="work1-v2-drilldown" className="space-y-4">
      {/* 1. Zero-PII Pre-Computed Status Strip */}
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-2.5 md:px-4 md:py-3 flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 md:px-3 md:py-1 rounded-full bg-emerald-600 text-white font-semibold text-[11px] md:text-xs shrink-0">
            <ShieldCheck className="h-3.5 w-3.5 md:h-4 md:w-4" />
            <span>Zero-PII Pre-Computed Snapshot</span>
          </span>
          <span className="font-mono text-[11px] md:text-xs lg:text-sm text-emerald-900 dark:text-emerald-200 tabular-nums">
            อัปเดต {snapshot.generated_at} · เกณฑ์ {snapshot.threshold_days} วัน
          </span>
        </div>
        <span className="text-[11px] md:text-xs lg:text-sm text-muted-foreground">
          ข้อมูลรายคน (Mem_ID / ชื่อ) อยู่เฉพาะใน Excel V2 และ CMS-2:2223 บนเครื่องเท่านั้น
        </span>
      </div>

      {/* 2. Quick Filter Pills + Round & Month Selectors */}
      <div className="rounded-2xl border border-border/75 bg-card/75 p-3.5 md:p-4 lg:p-5 space-y-3 md:space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 md:gap-3">
          {/* Group Pills */}
          <div
            role="group"
            aria-label="กลุ่มสัญญา"
            className="flex flex-wrap items-center gap-1.5 md:gap-2"
          >
            <span className="text-[11px] md:text-sm font-semibold text-muted-foreground inline-flex items-center gap-1.5 mr-1">
              <Layers className="h-3.5 w-3.5 md:h-4 md:w-4" />
              <span>กลุ่ม:</span>
            </span>
            {GROUP_PILLS.map((pill) => {
              const active = group === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  data-w1-group-pill={pill.id}
                  aria-pressed={active}
                  onClick={() => setGroup(pill.id)}
                  className={`h-8 md:h-9 px-3 md:px-4 rounded-full text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bento-pill-btn text-foreground'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Round & Month Selectors */}
          <div className="flex flex-wrap items-center gap-2 md:gap-2.5">
            <label className="inline-flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground min-w-0 max-w-full">
              <Filter className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
              <select
                aria-label="เลือกรอบมติ คณง."
                data-w1-round-select
                value={roundId}
                onChange={(e) => {
                  const next = e.target.value;
                  setRoundId(next);
                  if (next !== 'all') setMonthKey('all');
                }}
                className="h-8 md:h-9 max-w-full rounded-xl border border-border bg-background px-2.5 md:px-3 text-xs md:text-sm text-foreground cursor-pointer"
              >
                <option value="all">ทุกรอบมติ ({snapshot.rounds.length} รอบ)</option>
                {snapshot.rounds.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.round_label} ({r.month_label}) · {r.members} ราย
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground min-w-0 max-w-full">
              <Calendar className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
              <select
                aria-label="เลือกเดือนมติ"
                data-w1-month-select
                value={monthKey}
                onChange={(e) => {
                  const next = e.target.value;
                  setMonthKey(next);
                  if (next !== 'all') setRoundId('all');
                }}
                className="h-8 md:h-9 max-w-full rounded-xl border border-border bg-background px-2.5 md:px-3 text-xs md:text-sm text-foreground cursor-pointer"
              >
                <option value="all">ทุกเดือน ({snapshot.months.length} เดือน)</option>
                {snapshot.months.map((m) => (
                  <option key={m.month_key} value={m.month_key}>
                    {m.label} · {m.members} ราย ({m.rounds_count} รอบ)
                  </option>
                ))}
              </select>
            </label>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setGroup('all');
                  setRoundId('all');
                  setMonthKey('all');
                }}
                className="bento-pill-btn h-8 md:h-9 px-2.5 md:px-3.5 text-[11px] md:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3 md:h-3.5 md:w-3.5" />
                <span>ล้างตัวกรอง</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Scope Summary Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/50 text-xs md:text-sm lg:text-[15px]">
          <span className="text-muted-foreground">
            ขอบเขต: <strong className="text-foreground">{overview.contextLabel}</strong>
          </span>
          <span className="font-mono tabular-nums text-foreground font-semibold">
            รวม {overview.totalMembers} ราย · {overview.totalContracts} สัญญา
          </span>
        </div>
      </div>

      {/* 3. 5 Pre-Computed Status Bucket Cards (Tap Card -> Drill-Down Drawer) */}
      <div
        data-w1-bucket-grid
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 md:gap-3.5 lg:gap-4"
      >
        {overview.buckets.map((b) => {
          const style = BUCKET_STYLES[b.code];
          return (
            <button
              key={b.code}
              type="button"
              data-w1-bucket-card={b.code}
              onClick={() => setActiveBucketCode(b.code)}
              className={`rounded-2xl border p-3.5 md:p-4 lg:p-5 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 md:gap-3 min-w-0 shadow-2xs hover:-translate-y-0.5 ${style.cardClass}`}
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <span
                  className={`inline-flex items-center px-2 py-0.5 md:px-2.5 md:py-1 rounded-full text-[10px] md:text-xs font-bold truncate ${style.badgeClass}`}
                >
                  {style.shortCode}
                </span>
                <span className="font-mono text-[11px] md:text-xs lg:text-sm font-bold tabular-nums text-muted-foreground shrink-0">
                  {b.pct.toFixed(1)}%
                </span>
              </div>

              <div className="min-w-0">
                <div className="text-xs md:text-sm lg:text-[15px] font-semibold text-foreground truncate">{b.label}</div>
                <div className={`text-xl md:text-2xl lg:text-[26px] font-bold font-mono tabular-nums mt-0.5 md:mt-1 ${style.accentTextClass}`}>
                  {b.members} <span className="text-xs md:text-sm font-sans font-semibold">ราย</span>
                </div>
                <div className="text-[11px] md:text-xs lg:text-sm font-mono tabular-nums text-muted-foreground mt-0.5">
                  {b.contracts} สัญญา
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/10 text-[11px] md:text-xs lg:text-sm font-semibold text-foreground/80">
                <span>เจาะลึกรายรอบ</span>
                <ChevronRight className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Tap Card -> Drill-Down Bright Light Drawer */}
      <Sheet
        open={Boolean(activeBucketCode)}
        onOpenChange={(open: boolean) => {
          if (!open) setActiveBucketCode(null);
        }}
      >
        <SheetContent className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-0 max-w-xl w-full">
          {selectedBucketSummary && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`เจาะลึกสถานะ ${selectedBucketSummary.label}`}
              data-w1-drilldown-drawer
              className="flex flex-col h-full min-h-0"
            >
              <SheetHeader className="px-5 pt-5 pb-4 pr-12 border-b border-border/70 bg-slate-50/80 dark:bg-slate-800/60 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] md:text-xs font-bold ${
                      BUCKET_STYLES[selectedBucketSummary.code].badgeClass
                    }`}
                  >
                    {BUCKET_STYLES[selectedBucketSummary.code].shortCode}
                  </span>
                  <span className="font-mono text-xs md:text-sm font-bold tabular-nums text-muted-foreground">
                    {selectedBucketSummary.members} ราย · {selectedBucketSummary.contracts} สัญญา (
                    {selectedBucketSummary.pct.toFixed(1)}%)
                  </span>
                </div>
                <SheetTitle className="text-base sm:text-lg lg:text-xl font-display font-bold pt-1">
                  แยกตามรอบมติ คณง. — {selectedBucketSummary.label}
                </SheetTitle>
                <SheetDescription className="text-xs md:text-sm">
                  ตัวกรองปัจจุบัน: {overview.contextLabel} · พบ {drilldownRows.length} รอบมติ (Zero-PII)
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5 md:space-y-3">
                {drilldownRows.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs md:text-sm text-muted-foreground">
                    ไม่มีรายการในสถานะนี้ตามตัวกรองที่เลือก
                  </div>
                ) : (
                  drilldownRows.map((row) => (
                    <div
                      key={row.id}
                      data-w1-drawer-row={row.id}
                      className="rounded-2xl border border-border/80 bg-white dark:bg-slate-900/70 p-3.5 md:p-4 space-y-2 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm md:text-[15px] text-foreground">
                            {row.roundLabel}
                          </div>
                          <div className="text-[11px] md:text-xs font-mono text-muted-foreground tabular-nums">
                            เดือน {row.monthLabel}
                            {row.meetingDate ? ` · วันประชุม ${row.meetingDate}` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-sm md:text-base tabular-nums text-foreground">
                            {row.members} ราย
                          </div>
                          <div className="font-mono text-[11px] md:text-xs tabular-nums text-muted-foreground">
                            {row.contracts} สัญญา
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-border/50 text-[11px] md:text-xs">
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-mono tabular-nums">
                          พ้น พม.: {row.pmOnly.members} ราย / {row.pmOnly.contracts} สัญญา
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 font-mono tabular-nums">
                          พ้น พม+สัญญาอื่น: {row.pmPlusOther.members} ราย / {row.pmPlusOther.contracts}{' '}
                          สัญญา
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="px-5 py-3.5 border-t border-border/70 bg-slate-50/75 dark:bg-slate-800/50 flex items-center justify-between gap-3 shrink-0">
                <span className="text-[11px] md:text-xs text-muted-foreground">
                  ยอดรวมจาก Excel V2 · ไม่มีข้อมูลส่วนบุคคล
                </span>
                <button
                  type="button"
                  data-w1-drawer-close
                  onClick={() => setActiveBucketCode(null)}
                  className="bento-pill-btn h-8 md:h-9 px-3.5 md:px-4 text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  <span>ปิดหน้าต่าง</span>
                </button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
