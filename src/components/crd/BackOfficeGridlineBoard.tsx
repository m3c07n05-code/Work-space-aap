import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns3,
  FolderTree,
  GitCommitHorizontal,
  Layers,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
  Table2,
  Terminal,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  BACKOFFICE_STATUS_META,
  BACKOFFICE_STATUS_ORDER,
  FIXED_CRD_CYCLE_DAYS,
  PRIORITY_BADGE_CLASS,
  buildBackOfficeGridlineDataset,
  isTaskDueSoon,
  type BackOfficeFilterMode,
  type BackOfficeTaskItem,
  type BackOfficeTaskStatus,
  type GridlineViewMode,
} from '@/lib/backoffice-gridline-data';

const STORAGE_KEY = 'crd.backoffice.gridline.overrides.v1';

const VIEW_TABS: Array<{
  id: GridlineViewMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'table', label: 'ตาราง (Table)', icon: Table2 },
  { id: 'kanban', label: 'คัมบัง (Kanban)', icon: Columns3 },
  { id: 'calendar', label: 'ปฏิทินรอบงาน (Calendar)', icon: CalendarDays },
  { id: 'timeline', label: 'ไทม์ไลน์ (Timeline)', icon: GitCommitHorizontal },
];

const CALENDAR_MONTH_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '2026-12', label: 'ธ.ค. 2569 (2026-12)' },
  { value: '2027-01', label: 'ม.ค. 2570 (2027-01)' },
];

const WEEKDAY_HEADERS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function readSessionOverrides(): Record<string, BackOfficeTaskStatus> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, BackOfficeTaskStatus> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && BACKOFFICE_STATUS_ORDER.includes(v as BackOfficeTaskStatus)) {
        clean[k] = v as BackOfficeTaskStatus;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function writeSessionOverrides(next: Record<string, BackOfficeTaskStatus>): void {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(next).length === 0) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage restriction
  }
}

function formatThaiIsoShort(isoDate: string): string {
  const [, mStr, dStr] = isoDate.split('-');
  const monthNames = [
    '',
    'ม.ค.',
    'ก.พ.',
    'มี.ค.',
    'เม.ย.',
    'พ.ค.',
    'มิ.ย.',
    'ก.ค.',
    'ส.ค.',
    'ก.ย.',
    'ต.ค.',
    'พ.ย.',
    'ธ.ค.',
  ];
  return `${Number(dStr)} ${monthNames[Number(mStr)] ?? mStr}`;
}

function getGroupBarColor(groupId: string): string {
  switch (groupId) {
    case 'track-core-spine':
      return 'bg-indigo-500';
    case 'track-print-followup':
      return 'bg-sky-500';
    case 'track-deferral-offsystem':
      return 'bg-amber-500';
    default:
      return 'bg-emerald-500';
  }
}

export default function BackOfficeGridlineBoard(): React.ReactElement {
  const [viewMode, setViewMode] = useState<GridlineViewMode>('table');
  const [filterMode, setFilterMode] = useState<BackOfficeFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [reportMonth, setReportMonth] = useState<string>('2026-12');
  const [overrides, setOverrides] = useState<Record<string, BackOfficeTaskStatus>>(() =>
    readSessionOverrides()
  );
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const dataset = useMemo(
    () => buildBackOfficeGridlineDataset(reportMonth, overrides),
    [reportMonth, overrides]
  );

  const selectedItem = useMemo(
    () => dataset.items.find((item) => item.id === selectedItemId) ?? null,
    [dataset.items, selectedItemId]
  );

  useEffect(() => {
    if (!selectedItemId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItemId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItemId]);

  const setItemStatus = useCallback((item: BackOfficeTaskItem, nextStatus: BackOfficeTaskStatus) => {
    setOverrides((prev) => {
      const updated = { ...prev };
      if (nextStatus === item.defaultStatus) {
        delete updated[item.id];
      } else {
        updated[item.id] = nextStatus;
      }
      writeSessionOverrides(updated);
      return updated;
    });
  }, []);

  const cycleItemStatus = useCallback(
    (item: BackOfficeTaskItem) => {
      const next = BACKOFFICE_STATUS_META[item.status].next;
      setItemStatus(item, next);
    },
    [setItemStatus]
  );

  const handleResetAll = useCallback(() => {
    setOverrides({});
    writeSessionOverrides({});
    setFilterMode('all');
    setSearchQuery('');
  }, []);

  const toggleGroup = useCallback((groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  }, []);

  const matchesFilter = useCallback(
    (item: BackOfficeTaskItem): boolean => {
      if (filterMode === 'pending' && item.status === 'done') return false;
      if (filterMode === 'due_soon' && !(item.status !== 'done' && isTaskDueSoon(item))) {
        return false;
      }
      if (filterMode === 'done' && item.status !== 'done') return false;

      const q = deferredSearch.trim().toLowerCase();
      if (!q) return true;
      const haystack = `${item.title} ${item.workCode} ${item.sourceLabel} ${item.runnerScript} ${item.cutoffLabel} ${item.nextStep}`.toLowerCase();
      return haystack.includes(q);
    },
    [filterMode, deferredSearch]
  );

  const filteredItems = useMemo(
    () => dataset.items.filter(matchesFilter),
    [dataset.items, matchesFilter]
  );

  const filteredGroups = useMemo(
    () =>
      dataset.groups
        .map((group) => ({
          ...group,
          items: group.items.filter(matchesFilter),
        }))
        .filter((group) => group.items.length > 0),
    [dataset.groups, matchesFilter]
  );

  const hasOverridesOrFilter =
    Object.keys(overrides).length > 0 || filterMode !== 'all' || searchQuery.trim().length > 0;

  const leadingEmptyDays = dataset.calendarCells[0]?.weekdayIndex ?? 0;

  return (
    <section
      id="crd-backoffice-gridline-board"
      className="bento-card p-4 sm:p-6 lg:p-7 space-y-5 min-w-0"
      aria-label="กระดานควบคุมงานหลังบ้าน 4 มุมมอง"
    >
      {/* 1. Header & Real Snapshot Strip */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-700/70 min-w-0">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-semibold shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Zero-PII Snapshot</span>
            </span>
            <span className="text-xs font-mono text-muted-foreground tabular-nums">
              Manifest {dataset.manifestUpdatedAt.slice(0, 10)} · Snapshot {dataset.snapshotUpdatedAt}
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
            กระดานควบคุมงานหลังบ้าน 4 มุมมอง (Gridline Control Board)
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            เชื่อมข้อมูลจริงจาก <span className="font-mono">workLockManifest</span>,{' '}
            <span className="font-mono">crdSystemSnapshot</span> และ BOT Cutoff — กดป้ายสถานะเพื่อทดสอบลำดับงาน หรือแตะแถว/การ์ดเพื่อเปิดรายละเอียด
          </p>
        </div>

        {/* Real Metrics Strip (4 Compact Telemetry Chips) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 min-w-0">
          <div className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/70 px-3.5 py-2.5 min-w-0">
            <div className="text-[11px] font-medium text-muted-foreground truncate">ล็อกแล้ว (Manifest)</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {dataset.summary.lockedBlocksCount}/{dataset.summary.totalManifestBlocks}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/70 px-3.5 py-2.5 min-w-0">
            <div className="text-[11px] font-medium text-muted-foreground truncate">WORK 1 ฐานสะสม</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
              {dataset.summary.work1Members} ราย
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/70 px-3.5 py-2.5 min-w-0">
            <div className="text-[11px] font-medium text-muted-foreground truncate">ศปง. (10 สาขา)</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300">
              {dataset.summary.branchFilesTotal} ไฟล์
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/70 px-3.5 py-2.5 min-w-0">
            <div className="text-[11px] font-medium text-muted-foreground truncate">S4 2026 Write-Gate</div>
            <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
              {dataset.summary.station4Files.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* 2. 4-View Switcher + Filter Pills + Search + Reset */}
      <div className="space-y-3 min-w-0">
        <div
          data-gridline-view-switcher
          role="tablist"
          aria-label="มุมมองกระดานควบคุมงานหลังบ้าน"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/85 border border-slate-200/85 dark:border-slate-800 min-w-0"
        >
          {VIEW_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                id={`gridline-view-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(tab.id)}
                className={`min-h-[44px] px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer min-w-0 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-[0_6px_16px_-4px_rgba(79,70,229,0.5)]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 min-w-0">
          <div data-gridline-filter className="flex flex-wrap items-center gap-1.5 min-w-0">
            {(
              [
                { id: 'all', label: `ทั้งหมด (${dataset.summary.totalItems})` },
                { id: 'pending', label: `ค้างทำ (${dataset.summary.pendingCount})` },
                { id: 'due_soon', label: `ใกล้กำหนด (${dataset.summary.dueSoonCount})` },
                { id: 'done', label: `เสร็จแล้ว (${dataset.summary.doneCount})` },
              ] as Array<{ id: BackOfficeFilterMode; label: string }>
            ).map((pill) => {
              const active = filterMode === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  data-filter-id={pill.id}
                  onClick={() => setFilterMode(pill.id)}
                  className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white/85 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
            <div className="relative flex-1 sm:w-64 min-w-0">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="ค้นหางานหลังบ้าน"
                placeholder="ค้นหาสายงาน / สคริปต์ / โฟลเดอร์..."
                className="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 py-1.5 rounded-full text-xs sm:text-sm bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/45"
              />
            </div>

            <button
              type="button"
              data-gridline-reset
              onClick={handleResetAll}
              disabled={!hasOverridesOrFilter}
              className="crd-btn-secondary !min-h-[44px] sm:!min-h-[38px] sm:!h-[38px] !px-3.5 text-xs font-semibold shrink-0 disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>รีเซ็ตกลับค่า Snapshot</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Active View Rendering */}
      {viewMode === 'table' && (
        <div data-gridline-panel="table" className="space-y-4 min-w-0">
          {filteredGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-muted-foreground">
              ไม่พบรายการงานหลังบ้านที่ตรงกับตัวกรองปัจจุบัน
            </div>
          ) : (
            filteredGroups.map((group) => {
              const isCollapsed = Boolean(collapsedGroups[group.id]);
              const groupDone = group.items.filter((i) => i.status === 'done').length;
              const groupTotal = group.items.length;

              return (
                <div
                  key={group.id}
                  data-gridline-group={group.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/80 dark:bg-slate-950/55 overflow-hidden min-w-0"
                >
                  {/* Group Header with Left Color Accent Indicator */}
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={!isCollapsed}
                    className="w-full min-h-[44px] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/85 dark:bg-slate-900/65 hover:bg-slate-100/80 dark:hover:bg-slate-800/75 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-7 rounded-full shrink-0 ${getGroupBarColor(group.id)}`}
                      />
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                          {group.title}
                        </div>
                        <div className="text-[11px] sm:text-xs text-muted-foreground truncate">
                          {group.subtitle}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full border text-xs font-mono font-bold tabular-nums shrink-0 ${group.badgeClass}`}
                    >
                      {groupDone}/{groupTotal} เสร็จแล้ว
                    </span>
                  </button>

                  {!isCollapsed && (
                    <>
                      <div className="overflow-x-auto min-w-0">
                        <table className="w-full min-w-[760px] text-left border-collapse">
                          <thead>
                            <tr className="border-y border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                              <th className="py-2.5 px-4">รายการงานหลังบ้าน</th>
                              <th className="py-2.5 px-3">สายงาน</th>
                              <th className="py-2.5 px-3">สถานะ</th>
                              <th className="py-2.5 px-3">ความสำคัญ</th>
                              <th className="py-2.5 px-3">รอบกำหนด</th>
                              <th className="py-2.5 px-4">แหล่งข้อมูลจริง</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-xs sm:text-sm">
                            {group.items.map((item) => {
                              const statusMeta = BACKOFFICE_STATUS_META[item.status];
                              const isOverridden = Boolean(overrides[item.id]);
                              return (
                                <tr
                                  key={item.id}
                                  data-gridline-row={item.id}
                                  onClick={() => setSelectedItemId(item.id)}
                                  className="hover:bg-indigo-50/55 dark:hover:bg-indigo-950/30 transition-colors cursor-pointer"
                                >
                                  <td className="py-3 px-4 align-top">
                                    <div className="font-semibold text-slate-900 dark:text-white leading-snug">
                                      {item.title}
                                    </div>
                                    <div className="text-[11px] font-mono text-muted-foreground mt-0.5 truncate max-w-xs">
                                      {item.runnerScript}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 align-top whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                                      {item.workCode} · {item.progressPct}%
                                    </span>
                                    <div className="text-[10px] font-mono text-muted-foreground mt-1">
                                      {item.lockStatus}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 align-top whitespace-nowrap">
                                    <button
                                      type="button"
                                      data-status-pill={item.id}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        cycleItemStatus(item);
                                      }}
                                      title="คลิกเพื่อสลับสถานะในเซสชันนี้"
                                      className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 ${statusMeta.badgeClass}`}
                                    >
                                      <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
                                      <span>{statusMeta.label}</span>
                                      {isOverridden && (
                                        <span className="text-[10px] opacity-75 font-mono">*</span>
                                      )}
                                    </button>
                                  </td>
                                  <td className="py-3 px-3 align-top whitespace-nowrap">
                                    <span
                                      className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${PRIORITY_BADGE_CLASS[item.priority]}`}
                                    >
                                      {item.priority}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 align-top whitespace-nowrap text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                                    {item.cutoffLabel}
                                  </td>
                                  <td className="py-3 px-4 align-top text-xs text-slate-700 dark:text-slate-300 max-w-xs">
                                    <span className="line-clamp-2">{item.sourceLabel}</span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Group Footer Summary + Compact Status Distribution Bar */}
                      <div className="px-4 py-2.5 bg-slate-50/75 dark:bg-slate-900/50 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                          สรุปหมวด: {groupDone}/{groupTotal} เสร็จแล้ว
                        </span>
                        <div
                          className="h-2.5 w-full sm:w-56 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden flex"
                          aria-label="สัดส่วนสถานะในกลุ่ม"
                        >
                          {BACKOFFICE_STATUS_ORDER.map((st) => {
                            const count = group.items.filter((i) => i.status === st).length;
                            if (count === 0) return null;
                            const pct = (count / groupTotal) * 100;
                            return (
                              <div
                                key={st}
                                style={{ width: `${pct}%` }}
                                title={`${BACKOFFICE_STATUS_META[st].label}: ${count}`}
                                className={BACKOFFICE_STATUS_META[st].barClass}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {viewMode === 'kanban' && (
        <div data-gridline-panel="kanban" className="overflow-x-auto pb-2 min-w-0">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3 min-w-0">
            {BACKOFFICE_STATUS_ORDER.map((statusKey) => {
              const meta = BACKOFFICE_STATUS_META[statusKey];
              const colItems = filteredItems.filter((item) => item.status === statusKey);
              return (
                <div
                  key={statusKey}
                  data-kanban-col={statusKey}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/85 dark:bg-slate-900/55 p-3 space-y-2.5 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${meta.badgeClass}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-xs font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300">
                      {colItems.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 min-w-0">
                    {colItems.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300/80 dark:border-slate-700 py-5 px-3 text-center text-[11px] text-muted-foreground">
                        ไม่มีรายการในสถานะนี้
                      </div>
                    ) : (
                      colItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          data-kanban-card={item.id}
                          onClick={() => setSelectedItemId(item.id)}
                          className="w-full min-h-[44px] text-left rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white/92 dark:bg-slate-950/75 p-3 space-y-2 hover:border-indigo-400 hover:shadow-sm transition-all cursor-pointer min-w-0"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                              {item.workCode}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${PRIORITY_BADGE_CLASS[item.priority]}`}
                            >
                              {item.priority}
                            </span>
                          </div>
                          <div className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {item.title}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                            <Clock className="h-3 w-3 shrink-0 text-amber-600" />
                            <span className="truncate">{item.cutoffLabel}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {item.sourceLabel}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'calendar' && (
        <div data-gridline-panel="calendar" className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/85 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/60 p-3.5 sm:p-4">
            <div className="space-y-0.5 min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                ปฏิทินรอบตัดยอดคงที่ CRD (คำนวณเลื่อนวันหยุด ธปท. 2569–2570 อัตโนมัติ)
              </div>
              <div className="text-xs text-muted-foreground">
                แสดงรอบวันที่ 5, 7, 19, 20, 21 พร้อมวันทำงานจริงหลัง SHIFT_BACKWARD จาก <span className="font-mono">cutoffCalculator.ts</span>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <span>รอบเดือน:</span>
              <select
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                aria-label="เลือกรอบเดือนปฏิทิน"
                className="min-h-[44px] sm:min-h-[38px] rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                {CALENDAR_MONTH_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Fixed Monthly Cycle Date Schedule Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3 min-w-0">
            {dataset.cutoffSchedules.map((sched) => {
              const shifted = sched.calculation.shiftedDays > 0;
              return (
                <div
                  key={sched.day}
                  data-cutoff-day={sched.day}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-slate-950/65 p-3.5 space-y-2.5 min-w-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-xs font-mono font-bold tabular-nums">
                      วันที่ {sched.day}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                        shifted
                          ? 'bg-amber-500/12 text-amber-800 border-amber-500/35 dark:text-amber-300'
                          : 'bg-emerald-500/12 text-emerald-800 border-emerald-500/35 dark:text-emerald-300'
                      }`}
                    >
                      {shifted
                        ? `เลื่อนเป็น ${formatThaiIsoShort(sched.calculation.cutoffDate)}`
                        : `ตรงวัน ${formatThaiIsoShort(sched.calculation.cutoffDate)}`}
                    </span>
                  </div>

                  <div>
                    <div className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug">
                      {sched.title}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                      {sched.description}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                    {sched.tasks.map((task) => {
                      const stMeta = BACKOFFICE_STATUS_META[task.status];
                      return (
                        <button
                          key={`${sched.day}-${task.id}`}
                          type="button"
                          onClick={() => setSelectedItemId(task.id)}
                          className="w-full min-h-[44px] sm:min-h-[36px] text-left rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 hover:border-indigo-400 px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <span className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                            {task.workCode}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${stMeta.badgeClass}`}
                          >
                            {stMeta.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 7-Column Month Grid Highlighting Fixed Cycle Dates & BOT Shifts */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/80 dark:bg-slate-950/60 p-3.5 sm:p-4 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 dark:text-white">
                ผังวันที่ประจำเดือน {reportMonth}
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> วันกำหนดรอบ (5/7/19/20/21)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> วันทำงานจริง (BOT Adjusted)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> วันหยุด/เสาร์-อาทิตย์
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
              {WEEKDAY_HEADERS.map((wd) => (
                <div
                  key={wd}
                  className="py-1 text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400"
                >
                  {wd}
                </div>
              ))}

              {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-11 sm:h-14 rounded-xl bg-slate-50/40 dark:bg-slate-900/20" />
              ))}

              {dataset.calendarCells.map((cell) => {
                const isFixed = cell.fixedCycleDays.length > 0;
                const isAdjusted = cell.adjustedCutoffDays.length > 0;
                const isHoliday = cell.nonBusinessReason !== null;
                return (
                  <div
                    key={cell.isoDate}
                    className={`h-11 sm:h-14 rounded-xl border p-1 flex flex-col items-center justify-center gap-0.5 tabular-nums ${
                      isFixed
                        ? 'border-indigo-500 bg-indigo-50/85 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 font-bold'
                        : isAdjusted
                        ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold'
                        : isHoliday
                        ? 'border-amber-200/80 bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300'
                        : 'border-slate-200/75 dark:border-slate-800 bg-white/75 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="text-[11px] sm:text-xs font-mono leading-none">
                      {cell.dayOfMonth}
                    </span>
                    {isAdjusted && (
                      <span className="text-[9px] leading-none font-mono text-emerald-700 dark:text-emerald-300 truncate max-w-full">
                        ตัด{cell.adjustedCutoffDays.join('/')}
                      </span>
                    )}
                    {!isAdjusted && isFixed && (
                      <span className="text-[9px] leading-none font-mono text-indigo-700 dark:text-indigo-300">
                        รอบ
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unscheduled Tray */}
          <div
            data-unscheduled-tray
            className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/75 dark:bg-slate-900/45 p-3.5 sm:p-4 space-y-2.5 min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                ไม่มีวันกำหนดตายตัว ({dataset.unscheduledTasks.length} งาน)
              </span>
              <span className="text-[11px] text-muted-foreground">
                ทำงานตามมติ / เฉพาะรอบ / เฝ้าระวังระบบ
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {dataset.unscheduledTasks.map((task) => {
                const stMeta = BACKOFFICE_STATUS_META[task.status];
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedItemId(task.id)}
                    className="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/90 dark:bg-slate-950/70 hover:border-indigo-400 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                      {task.workCode}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                      {task.cutoffLabel}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] ${stMeta.badgeClass}`}>
                      {stMeta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'timeline' && (
        <div data-gridline-panel="timeline" className="space-y-4 min-w-0">
          {/* Responsive Horizontal Cutoff Progress Track with Today Marker */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-slate-950/60 p-4 space-y-3 overflow-x-auto min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold">
                  วันนี้ · รอบ {dataset.reportMonth}
                </span>
                <span className="text-xs font-mono text-muted-foreground tabular-nums">
                  S4 ล่าสุด {dataset.summary.station4Latest} · W1 {dataset.summary.work1Resolved}/{dataset.summary.work1Members} มติ
                </span>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                ลำดับงานถูกล็อก 100% ตาม Canonical Pipeline
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 min-w-[540px] pt-1">
              {FIXED_CRD_CYCLE_DAYS.map((day, idx) => {
                const sched = dataset.cutoffSchedules.find((s) => s.day === day);
                const isTodayWindow = day === 19 || day === 20;
                return (
                  <div
                    key={day}
                    className={`rounded-xl border p-2.5 space-y-1 ${
                      isTodayWindow
                        ? 'border-indigo-500 bg-indigo-50/75 dark:bg-indigo-950/45'
                        : 'border-slate-200/85 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">
                        จังหวะ {idx + 1} · วันที่ {day}
                      </span>
                      {day === 19 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-bold">
                          วันนี้
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      จริง: {sched ? formatThaiIsoShort(sched.calculation.cutoffDate) : '-'}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {sched?.tasks.map((t) => t.workCode).join(' · ') || '-'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Locked Back-End Handoff Pipelines */}
          <div className="space-y-3 min-w-0">
            {dataset.pipelines.map((pipe) => (
              <div
                key={pipe.id}
                data-timeline-pipe={pipe.id}
                className={`rounded-2xl border p-4 space-y-3 min-w-0 ${pipe.toneClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                        {pipe.flowTitle}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700 text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                        {pipe.workChain}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                    <span className="px-2.5 py-1 rounded-full bg-white/80 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      {pipe.cutoffTag}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700 font-bold text-slate-900 dark:text-white tabular-nums">
                      {pipe.statusBadge}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1 min-w-0">
                  <div className="flex items-stretch gap-2 min-w-max">
                    {pipe.nodes.map((node, nodeIdx) => (
                      <React.Fragment key={`${pipe.id}-${node.itemId}-${nodeIdx}`}>
                        <button
                          type="button"
                          onClick={() => setSelectedItemId(node.itemId)}
                          className="min-h-[44px] w-48 sm:w-56 rounded-xl border border-white/90 dark:border-slate-700 bg-white/90 dark:bg-slate-950/80 hover:border-indigo-500 p-3 text-left flex flex-col justify-between gap-1.5 cursor-pointer transition-all shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">
                              {node.code}
                            </span>
                            <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400">
                              {node.lockStatus}
                            </span>
                          </div>
                          <div className="font-semibold text-xs text-slate-900 dark:text-white leading-snug">
                            {node.label}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 tabular-nums">
                            {node.metric}
                          </div>
                        </button>
                        {nodeIdx < pipe.nodes.length - 1 && (
                          <div className="flex items-center justify-center px-1 text-slate-400">
                            <ArrowRight className="h-4 w-4 shrink-0" />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Right-Side Item Detail Drawer */}
      <Sheet
        open={selectedItem !== null}
        onOpenChange={(open: boolean) => !open && setSelectedItemId(null)}
      >
        <SheetContent className="bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl p-0 overflow-hidden">
          {selectedItem && (
            <div className="flex flex-col h-full min-h-0" data-gridline-drawer={selectedItem.id}>
              <div className="p-5 sm:p-6 pr-12 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70">
                <SheetHeader className="">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-mono font-bold">
                      {selectedItem.workCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono font-semibold">
                      {selectedItem.lockStatus} · {selectedItem.progressPct}%
                    </span>
                  </div>
                  <SheetTitle className="text-base sm:text-lg font-display font-bold leading-snug">
                    {selectedItem.title}
                  </SheetTitle>
                  <SheetDescription className="text-xs font-mono">
                    {selectedItem.cutoffLabel}
                  </SheetDescription>
                </SheetHeader>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                {/* Interactive Status Switcher */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    เปลี่ยนสถานะงานหลังบ้าน (จำลองใน Session นี้)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {BACKOFFICE_STATUS_ORDER.map((stKey) => {
                      const stMeta = BACKOFFICE_STATUS_META[stKey];
                      const active = selectedItem.status === stKey;
                      return (
                        <button
                          key={stKey}
                          type="button"
                          onClick={() => setItemStatus(selectedItem, stKey)}
                          className={`min-h-[38px] px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                            active
                              ? `${stMeta.badgeClass} ring-2 ring-indigo-500/35`
                              : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${stMeta.dotClass}`} />
                          <span>{stMeta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Real Snapshot Metrics Grid */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-indigo-600" />
                    <span>ตัวเลขจริงจาก Snapshot & Manifest</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedItem.snapshotMetrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-slate-200/85 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 p-3 space-y-0.5"
                      >
                        <div className="text-[11px] text-muted-foreground">{m.label}</div>
                        <div className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums break-words">
                          {m.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Handoff & Next Step */}
                <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/55 dark:bg-indigo-950/30 p-3.5 space-y-2">
                  <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>สายงานส่งต่อ (Locked Handoff)</span>
                  </div>
                  <div className="text-xs font-mono text-indigo-800 dark:text-indigo-300">
                    {selectedItem.handoffFlow}
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 pt-1 border-t border-indigo-200/60 dark:border-indigo-800/40">
                    <strong>ขั้นถัดไป:</strong> {selectedItem.nextStep}
                  </div>
                </div>

                {/* Paths & Runner Info */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5 text-slate-600" />
                    <span>สคริปต์และจุดพักตรวจ</span>
                  </div>
                  <div className="rounded-xl border border-slate-200/85 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 p-3 space-y-2 text-xs">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-muted-foreground">Runner / Script</div>
                      <div className="font-mono text-slate-900 dark:text-slate-100 break-all">
                        {selectedItem.runnerScript}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                        <FolderTree className="h-3 w-3" /> จุดพักตรวจ (Staging / Hub)
                      </div>
                      <div className="font-mono text-slate-800 dark:text-slate-200 break-all">
                        {selectedItem.stagingFolder}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                        <Lock className="h-3 w-3" /> ปลายทาง 2026 (Write-Gate)
                      </div>
                      <div className="font-mono text-slate-800 dark:text-slate-200 break-all">
                        {selectedItem.target2026Folder}
                      </div>
                    </div>
                  </div>
                </div>

                {selectedItem.runPaths && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      ช่องทางรันงาน (Run Paths A / B1 / B2 / C)
                    </div>
                    <div className="rounded-xl border border-slate-200/85 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 p-3 space-y-1.5 text-[11px] font-mono">
                      {Object.entries(selectedItem.runPaths).map(([k, v]) => (
                        <div key={k} className="break-all">
                          <span className="font-bold text-indigo-700 dark:text-indigo-300">{k}:</span>{' '}
                          <span className="text-slate-700 dark:text-slate-300">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                  {selectedItem.zeroPiiNote}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
