import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FolderCheck,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import work1Live from '@/data/work1LiveStatus.json';
import lockManifest from '@/data/workLockManifest.json';

type BranchFilter = 'all' | 'w1' | 'received' | 'missing';

interface BranchRow {
  row_id: string;
  report_month: string;
  branch: string;
  cats: Record<string, number>;
  total_files: number;
  w1_files: number;
  status: string;
}

interface LockBlock {
  id: string;
  name: string;
  status: string;
  progress: number;
  runner?: string;
  output_hub?: string;
}

const CAT_LABELS: Record<string, string> = {
  '01': '01 รายงาน',
  '02': '02 ค้าง',
  '03': '03 ติดตาม',
  '04': '04 จดหมาย',
  '05': '05 พ้นฯ',
  '06': '06 ผ่อนผัน',
  '07': '07 อื่นๆ',
};

export default function MobileWorkHubPage(): React.ReactElement {
  const [filter, setFilter] = useState<BranchFilter>('all');
  const [activeTab, setActiveTab] = useState<'branches' | 'locks'>('branches');

  const branches = (work1Live.branches || []) as BranchRow[];
  const blocks = ((lockManifest as { blocks?: LockBlock[] }).blocks || []) as LockBlock[];

  const filteredBranches = useMemo(() => {
    if (filter === 'w1') return branches.filter((b) => b.w1_files > 0);
    if (filter === 'received') return branches.filter((b) => b.total_files > 0);
    if (filter === 'missing') return branches.filter((b) => b.total_files === 0);
    return branches;
  }, [branches, filter]);

  const receivedCount = branches.filter((b) => b.total_files > 0).length;
  const missingCount = branches.filter((b) => b.total_files === 0).length;

  return (
    <div className="min-h-screen w-full px-3 py-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-5 pb-28">
      {/* Bright Crystal Liquid Glass Hero Card */}
      <div className="relative rounded-3xl bg-gradient-to-br from-white/90 via-sky-50/85 to-indigo-50/80 dark:from-slate-900/75 dark:via-slate-900/70 dark:to-indigo-950/60 backdrop-blur-2xl p-5 sm:p-6 shadow-[0_12px_40px_rgba(59,130,246,0.12)] border border-white/90 dark:border-white/15 overflow-hidden">
        {/* Soft Crystal Prismatic Glow */}
        <div className="pointer-events-none absolute -top-16 -right-16 w-52 h-52 rounded-full bg-sky-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 w-52 h-52 rounded-full bg-violet-300/20 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Zero-PII Verified • CMS-2 Live Snapshot
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              CRD WORK HUB — ศูนย์ตรวจงานพร้อมส่ง
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-500" />
              อัปเดตล่าสุด: {work1Live.run_time} • รอบเดือน {work1Live.report_month}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="http://100.124.240.34:2223/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white px-4 py-2.5 rounded-2xl shadow-md shadow-sky-500/20 text-xs sm:text-sm font-bold transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              เปิดแผงรัน &amp; ดูตัวอย่างชีตพร้อมส่ง (CMS-2)
            </a>
            <div className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/70 backdrop-blur-md px-3 py-2 rounded-2xl border border-sky-200/80 dark:border-slate-700 shadow-sm text-xs">
              <Terminal className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <code className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 font-mono font-bold">w1sync</code>
            </div>
          </div>
        </div>

        {/* 4 Bright Crystal KPI Tiles */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur-md border border-sky-100 dark:border-white/10 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-300">วาระ 4.4.1 (พม.เดี่ยว)</div>
            <div className="text-2xl font-extrabold mt-1 text-sky-600 dark:text-sky-400">
              {work1Live.agenda_441} <span className="text-xs font-medium text-slate-400">ราย</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur-md border border-indigo-100 dark:border-white/10 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-300">วาระ 4.4.2 (พม.+อื่น)</div>
            <div className="text-2xl font-extrabold mt-1 text-indigo-600 dark:text-indigo-400">
              {work1Live.agenda_442} <span className="text-xs font-medium text-slate-400">ราย</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur-md border border-emerald-100 dark:border-white/10 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-300">รวม WORK 1</div>
            <div className="text-2xl font-extrabold mt-1 text-emerald-600 dark:text-emerald-400">
              {work1Live.total_cases} <span className="text-xs font-medium text-slate-400">ราย</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur-md border border-amber-100 dark:border-white/10 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-300">ไฟล์ 10 สาขา</div>
            <div className="text-2xl font-extrabold mt-1 text-amber-600 dark:text-amber-400">
              {work1Live.branch_files_total} <span className="text-xs font-medium text-slate-400">ไฟล์</span>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Banner if Missing Branches */}
      {work1Live.missing_branches && work1Live.missing_branches.length > 0 && (
        <div className="rounded-2xl bg-rose-50/90 dark:bg-rose-950/30 backdrop-blur-md border border-rose-200 dark:border-rose-800/60 px-4 py-3 flex items-center gap-3 text-rose-700 dark:text-rose-300 shadow-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500" />
          <div className="text-sm">
            <span className="font-semibold">สาขาที่ยังไม่พบไฟล์เข้าเดือน {work1Live.report_month}: </span>
            <span>{work1Live.missing_branches.join(', ')}</span>
          </div>
        </div>
      )}

      {/* Main View Switcher */}
      <div className="flex items-center gap-1.5 bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl p-1.5 rounded-2xl border border-white/90 dark:border-slate-800 shadow-sm w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('branches')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
            activeTab === 'branches'
              ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/20'
              : 'text-slate-600 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-800'
          }`}
        >
          <FolderCheck className="w-4 h-4" />
          สถานะ 10 สาขา (WORK 1)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('locks')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
            activeTab === 'locks'
              ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/20'
              : 'text-slate-600 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          ทะเบียนล็อก WORK 1–9 ({blocks.length})
        </button>
      </div>

      {activeTab === 'branches' ? (
        <div className="space-y-4">
          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `ทั้งหมด (${branches.length})` },
              { id: 'w1', label: `มีไฟล์พ้นฯ (${work1Live.branches_with_w1})` },
              { id: 'received', label: `รับไฟล์แล้ว (${receivedCount})` },
              { id: 'missing', label: `ยังไม่พบไฟล์ (${missingCount})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id as BranchFilter)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  filter === item.id
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/25'
                    : 'bg-white/85 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-sky-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* 10-Branch Bright Crystal Card Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {filteredBranches.map((b) => {
              const isMissing = b.total_files === 0;
              const hasW1 = b.w1_files > 0;
              const nonZeroCats = Object.entries(b.cats || {}).filter(([, v]) => v > 0);

              return (
                <div
                  key={b.row_id}
                  className={`rounded-2xl p-4 border backdrop-blur-xl transition flex flex-col justify-between ${
                    isMissing
                      ? 'bg-rose-50/85 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 shadow-sm'
                      : 'bg-white/85 dark:bg-slate-900/75 border-white/90 dark:border-slate-800 shadow-[0_4px_20px_rgba(148,163,184,0.12)] hover:border-sky-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <h3 className="font-bold text-sm sm:text-base text-slate-800 dark:text-white leading-tight">
                        {b.branch}
                      </h3>
                      {isMissing ? (
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </div>

                    <div className="mt-2.5 flex items-baseline gap-1.5">
                      <span className={`text-2xl font-extrabold ${isMissing ? 'text-rose-600 dark:text-rose-400' : 'text-sky-700 dark:text-sky-300'}`}>
                        {b.total_files}
                      </span>
                      <span className="text-xs text-slate-400">ไฟล์</span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {nonZeroCats.length > 0 ? (
                        nonZeroCats.map(([code, count]) => (
                          <span
                            key={code}
                            className={`text-[10px] px-2 py-0.5 rounded-lg font-medium ${
                              code === '05'
                                ? 'bg-sky-100/90 text-sky-700 dark:bg-sky-900/60 dark:text-sky-200'
                                : 'bg-slate-100/90 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {CAT_LABELS[code] || code}: {count}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                          ยังไม่พบไฟล์เข้า
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        hasW1
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-50 text-slate-500 border border-slate-200/70 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {hasW1 ? `มีไฟล์พ้นฯ (${b.w1_files})` : 'ไม่มีไฟล์พ้นฯ'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Local Deliverable Reference Card */}
          <div className="rounded-2xl bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl border border-white/90 dark:border-slate-800 shadow-sm p-4 flex items-start gap-3">
            <FileSpreadsheet className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <div className="font-semibold text-slate-800 dark:text-white">
                ไฟล์ร่างพร้อมพิมพ์บน CMS-2 (เก็บเฉพาะในเครื่อง — Zero-PII)
              </div>
              <div className="text-slate-500 dark:text-slate-300 font-mono text-xs break-all">
                #00_ศูนย์รวมงานพร้อมตรวจ_ก่อนเข้า2026\01_งานพ้นสมาชิกภาพ_และ_ดึงเมลสาขา\{work1Live.output_file_local}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* WORK 1-9 Lock Register Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {blocks.map((blk) => {
            const isLocked = blk.status === 'LOCKED';
            return (
              <div
                key={blk.id}
                className="rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl border border-white/90 dark:border-slate-800 p-4 shadow-[0_4px_20px_rgba(148,163,184,0.12)] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
                      {blk.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        isLocked
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/50 dark:text-amber-300'
                      }`}
                    >
                      {isLocked && <Lock className="w-3 h-3" />}
                      {blk.status} {blk.progress}%
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white mt-1.5">
                    {blk.name}
                  </h3>
                  {blk.output_hub && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono break-all">
                      {blk.output_hub}
                    </p>
                  )}
                </div>

                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isLocked ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-sky-400 to-indigo-500'}`}
                    style={{ width: `${Math.min(100, Math.max(0, blk.progress || 0))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}