import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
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
import liveStatusRaw from '@/data/work1LiveStatus.json';
import lockManifestRaw from '@/data/workLockManifest.json';

interface BranchRow {
  row_id: string;
  report_month: string;
  branch: string;
  cats: Record<string, number>;
  total_files: number;
  w1_files: number;
  status: string;
}

interface Work1LiveStatus {
  run_id: string;
  run_time: string;
  work_block: string;
  report_month: string;
  rebuild_status: string;
  agenda_441: number;
  agenda_442: number;
  total_cases: number;
  branch_files_total: number;
  branches_with_w1: number;
  missing_branches: string[];
  status_level: string;
  output_file_local: string;
  owner_note: string;
  branches: BranchRow[];
}

interface LockBlock {
  id: string;
  name: string;
  status: string;
  progress: number;
  runner?: string;
  output_hub?: string;
  schedule?: string;
}

interface LockManifest {
  schema_version: string;
  updated_at: string;
  policy: {
    zero_pii: boolean;
    zero_secrets: boolean;
    write_gate_locked_paths: string[];
    canonical_review_hub: string;
    data_grain_rule: string;
  };
  blocks: LockBlock[];
}

type DockView = 'dashboard' | 'branches' | 'works';
type ScopeTab = 'all' | 'w13' | 'w49';
type BranchFilter = 'all' | 'w1' | 'missing';

const LIVE_RUNNER_URL = 'http://100.124.240.34:2223/';

const SNIPPETS = [
  { cmd: 'w1', label: 'เช็กสถานะ WORK 1' },
  { cmd: 'w1build', label: 'สร้างร่าง Excel ใหม่' },
  { cmd: 'w1sync', label: 'ส่งออก PDF + อัปเดตเว็บ' },
  { cmd: 'status', label: 'เช็กสุขภาพ CMS-2' },
];

export default function MobileWorkHubPage(): React.ReactElement {
  const statusData = liveStatusRaw as Work1LiveStatus;
  const manifest = lockManifestRaw as LockManifest;

  const [dark, setDark] = useState(false);
  const [view, setView] = useState<DockView>('dashboard');
  const [scope, setScope] = useState<ScopeTab>('all');
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');
  const [branchSearch, setBranchSearch] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);

  const totalBranches = statusData.branches.length || 10;
  const submittedBranches = statusData.branches.filter((b) => b.status === 'OK').length;
  const missingCount = statusData.missing_branches.length;
  const lockedBlocks = manifest.blocks.filter((b) => b.status === 'LOCKED').length;
  const totalBlocks = manifest.blocks.length;

  // Overall operational readiness score (0–100)
  const readinessScore = useMemo(() => {
    const branchPart = (submittedBranches / Math.max(1, totalBranches)) * 50;
    const lockPart = (lockedBlocks / Math.max(1, totalBlocks)) * 50;
    return Math.round(branchPart + lockPart);
  }, [submittedBranches, totalBranches, lockedBlocks, totalBlocks]);

  const filteredBranches = useMemo(() => {
    return statusData.branches.filter((b) => {
      if (branchFilter === 'w1' && b.w1_files === 0) return false;
      if (branchFilter === 'missing' && b.status !== 'MISSING') return false;
      if (branchSearch.trim() && !b.branch.toLowerCase().includes(branchSearch.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [statusData.branches, branchFilter, branchSearch]);

  const filteredBlocks = useMemo(() => {
    if (scope === 'w13') {
      return manifest.blocks.filter((b) =>
        ['COORD_CENTER', 'WORK_1', 'WORK_2', 'WORK_3'].includes(b.id)
      );
    }
    if (scope === 'w49') {
      return manifest.blocks.filter(
        (b) => !['COORD_CENTER', 'WORK_1', 'WORK_2', 'WORK_3'].includes(b.id)
      );
    }
    return manifest.blocks;
  }, [manifest.blocks, scope]);

  const handleCopy = (cmd: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(cmd).catch(() => {});
    }
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd((prev) => (prev === cmd ? null : prev)), 1600);
  };

  // Semicircle SVG arc math (Corbel-inspired clean gauge)
  const arcRadius = 84;
  const arcCircumference = Math.PI * arcRadius;
  const arcOffset = arcCircumference * (1 - readinessScore / 100);

  // Layer 1 (Content) vs Layer 2 (Liquid Glass Chrome) classes
  const pageBg = dark ? 'bg-[#0B0D12] text-slate-100' : 'bg-[#F4F7FB] text-slate-900';
  const cardSurface = dark
    ? 'bg-[#141821] border-slate-800 text-slate-100'
    : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-[0_2px_10px_rgba(15,23,42,0.04)]';
  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const glassChrome = dark
    ? 'bg-[#141821]/85 border-slate-700/70 backdrop-blur-md'
    : 'bg-white/80 border-slate-200/80 backdrop-blur-md shadow-[0_8px_28px_rgba(15,23,42,0.08)]';

  return (
    <div className={`min-h-[100dvh] w-full overflow-x-hidden transition-colors duration-200 ${pageBg}`}>
      {/* Layer 2: Sticky Liquid Glass Top Bar */}
      <header className={`sticky top-0 z-30 border-b ${glassChrome}`}>
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold tracking-tight text-white shadow-sm dark:bg-white dark:text-slate-900">
              CRD
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">CRD WORK HUB</div>
              <div className={`text-[11px] font-medium ${mutedText}`}>
                Zero-PII • รอบ {statusData.report_month}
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
              {statusData.total_cases} เคส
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
        {/* Title Row */}
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {view === 'dashboard' && 'ภาพรวมระบบงาน'}
              {view === 'branches' && 'คิว 10 ศูนย์ประสานงาน'}
              {view === 'works' && 'ทะเบียนล็อก WORK 1–9'}
            </h1>
            <p className={`mt-0.5 text-xs ${mutedText}`}>
              อัปเดตล่าสุด {statusData.run_time} ({statusData.status_level})
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
              dark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            • {statusData.branch_files_total} ไฟล์
          </span>
        </div>

        {/* Corbel 3-Tab Segmented Switcher */}
        <div
          className={`mb-3 grid grid-cols-3 rounded-full p-1 text-xs font-semibold ${
            dark ? 'bg-slate-900 border border-slate-800' : 'bg-slate-200/75'
          }`}
        >
          {(
            [
              { id: 'all', label: 'ภาพรวม' },
              { id: 'w13', label: 'WORK 1–3' },
              { id: 'w49', label: 'WORK 4–9' },
            ] as const
          ).map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`min-h-[34px] rounded-full px-3 py-1.5 transition ${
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

        {/* Corbel 2-Pill Primary Action Row */}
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

          <Link
            to="/"
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>เปิดหน้า 3 กระดาน</span>
          </Link>
        </div>

        {/* ===================== VIEW 1: DASHBOARD ===================== */}
        {view === 'dashboard' && (
          <div className="space-y-4">
            {/* Corbel 2x2 KPI Grid */}
            <section className="grid grid-cols-2 gap-3">
              {/* Card 1: Dark Accent Hero KPI */}
              <button
                type="button"
                onClick={() => {
                  setBranchFilter('w1');
                  setView('branches');
                }}
                className={`flex flex-col justify-between rounded-3xl p-4 text-left transition active:scale-[0.98] ${
                  dark
                    ? 'bg-slate-100 text-slate-900'
                    : 'bg-slate-900 text-white shadow-[0_8px_24px_rgba(15,23,42,0.16)]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-medium opacity-80">
                  <span>เคสพ้นสมาชิกภาพ</span>
                  <Activity className="h-3.5 w-3.5" />
                </div>
                <div className="my-2.5">
                  <div className="text-3xl font-bold tracking-tight tabular-nums">
                    {statusData.total_cases}
                  </div>
                  <span
                    className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      dark
                        ? 'bg-emerald-700 text-white'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    4.4.1={statusData.agenda_441} • 4.4.2={statusData.agenda_442}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-current/15 pt-2 text-[11px] font-medium opacity-85">
                  <span>ดูสาขาที่มีไฟล์พ้นฯ</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
              </button>

              {/* Card 2: Branch Files */}
              <button
                type="button"
                onClick={() => {
                  setBranchFilter('all');
                  setView('branches');
                }}
                className={`flex flex-col justify-between rounded-3xl border p-4 text-left transition active:scale-[0.98] ${cardSurface}`}
              >
                <div className={`flex items-center justify-between text-xs font-medium ${mutedText}`}>
                  <span>ไฟล์ศูนย์ประสานงาน</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                </div>
                <div className="my-2.5">
                  <div className="text-3xl font-bold tracking-tight tabular-nums">
                    {statusData.branch_files_total}
                  </div>
                  <span className="mt-1.5 inline-block rounded-full bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                    พ้นฯ {statusData.branches_with_w1}/{totalBranches} สาขา
                  </span>
                </div>
                <div className={`flex items-center justify-between border-t pt-2 text-[11px] font-medium ${dark ? 'border-slate-800' : 'border-slate-100'} ${mutedText}`}>
                  <span>ดูครบ 10 สาขา</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
              </button>

              {/* Card 3: Missing Branches */}
              <button
                type="button"
                onClick={() => {
                  setBranchFilter('missing');
                  setView('branches');
                }}
                className={`flex flex-col justify-between rounded-3xl border p-4 text-left transition active:scale-[0.98] ${cardSurface}`}
              >
                <div className={`flex items-center justify-between text-xs font-medium ${mutedText}`}>
                  <span>สาขาที่ยังรอไฟล์</span>
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                </div>
                <div className="my-2.5">
                  <div className="text-3xl font-bold tracking-tight tabular-nums">
                    {missingCount}
                  </div>
                  <span className="mt-1.5 inline-block max-w-full truncate rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                    {missingCount > 0 ? statusData.missing_branches.join(', ') : 'ครบทุกสาขา'}
                  </span>
                </div>
                <div className={`flex items-center justify-between border-t pt-2 text-[11px] font-medium ${dark ? 'border-slate-800' : 'border-slate-100'} ${mutedText}`}>
                  <span>ตรวจสาขาขาดส่ง</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
              </button>

              {/* Card 4: WORK Lock Register */}
              <button
                type="button"
                onClick={() => setView('works')}
                className={`flex flex-col justify-between rounded-3xl border p-4 text-left transition active:scale-[0.98] ${cardSurface}`}
              >
                <div className={`flex items-center justify-between text-xs font-medium ${mutedText}`}>
                  <span>ทะเบียนล็อกงาน</span>
                  <FolderLock className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                </div>
                <div className="my-2.5">
                  <div className="text-3xl font-bold tracking-tight tabular-nums">
                    {lockedBlocks}/{totalBlocks}
                  </div>
                  <span
                    className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      dark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    ล็อกแล้ว • Write-Gate
                  </span>
                </div>
                <div className={`flex items-center justify-between border-t pt-2 text-[11px] font-medium ${dark ? 'border-slate-800' : 'border-slate-100'} ${mutedText}`}>
                  <span>ดู WORK 1–9</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
              </button>
            </section>

            {/* Corbel Semicircular Readiness Gauge */}
            <section className={`rounded-3xl border p-5 ${cardSurface}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold">ความพร้อมปิดรอบ {statusData.report_month}</h2>
                  <p className={`text-xs ${mutedText}`}>คำนวณจาก 10 สาขา ({submittedBranches}/10) และบล็อกที่ล็อก ({lockedBlocks}/{totalBlocks})</p>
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
                    {statusData.owner_note}
                  </div>
                </div>
              </div>
            </section>

            {/* Quick xTerminal Batch Snippets */}
            <section className={`rounded-3xl border p-4 ${cardSurface}`}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4" />
                  <h2 className="text-sm font-bold">คำสั่งลัด xTerminal (CMS-2)</h2>
                </div>
                <span className={`text-[11px] ${mutedText}`}>แตะเพื่อคัดลอก</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SNIPPETS.map((s) => {
                  const isCopied = copiedCmd === s.cmd;
                  return (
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
                      {isCopied ? (
                        <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                      ) : (
                        <Copy className={`h-3.5 w-3.5 shrink-0 ${mutedText}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ===================== VIEW 2: 10 BRANCHES QUEUE ===================== */}
        {view === 'branches' && (
          <div className="space-y-3">
            {/* Search & Filter Row */}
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
                    { id: 'all', label: `ทั้งหมด (${totalBranches})` },
                    { id: 'w1', label: `มีไฟล์พ้นฯ (${statusData.branches_with_w1})` },
                    { id: 'missing', label: `รอไฟล์ (${missingCount})` },
                  ] as const
                ).map((f) => {
                  const active = branchFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBranchFilter(f.id)}
                      className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : dark
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Branch Cards */}
            <div className="space-y-2.5">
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
                            isMissing
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-700 text-white'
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
          </div>
        )}

        {/* ===================== VIEW 3: WORK 1-9 LOCK REGISTER ===================== */}
        {view === 'works' && (
          <div className="space-y-3">
            {filteredBlocks.map((blk) => {
              const isLocked = blk.status === 'LOCKED';
              const isHold = blk.status === 'ON_HOLD';
              return (
                <div key={blk.id} className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold leading-snug">{blk.name}</div>
                      {blk.output_hub && (
                        <div className={`mt-1 truncate font-mono text-[11px] ${mutedText}`}>
                          จุดพักตรวจ: {blk.output_hub}
                        </div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isLocked
                          ? 'bg-emerald-700 text-white'
                          : isHold
                            ? 'bg-slate-200 text-slate-800'
                            : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {blk.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2.5">
                    <div className={`h-2 flex-1 overflow-hidden rounded-full ${dark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                      <div
                        className={`h-full rounded-full ${isLocked ? 'bg-emerald-700' : 'bg-slate-900 dark:bg-slate-200'}`}
                        style={{ width: `${Math.min(100, Math.max(0, blk.progress))}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold tabular-nums">{blk.progress}%</span>
                  </div>
                </div>
              );
            })}

            {/* Collapsible Governance & Write-Gate Policy */}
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
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${policyOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {policyOpen && (
                <div className={`space-y-2 border-t px-4 py-3 text-xs ${dark ? 'border-slate-800' : 'border-slate-100'} ${mutedText}`}>
                  <p>
                    <strong className={dark ? 'text-slate-200' : 'text-slate-800'}>จุดพักตรวจเดียว:</strong>{' '}
                    {manifest.policy.canonical_review_hub}
                  </p>
                  <p>
                    <strong className={dark ? 'text-slate-200' : 'text-slate-800'}>กฎแยกคีย์:</strong>{' '}
                    {manifest.policy.data_grain_rule}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Layer 2: Corbel Floating Liquid Glass Bottom Capsule Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <div className={`flex items-center gap-1 rounded-full border p-1.5 ${glassChrome}`}>
          <button
            type="button"
            onClick={() => setView('dashboard')}
            aria-label="ภาพรวม"
            className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
              view === 'dashboard'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : mutedText
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>ภาพรวม</span>
          </button>

          <button
            type="button"
            onClick={() => setView('branches')}
            aria-label="10 สาขา"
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
            onClick={() => setView('works')}
            aria-label="WORK 1-9"
            className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
              view === 'works'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : mutedText
            }`}
          >
            <FolderLock className="h-4 w-4" />
            <span>งาน</span>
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
