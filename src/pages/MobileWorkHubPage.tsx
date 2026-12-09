import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  FolderCheck,
  FolderLock,
  Layers,
  LayoutGrid,
  ListChecks,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Terminal,
} from 'lucide-react';
import snapshotRaw from '@/data/crdSystemSnapshot.json';
import liveStatusRaw from '@/data/work1LiveStatus.json';
import lockManifestRaw from '@/data/workLockManifest.json';

interface StationItem {
  id: string;
  label: string;
  folder: string;
  mode: string;
  files: number;
  latest: string;
}

interface FinishGroup {
  id: string;
  pipeline: 'p1' | 'p2' | 'p3';
  title: string;
  works: string;
  files: number;
  staging_files: number;
  latest: string;
  target_2026: string;
}

interface WorkSpecItem {
  id: string;
  pipeline: 'p1' | 'p2' | 'p3';
  name: string;
  status: string;
  progress: number;
  script: string;
  staging: string;
  staging_files: number;
  target_2026: string;
  target_files: number;
  latest: string;
}

interface SystemSnapshot {
  updated_at: string;
  zero_pii: boolean;
  stations: StationItem[];
  finish_groups: FinishGroup[];
  works: WorkSpecItem[];
}

interface BranchRow {
  row_id: string;
  branch: string;
  total_files: number;
  w1_files: number;
  status: string;
}

interface Work1LiveStatus {
  report_month: string;
  agenda_441: number;
  agenda_442: number;
  total_cases: number;
  branch_files_total: number;
  branches_with_w1: number;
  missing_branches: string[];
  branches: BranchRow[];
}

type DockView = 'overview' | 'works' | 'branches';
type PipelineFilter = 'all' | 'p1' | 'p2' | 'p3';
type BranchFilter = 'all' | 'w1' | 'missing';

const LIVE_RUNNER_URL = 'http://100.124.240.34:2223/';

const SNIPPETS = [
  { cmd: 'w1', label: 'เช็กยอด WORK 1 + 10 สาขา' },
  { cmd: 'w1build', label: 'สร้างร่างขึ้นแม่แบบ (#00)' },
  { cmd: 'w1sync', label: 'ส่งออก PDF + ซิงก์เว็บ' },
  { cmd: 'status', label: 'เช็กสถานะ CMS-2' },
];

export default function MobileWorkHubPage(): React.ReactElement {
  const snap = snapshotRaw as SystemSnapshot;
  const w1 = liveStatusRaw as Work1LiveStatus;
  const policy = (lockManifestRaw as { policy: { canonical_review_hub: string; data_grain_rule: string } }).policy;

  const [dark, setDark] = useState(false);
  const [view, setView] = useState<DockView>('overview');
  const [pipeline, setPipeline] = useState<PipelineFilter>('all');
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');
  const [branchSearch, setBranchSearch] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);

  const s4Total = snap.stations.find((s) => s.id === 'S4')?.files ?? 0;
  const s3Total = snap.stations.find((s) => s.id === 'S3')?.files ?? 0;
  const missingCount = w1.missing_branches.length;

  // Overall system automation readiness across active WORK 1-9 (excluding ON_HOLD)
  const activeWorks = useMemo(() => snap.works.filter((w) => w.status !== 'ON_HOLD'), [snap.works]);
  const readinessScore = useMemo(() => {
    if (!activeWorks.length) return 0;
    const avg = activeWorks.reduce((sum, item) => sum + item.progress, 0) / activeWorks.length;
    return Math.round(avg);
  }, [activeWorks]);

  const lockedCount = useMemo(
    () => snap.works.filter((w) => w.status === 'LOCKED').length,
    [snap.works]
  );

  const filteredWorks = useMemo(() => {
    if (pipeline === 'all') return snap.works;
    return snap.works.filter((w) => w.pipeline === pipeline);
  }, [snap.works, pipeline]);

  const filteredBranches = useMemo(() => {
    return w1.branches.filter((b) => {
      if (branchFilter === 'w1' && b.w1_files === 0) return false;
      if (branchFilter === 'missing' && b.status !== 'MISSING') return false;
      if (branchSearch.trim() && !b.branch.toLowerCase().includes(branchSearch.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [w1.branches, branchFilter, branchSearch]);

  const handleCopy = (cmd: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(cmd).catch(() => {});
    }
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd((prev) => (prev === cmd ? null : prev)), 1500);
  };

  // Semicircle gauge SVG math
  const arcRadius = 84;
  const arcCircumference = Math.PI * arcRadius;
  const arcOffset = arcCircumference * (1 - readinessScore / 100);

  // Layer 1 (Content) vs Layer 2 (Liquid Glass Control Chrome)
  const pageBg = dark ? 'bg-[#0B0D12] text-slate-100' : 'bg-[#F4F7FB] text-slate-900';
  const cardSurface = dark
    ? 'bg-[#141821] border-slate-800 text-slate-100'
    : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-[0_2px_10px_rgba(15,23,42,0.04)]';
  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const glassChrome = dark
    ? 'bg-[#141821]/85 border-slate-700/70 backdrop-blur-md'
    : 'bg-white/80 border-slate-200/80 backdrop-blur-md shadow-[0_8px_28px_rgba(15,23,42,0.08)]';

  const statusBadgeClass = (st: string) => {
    if (st === 'LOCKED') return 'bg-emerald-700 text-white';
    if (st === 'AUTO_SYNC' || st === 'IN_PROGRESS') return 'bg-sky-700 text-white';
    if (st === 'ON_HOLD') return dark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-800';
    return 'bg-amber-100 text-amber-900';
  };

  return (
    <div className={`min-h-[100dvh] w-full overflow-x-hidden transition-colors duration-200 ${pageBg}`}>
      {/* Layer 2: Sticky Liquid Glass Top Bar */}
      <header className={`sticky top-0 z-30 border-b ${glassChrome}`}>
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold tracking-tight text-white dark:bg-white dark:text-slate-900">
              CRD
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">CRD 2026 HUB</div>
              <div className={`text-[11px] font-medium ${mutedText}`}>
                4 สถานี OneDrive • Zero-PII
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                dark
                  ? 'border-emerald-800 bg-emerald-950/70 text-emerald-300'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              {s4Total.toLocaleString()} ไฟล์
            </span>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold ${
                dark
                  ? 'border-slate-700 bg-slate-800 text-slate-100'
                  : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              NY
            </div>
          </div>
        </div>
      </header>

      {/* Layer 1: Clean Content Canvas */}
      <main className="mx-auto max-w-2xl px-4 pt-5 pb-32">
        {/* Page Heading */}
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {view === 'overview' && 'ภาพรวมจุดจบงาน 2026'}
              {view === 'works' && 'สายงาน #00 → 2026'}
              {view === 'branches' && '10 สาขา (WORK 1)'}
            </h1>
            <p className={`mt-0.5 text-xs ${mutedText}`}>
              สแกนสด CMS-2 • {snap.updated_at}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
              dark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            #00 รอตรวจ {s3Total}
          </span>
        </div>

        {/* 4-Pill Pipeline Switcher */}
        <div
          className={`mb-3 grid grid-cols-4 rounded-full p-1 text-[11px] font-semibold ${
            dark ? 'bg-slate-900 border border-slate-800' : 'bg-slate-200/75'
          }`}
        >
          {(
            [
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'p1', label: 'W1–3' },
              { id: 'p2', label: 'W4 & 9' },
              { id: 'p3', label: 'W6–8' },
            ] as const
          ).map((tab) => {
            const active = pipeline === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPipeline(tab.id);
                  if (view === 'branches') setView('works');
                }}
                className={`min-h-[34px] rounded-full px-2 py-1.5 transition ${
                  active
                    ? dark
                      ? 'bg-slate-100 text-slate-900 shadow-sm'
                      : 'bg-white text-slate-900 shadow-sm'
                    : mutedText
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 2 Primary Action Pills */}
        <div className="mb-5 grid grid-cols-2 gap-2.5">
          <a
            href={LIVE_RUNNER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-3.5 py-2.5 text-xs font-semibold transition active:scale-[0.98] ${
              dark
                ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                : 'border-slate-200 bg-white text-slate-900 shadow-sm hover:bg-slate-50'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>พรีวิว PDF (:2223)</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
          </a>

          <a
            href={`${LIVE_RUNNER_URL}download/kng_master.xlsx`}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-3.5 py-2.5 text-xs font-semibold transition active:scale-[0.98] ${
              dark
                ? 'border-emerald-700/60 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/60'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 shadow-sm hover:bg-emerald-100'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>รวมส่งพ้น (Drive S)</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
          </a>

          <Link
            to="/"
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>เปิดหน้า 3 กระดาน</span>
          </Link>
        </div>

        {/* ===================== VIEW 1: 2026 OVERVIEW ===================== */}
        {view === 'overview' && (
          <div className="space-y-4">
            {/* Corbel 2x2 KPI Grid: Real 2026 Finish-Line Groups */}
            <section className="grid grid-cols-2 gap-3">
              {snap.finish_groups.map((grp, idx) => {
                const isHero = idx === 0;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      setPipeline(grp.pipeline);
                      setView('works');
                    }}
                    className={`flex flex-col justify-between rounded-3xl p-4 text-left transition active:scale-[0.98] ${
                      isHero
                        ? dark
                          ? 'bg-slate-100 text-slate-900'
                          : 'bg-slate-900 text-white shadow-[0_8px_24px_rgba(15,23,42,0.16)]'
                        : `border ${cardSurface}`
                    }`}
                  >
                    <div className={`text-xs font-semibold leading-snug ${isHero ? 'opacity-85' : mutedText}`}>
                      {grp.title}
                    </div>
                    <div className="my-2.5">
                      <div className="text-3xl font-bold tracking-tight tabular-nums">
                        {grp.files.toLocaleString()}
                      </div>
                      <span
                        className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isHero
                            ? 'bg-emerald-700 text-white'
                            : dark
                              ? 'bg-slate-800 text-slate-200'
                              : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {grp.works}
                      </span>
                    </div>
                    <div
                      className={`flex items-center justify-between border-t pt-2 text-[11px] font-medium ${
                        isHero
                          ? 'border-current/15 opacity-85'
                          : `${dark ? 'border-slate-800' : 'border-slate-100'} ${mutedText}`
                      }`}
                    >
                      <span>#00 รอตรวจ {grp.staging_files}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </div>
                  </button>
                );
              })}
            </section>

            {/* 4-Station OneDrive Pipeline Card */}
            <section className={`rounded-3xl border p-4 ${cardSurface}`}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold">เส้นทาง 4 สถานี OneDrive (Write-Gate)</h2>
                <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                  SFTP พร้อม
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {snap.stations.map((st, idx) => (
                  <div
                    key={st.id}
                    className={`rounded-2xl border p-3 ${
                      dark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200/80 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span>
                        {idx + 1}. {st.label}
                      </span>
                      <span className="tabular-nums">{st.files.toLocaleString()}</span>
                    </div>
                    <div className={`mt-1 truncate text-[11px] ${mutedText}`}>{st.folder}</div>
                    <div className={`mt-1 text-[10px] font-semibold ${st.id === 'S4' ? 'text-emerald-700 dark:text-emerald-400' : mutedText}`}>
                      {st.mode} • {st.latest}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Corbel Semicircular System Readiness Gauge */}
            <section className={`rounded-3xl border p-5 ${cardSurface}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold">ความพร้อมอัตโนมัติ WORK 1–9</h2>
                  <p className={`text-xs ${mutedText}`}>
                    ล็อกแล้ว {lockedCount} บล็อก • WORK 1 ธ.ค. {w1.total_cases} เคส (ขาด {missingCount} สาขา)
                  </p>
                </div>
                <span className="rounded-full bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white">
                  Zero-PII
                </span>
              </div>

              <div className="mt-4 flex flex-col items-center">
                <svg viewBox="0 0 200 112" className="w-52 max-w-full overflow-visible">
                  <path
                    d="M 16 100 A 84 84 0 0 1 184 100"
                    fill="none"
                    stroke={dark ? '#1E293B' : '#E2E8F0'}
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 16 100 A 84 84 0 0 1 184 100"
                    fill="none"
                    stroke={dark ? '#F8FAFC' : '#0F172A'}
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeDasharray={arcCircumference}
                    strokeDashoffset={arcOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="-mt-12 text-center">
                  <div className="text-4xl font-bold tracking-tight tabular-nums">{readinessScore}%</div>
                  <div className={`mt-1 text-xs font-medium ${mutedText}`}>
                    เปิดดูไฟล์จริงใน `#00` และ `2026` ผ่าน Secure ShellFish (SFTP :2222)
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ===================== VIEW 2: WORK 1-9 (#00 -> 2026) ===================== */}
        {view === 'works' && (
          <div className="space-y-3">
            {filteredWorks.map((item) => (
              <div key={item.id} className={`rounded-2xl border p-4 ${cardSurface}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold leading-snug">{item.name}</div>
                    <div className={`mt-1 truncate font-mono text-[11px] ${mutedText}`}>
                      สคริปต์: {item.script}
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(item.status)}`}>
                    {item.status}
                  </span>
                </div>

                {/* Flow: #00 Staging -> 2026 Finish-Line */}
                <div
                  className={`mt-3 flex flex-wrap items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] ${
                    dark ? 'bg-slate-900 text-slate-300' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="font-semibold">พักตรวจ #00:</span>
                  <span>
                    {item.staging} ({item.staging_files})
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 opacity-60" />
                  <span className="font-semibold">จบที่ 2026:</span>
                  <span>
                    {item.target_2026} ({item.target_files} ไฟล์ • {item.latest})
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className={`h-2 flex-1 overflow-hidden rounded-full ${dark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                    <div
                      className={`h-full rounded-full ${item.status === 'LOCKED' ? 'bg-emerald-700' : 'bg-slate-900 dark:bg-slate-200'}`}
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold tabular-nums">{item.progress}%</span>
                </div>
              </div>
            ))}

            {/* Collapsible Governance Policy */}
            <div className={`rounded-2xl border ${cardSurface}`}>
              <button
                type="button"
                onClick={() => setPolicyOpen((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-xs font-bold"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  กฎความปลอดภัย Zero-PII & Write-Gate Lock
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${policyOpen ? 'rotate-180' : ''}`} />
              </button>
              {policyOpen && (
                <div className={`space-y-2 border-t px-4 py-3 text-xs ${dark ? 'border-slate-800' : 'border-slate-100'} ${mutedText}`}>
                  <p>
                    <strong className={dark ? 'text-slate-200' : 'text-slate-800'}>จุดพักตรวจเดียว:</strong>{' '}
                    {policy.canonical_review_hub}
                  </p>
                  <p>
                    <strong className={dark ? 'text-slate-200' : 'text-slate-800'}>กฎแยกคีย์:</strong>{' '}
                    {policy.data_grain_rule}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== VIEW 3: 10 BRANCHES (WORK 1 SUB-VIEW) ===================== */}
        {view === 'branches' && (
          <div className="space-y-3">
            {/* WORK 1 Summary Strip */}
            <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs ${cardSurface}`}>
              <div>
                <div className="font-bold">รอบ {w1.report_month} • รวม {w1.total_cases} เคส</div>
                <div className={mutedText}>
                  วาระ 4.4.1 = {w1.agenda_441} • วาระ 4.4.2 = {w1.agenda_442} • พ้นฯ {w1.branches_with_w1}/10 สาขา
                </div>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-900">
                ขาด {missingCount}
              </span>
            </div>

            {/* Search & Filter */}
            <div className={`rounded-3xl border p-3 ${cardSurface}`}>
              <div className="relative mb-2.5">
                <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  value={branchSearch}
                  onChange={(e) => setBranchSearch(e.target.value)}
                  placeholder="ค้นหาชื่อสาขา..."
                  className={`w-full rounded-2xl border py-2.5 pl-9 pr-3 text-sm outline-none ${
                    dark
                      ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500'
                      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `ทั้งหมด (${w1.branches.length})` },
                    { id: 'w1', label: `มีไฟล์พ้นฯ (${w1.branches_with_w1})` },
                    { id: 'missing', label: `รอไฟล์ (${missingCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBranchFilter(f.id)}
                    className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition ${
                      branchFilter === f.id
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : dark
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Branch List */}
            <div className="space-y-2">
              {filteredBranches.map((b) => {
                const isMissing = b.status === 'MISSING';
                return (
                  <div
                    key={b.row_id}
                    className={`flex items-center justify-between rounded-2xl border p-3.5 ${cardSurface}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{b.branch}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isMissing ? 'bg-amber-100 text-amber-900' : 'bg-emerald-700 text-white'
                          }`}
                        >
                          {isMissing ? 'รอไฟล์' : 'ส่งแล้ว'}
                        </span>
                      </div>
                      <div className={`mt-1 text-xs tabular-nums ${mutedText}`}>
                        รวม {b.total_files} ไฟล์ • หมวด 05 พ้นสมาชิกภาพ: {b.w1_files} ไฟล์
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-lg font-bold">{b.total_files}</div>
                      <div className={`text-[10px] ${mutedText}`}>ไฟล์</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ShellFish / Terminal Snippets */}
            <section className={`rounded-3xl border p-4 ${cardSurface}`}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4" />
                  <h2 className="text-sm font-bold">คำสั่งลัด ShellFish (CMS-2)</h2>
                </div>
                <span className={`text-[11px] ${mutedText}`}>แตะเพื่อคัดลอก</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SNIPPETS.map((s) => (
                  <button
                    key={s.cmd}
                    type="button"
                    onClick={() => handleCopy(s.cmd)}
                    className={`flex min-h-[48px] items-center justify-between rounded-2xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                      dark
                        ? 'border-slate-800 bg-slate-900/80 hover:bg-slate-800'
                        : 'border-slate-200 bg-slate-50/80 hover:bg-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold">{s.cmd}</div>
                      <div className={`truncate text-[11px] ${mutedText}`}>{s.label}</div>
                    </div>
                    {copiedCmd === s.cmd ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <Copy className={`h-3.5 w-3.5 shrink-0 ${mutedText}`} />
                    )}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Layer 2: Floating Liquid Glass Capsule Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <div className={`flex items-center gap-1 rounded-full border p-1.5 ${glassChrome}`}>
          <button
            type="button"
            onClick={() => setView('overview')}
            className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
              view === 'overview'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : mutedText
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>ภาพรวม</span>
          </button>

          <button
            type="button"
            onClick={() => setView('works')}
            className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
              view === 'works'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : mutedText
            }`}
          >
            <FolderCheck className="h-4 w-4" />
            <span>สายงาน</span>
          </button>

          <button
            type="button"
            onClick={() => setView('branches')}
            className={`relative flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
              view === 'branches'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : mutedText
            }`}
          >
            <ListChecks className="h-4 w-4" />
            <span>10 สาขา</span>
            {missingCount > 0 && (
              <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                {missingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setBranchFilter('missing');
              setView('branches');
            }}
            aria-label="แจ้งเตือนสาขาขาดส่ง"
            className={`relative flex h-11 w-11 items-center justify-center rounded-full transition ${mutedText}`}
          >
            <Bell className="h-4 w-4" />
            {missingCount > 0 && (
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label="สลับโหมดสว่างหรือมืด"
            className={`flex h-11 w-11 items-center justify-center rounded-full transition ${mutedText}`}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </nav>
    </div>
  );
}
