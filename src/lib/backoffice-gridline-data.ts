import workLockManifestRaw from '@/data/workLockManifest.json';
import crdSystemSnapshotRaw from '@/data/crdSystemSnapshot.json';
import work1LiveStatusRaw from '@/data/work1LiveStatus.json';
import work1ResolutionSnapshotRaw from '@/data/work1ResolutionSnapshot.json';
import {
  calculateMonthlyCutoff,
  getNonBusinessReason,
  type MonthlyCutoffCalculation,
  type NonBusinessReason,
} from '@/modules/module-a-cutoff-mapper/cutoffCalculator';

export type GridlineViewMode = 'table' | 'kanban' | 'calendar' | 'timeline';
export type BackOfficeTaskStatus = 'todo' | 'in_progress' | 'blocked' | 'review' | 'done';
export type BackOfficePriority = 'สูงสุด' | 'สูง' | 'กลาง' | 'ต่ำ';
export type BackOfficeFilterMode = 'all' | 'pending' | 'due_soon' | 'done';
export type FixedCutoffDay = 5 | 7 | 19 | 20 | 21;

export interface BackOfficeTaskItem {
  id: string;
  groupId: string;
  title: string;
  workCode: string;
  lockStatus: string;
  progressPct: number;
  defaultStatus: BackOfficeTaskStatus;
  status: BackOfficeTaskStatus;
  priority: BackOfficePriority;
  cutoffDay: FixedCutoffDay | null;
  cutoffDays: FixedCutoffDay[];
  cutoffLabel: string;
  sourceLabel: string;
  runnerScript: string;
  stagingFolder: string;
  target2026Folder: string;
  snapshotMetrics: Array<{ label: string; value: string }>;
  handoffFlow: string;
  nextStep: string;
  runPaths?: Record<string, string>;
  zeroPiiNote: string;
}

export interface BackOfficeTrackGroup {
  id: string;
  title: string;
  subtitle: string;
  accentBorderClass: string;
  badgeClass: string;
  items: BackOfficeTaskItem[];
}

export interface BackOfficeCutoffScheduleItem {
  day: FixedCutoffDay;
  title: string;
  description: string;
  calculation: MonthlyCutoffCalculation;
  tasks: BackOfficeTaskItem[];
}

export interface BackOfficePipelineNode {
  itemId: string;
  code: string;
  label: string;
  metric: string;
  lockStatus: string;
}

export interface BackOfficePipelineStage {
  id: string;
  flowTitle: string;
  workChain: string;
  cutoffTag: string;
  statusBadge: string;
  toneClass: string;
  nodes: BackOfficePipelineNode[];
}

export interface BackOfficeCalendarDayCell {
  isoDate: string;
  dayOfMonth: number;
  weekdayIndex: number; // 0 = Sun .. 6 = Sat
  nonBusinessReason: NonBusinessReason | null;
  fixedCycleDays: FixedCutoffDay[];
  adjustedCutoffDays: FixedCutoffDay[];
}

export interface BackOfficeGridlineDataset {
  reportMonth: string;
  snapshotUpdatedAt: string;
  manifestUpdatedAt: string;
  zeroPiiVerified: boolean;
  summary: {
    totalItems: number;
    doneCount: number;
    pendingCount: number;
    dueSoonCount: number;
    lockedBlocksCount: number;
    totalManifestBlocks: number;
    station1Files: number;
    station4Files: number;
    station4Latest: string;
    branchFilesTotal: number;
    branchesWithW1: number;
    missingBranches: string[];
    work1Members: number;
    work1Contracts: number;
    work1Resolved: number;
    work1Pending: number;
    work1OverdueReady: number;
    work9TargetFiles: number;
  };
  groups: BackOfficeTrackGroup[];
  items: BackOfficeTaskItem[];
  cutoffSchedules: BackOfficeCutoffScheduleItem[];
  unscheduledTasks: BackOfficeTaskItem[];
  calendarCells: BackOfficeCalendarDayCell[];
  pipelines: BackOfficePipelineStage[];
  preLockGates: string[];
}

export const BACKOFFICE_STATUS_ORDER: BackOfficeTaskStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'review',
  'done',
];

export const BACKOFFICE_STATUS_META: Record<
  BackOfficeTaskStatus,
  {
    label: string;
    badgeClass: string;
    barClass: string;
    dotClass: string;
    next: BackOfficeTaskStatus;
  }
> = {
  todo: {
    label: 'ยังไม่เริ่ม',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700',
    barClass: 'bg-slate-400',
    dotClass: 'bg-slate-500',
    next: 'in_progress',
  },
  in_progress: {
    label: 'กำลังทำ',
    badgeClass:
      'bg-sky-500/12 text-sky-800 border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/40',
    barClass: 'bg-sky-500',
    dotClass: 'bg-sky-500',
    next: 'review',
  },
  blocked: {
    label: 'ติดขัด',
    badgeClass:
      'bg-rose-500/12 text-rose-800 border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/40',
    barClass: 'bg-rose-500',
    dotClass: 'bg-rose-500',
    next: 'in_progress',
  },
  review: {
    label: 'รอตรวจ',
    badgeClass:
      'bg-amber-500/14 text-amber-800 border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/40',
    barClass: 'bg-amber-500',
    dotClass: 'bg-amber-500',
    next: 'done',
  },
  done: {
    label: 'เสร็จแล้ว',
    badgeClass:
      'bg-emerald-500/12 text-emerald-800 border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/40',
    barClass: 'bg-emerald-500',
    dotClass: 'bg-emerald-500',
    next: 'todo',
  },
};

export const PRIORITY_BADGE_CLASS: Record<BackOfficePriority, string> = {
  สูงสุด:
    'bg-rose-500/12 text-rose-800 border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
  สูง: 'bg-amber-500/12 text-amber-800 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
  กลาง: 'bg-indigo-500/12 text-indigo-700 border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
  ต่ำ: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300',
};

export const FIXED_CRD_CYCLE_DAYS: FixedCutoffDay[] = [5, 7, 19, 20, 21];

const CUTOFF_DAY_METADATA: Record<FixedCutoffDay, { title: string; description: string }> = {
  5: {
    title: 'วันที่ 5 · ศปง. AutoPull รอบที่ 1',
    description: 'ดึงเมลศูนย์ประสานงาน 10 สาขา (09:00 น.) เข้าระบบตรวจเบื้องต้น',
  },
  7: {
    title: 'วันที่ 7 · ศปง. AutoPull รอบที่ 2 & ปิดรับ WORK 1',
    description: 'ปิดรับไฟล์สาขารอบ 21–5 และเตรียมฐานรวมเข้า WORK 1',
  },
  19: {
    title: 'วันที่ 19 · สรุปติดตามหนี้ 077 & ชุดก่อนตัดยอด',
    description: 'WORK 3 ส่งผลก่อน 20 และเตรียมจดหมายเฉพาะราย WORK 9',
  },
  20: {
    title: 'วันที่ 20 · Cutoff ส่งปรับค่างวดผ่อนผัน (WORK 6–7)',
    description: 'กำหนดเส้นตายส่งปรับค่างวดก่อนวันที่ 20 (มีผลเดือนถัดไป)',
  },
  21: {
    title: 'วันที่ 21 · รอบมติ คณง. WORK 1 & พิมพ์ชุด WORK 4',
    description: 'สรุปวาระพ้นสมาชิกภาพ 1A/1B และคิวพิมพ์ใบฟ้า EMS A6 (Paper = 0)',
  },
};

function findManifestBlock(id: string) {
  return workLockManifestRaw.blocks.find((b) => b.id === id);
}

function findSnapshotWork(id: string) {
  return crdSystemSnapshotRaw.works.find((w) => w.id === id);
}

function buildMonthCalendarCells(
  reportMonth: string,
  schedules: BackOfficeCutoffScheduleItem[]
): BackOfficeCalendarDayCell[] {
  const [yStr, mStr] = reportMonth.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const fixedSet = new Set<number>(FIXED_CRD_CYCLE_DAYS);

  const cells: BackOfficeCalendarDayCell[] = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const isoDate = `${yStr}-${mStr}-${String(d).padStart(2, '0')}`;
    const weekdayIndex = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    const nonBusinessReason = getNonBusinessReason(isoDate);
    const fixedCycleDays = fixedSet.has(d) ? [d as FixedCutoffDay] : [];
    const adjustedCutoffDays = schedules
      .filter((s) => s.calculation.cutoffDate === isoDate)
      .map((s) => s.day);

    cells.push({
      isoDate,
      dayOfMonth: d,
      weekdayIndex,
      nonBusinessReason,
      fixedCycleDays,
      adjustedCutoffDays,
    });
  }
  return cells;
}

export function isTaskDueSoon(item: BackOfficeTaskItem): boolean {
  return item.cutoffDay === 19 || item.cutoffDay === 20 || item.cutoffDay === 21 || item.priority === 'สูงสุด';
}

export function buildBackOfficeGridlineDataset(
  reportMonth = work1LiveStatusRaw.report_month || '2026-12',
  statusOverrides: Record<string, BackOfficeTaskStatus> = {}
): BackOfficeGridlineDataset {
  const zeroPiiVerified =
    Boolean(workLockManifestRaw.policy?.zero_pii) &&
    Boolean(crdSystemSnapshotRaw.zero_pii) &&
    Boolean(work1ResolutionSnapshotRaw.zero_pii);

  const bCoord = findManifestBlock('COORD_CENTER');
  const bW1 = findManifestBlock('WORK_1');
  const bW4 = findManifestBlock('WORK_4');
  const bW6 = findManifestBlock('WORK_6');
  const bSync = findManifestBlock('SYNC_2026');
  const bW9 = findManifestBlock('WORK_9');
  const bW2378 = findManifestBlock('WORK_2_3_7_8');
  const bWeb = findManifestBlock('CRD_WEB');

  const sCoord = findSnapshotWork('COORD');
  const sW1 = findSnapshotWork('WORK_1');
  const sW2 = findSnapshotWork('WORK_2');
  const sW3 = findSnapshotWork('WORK_3');
  const sW4 = findSnapshotWork('WORK_4');
  const sW5 = findSnapshotWork('WORK_5');
  const sW6 = findSnapshotWork('WORK_6');
  const sW7 = findSnapshotWork('WORK_7');
  const sW8 = findSnapshotWork('WORK_8');
  const sW9 = findSnapshotWork('WORK_9');

  const st1 = crdSystemSnapshotRaw.stations.find((s) => s.id === 'S1');
  const st4 = crdSystemSnapshotRaw.stations.find((s) => s.id === 'S4');
  const gLetters = crdSystemSnapshotRaw.finish_groups.find((g) => g.id === 'G2_LETTERS');
  const kpis = work1ResolutionSnapshotRaw.kpis;

  const missingBranchText =
    work1LiveStatusRaw.missing_branches.length > 0
      ? `ขาด: ${work1LiveStatusRaw.missing_branches.join(', ')}`
      : 'ครบ 10 สาขา';

  const rawItems: Omit<BackOfficeTaskItem, 'status'>[] = [
    // Track 1: Core Spine (COORD + WORK 1–2)
    {
      id: 'COORD',
      groupId: 'track-core-spine',
      title: bCoord?.name ?? sCoord?.name ?? 'ศปง. (ดึงเมล 10 สาขา)',
      workCode: 'COORD',
      lockStatus: bCoord?.status ?? sCoord?.status ?? 'LOCKED',
      progressPct: bCoord?.progress ?? sCoord?.progress ?? 100,
      defaultStatus: 'review',
      priority: 'สูง',
      cutoffDay: 5,
      cutoffDays: [5, 7],
      cutoffLabel: 'วันที่ 5 & 7 · 09:00 น.',
      sourceLabel: `OneDrive · ${work1LiveStatusRaw.branch_files_total} ไฟล์ (${work1LiveStatusRaw.branches_with_w1}/10 ส่ง W1 · ${missingBranchText})`,
      runnerScript: bCoord?.runner ?? sCoord?.script ?? '-',
      stagingFolder: bCoord?.output_hub ?? sCoord?.staging ?? '-',
      target2026Folder: sCoord?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'ไฟล์สาขารวม', value: `${work1LiveStatusRaw.branch_files_total} ไฟล์` },
        { label: 'ส่ง WORK 1 แล้ว', value: `${work1LiveStatusRaw.branches_with_w1}/10 สาขา` },
        { label: 'สาขาที่ยังขาด', value: work1LiveStatusRaw.missing_branches.join(', ') || 'ไม่มี' },
        { label: 'เวลาดึงล่าสุด', value: work1LiveStatusRaw.run_time },
      ],
      handoffFlow: '10 สาขา (อีเมล) -> ศปง. AutoPull (วันที่ 5 & 7) -> WORK 1',
      nextStep: 'ตรวจรับสาขาที่ขาด (' + (work1LiveStatusRaw.missing_branches.join(', ') || '-') + ') และ Reconcile SHA-256 ก่อนส่งเข้า WORK 1',
      zeroPiiNote: 'Zero-PII: นับเฉพาะยอดไฟล์ระดับสาขา (ไม่เก็บชื่อหรือเลขสมาชิก)',
    },
    {
      id: 'WORK_1',
      groupId: 'track-core-spine',
      title: bW1?.name ?? sW1?.name ?? 'WORK 1 (รายงานพ้นสมาชิกภาพ)',
      workCode: 'WORK 1',
      lockStatus: `${bW1?.status ?? 'LOCKED'} (${bW1?.cycle_status ?? work1LiveStatusRaw.status_level})`,
      progressPct: bW1?.progress ?? sW1?.progress ?? 100,
      defaultStatus: 'in_progress',
      priority: 'สูงสุด',
      cutoffDay: 21,
      cutoffDays: [7, 21],
      cutoffLabel: 'วันที่ 7 ปิดรับ · วันที่ 21 รอบมติ',
      sourceLabel: `Snapshot V2 · ${kpis.total_members} ราย / ${kpis.total_contracts} สัญญา (${kpis.overdue_ready_members} ครบเกณฑ์ส่งพ้น)`,
      runnerScript: bW1?.runner ?? sW1?.script ?? '-',
      stagingFolder: bW1?.output_hub ?? sW1?.staging ?? '-',
      target2026Folder: sW1?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'ฐานสะสมทั้งหมด', value: `${kpis.total_members} ราย / ${kpis.total_contracts} สัญญา` },
        { label: 'มติแล้ว / รอมติ', value: `${kpis.resolved_members} / ${kpis.pending_members} ราย` },
        { label: 'ครบเกณฑ์ส่งพ้น (>60 วัน)', value: `${kpis.overdue_ready_members} ราย` },
        { label: 'วาระ 4.4.1 / 4.4.2', value: `${work1LiveStatusRaw.agenda_441} / ${work1LiveStatusRaw.agenda_442} (รวม ${work1LiveStatusRaw.total_cases})` },
      ],
      handoffFlow: 'WORK 1 (1 Mem_ID Spine) -> WORK 4 (ใบฟ้า/EMS) -> WORK 2 (สรุปพ้นจริง)',
      nextStep: `ติดตาม ${kpis.overdue_ready_members} รายครบเกณฑ์ส่งพ้น และสรุปวาระ ${work1LiveStatusRaw.total_cases} เคสเข้าประชุม คณง.`,
      runPaths: bW1?.run_paths as Record<string, string> | undefined,
      zeroPiiNote: 'Zero-PII: ใช้ยอดรวม Pre-Computed V2 และแยก Mem_ID ออกจากระดับสัญญา',
    },
    {
      id: 'WORK_2',
      groupId: 'track-core-spine',
      title: sW2?.name ?? 'WORK 2 สรุปพ้นจริงหลังมีมติ',
      workCode: 'WORK 2',
      lockStatus: sW2?.status ?? 'MANUAL',
      progressPct: sW2?.progress ?? bW2378?.progress ?? 40,
      defaultStatus: 'todo',
      priority: 'สูง',
      cutoffDay: null,
      cutoffDays: [],
      cutoffLabel: 'หลังมีมติ คณง. (ไม่มีวันตายตัว)',
      sourceLabel: `Drive S · ${kpis.terminated_members} พ้นจริง / ${kpis.resolved_not_terminated_members} ชะลอ-รอติดตาม`,
      runnerScript: sW2?.script ?? 'ทำมือจากร่าง W1 + ฐาน Late',
      stagingFolder: sW2?.staging ?? '02_สรุปรายงานพ้น_หลังมีมติ',
      target2026Folder: sW2?.target_2026 ?? '2026 พ้นสมาชิกภาพ',
      snapshotMetrics: [
        { label: 'พ้นจริงแล้ว', value: `${kpis.terminated_members} ราย` },
        { label: 'มติแล้วยังไม่พ้น', value: `${kpis.resolved_not_terminated_members} ราย` },
        { label: 'ชะลอ/ชำระหลังมติ', value: `${kpis.paid_after_resolution_members} ราย` },
        { label: 'รอติดตาม (ยังไม่ชำระ)', value: `${kpis.monitoring_members} ราย` },
      ],
      handoffFlow: 'WORK 1 (หลังมติ คณง.) -> WORK 2 (สรุปพ้นจริง) -> WORK 4 (บันทึก/ปิดแฟ้ม)',
      nextStep: bW2378?.next_step ?? 'ไล่ปิดและล็อกทีละบล็อกหลังจบ WORK 9',
      zeroPiiNote: 'Zero-PII: แสดงเฉพาะยอดรวมระดับมติ ไม่มีเลขสมาชิกหรือยอดหนี้รายบุคคล',
    },

    // Track 2: Print & Follow-up (WORK 3–4–9)
    {
      id: 'WORK_3',
      groupId: 'track-print-followup',
      title: sW3?.name ?? 'WORK 3 ติดตามหนี้ 077 (7 หมวด)',
      workCode: 'WORK 3',
      lockStatus: sW3?.status ?? 'AUTO_SYNC',
      progressPct: sW3?.progress ?? 75,
      defaultStatus: 'in_progress',
      priority: 'สูง',
      cutoffDay: 19,
      cutoffDays: [19],
      cutoffLabel: 'วันที่ 19 · สรุปก่อนตัดรอบ 20',
      sourceLabel: `AutoSync · ${sW3?.script ?? 'AutoSync_Tamnee.ps1 + coord_03'}`,
      runnerScript: sW3?.script ?? 'AutoSync_Tamnee.ps1 + coord_03',
      stagingFolder: sW3?.staging ?? '03_งานติดตามหนี้',
      target2026Folder: sW3?.target_2026 ?? '2026 งานตามหนี้ ศปง.+สนง.ใหญ่',
      snapshotMetrics: [
        { label: 'ความคืบหน้าสายงาน', value: `${sW3?.progress ?? 75}%` },
        { label: 'โหมดอัตโนมัติ', value: sW3?.status ?? 'AUTO_SYNC' },
        { label: 'โฟลเดอร์พักตรวจ', value: sW3?.staging ?? '-' },
        { label: 'ปลายทาง 2026', value: sW3?.target_2026 ?? '-' },
      ],
      handoffFlow: 'WORK 3 (ติดตามหนี้ 077) -> ก่อน Cutoff 20 -> WORK 4 (จดหมาย) หรือ WORK 1',
      nextStep: 'รวมรายงาน 7 หมวดจาก 10 สาขาและส่งคิวพิมพ์เข้า WORK 4 ก่อนรอบตัดยอดวันที่ 20',
      zeroPiiNote: 'Zero-PII: อ้างอิงโฟลเดอร์สรุป 7 หมวดและสถานะซิงก์เท่านั้น',
    },
    {
      id: 'WORK_4',
      groupId: 'track-print-followup',
      title: bW4?.name ?? sW4?.name ?? 'WORK 4 (พิมพ์ใบฟ้า EMS A6 + ใบนำส่ง A4)',
      workCode: 'WORK 4',
      lockStatus: bW4?.status ?? sW4?.status ?? 'LOCKED',
      progressPct: bW4?.progress ?? sW4?.progress ?? 100,
      defaultStatus: 'done',
      priority: 'กลาง',
      cutoffDay: 21,
      cutoffDays: [21],
      cutoffLabel: 'วันที่ 21 · รับคิว W1/W3/W9 (Paper=0)',
      sourceLabel: `Locked Engine · ${gLetters?.files ?? 22} ไฟล์จดหมาย & EMS (Draft-Only)`,
      runnerScript: bW4?.runner ?? sW4?.script ?? '-',
      stagingFolder: bW4?.output_hub ?? sW4?.staging ?? '-',
      target2026Folder: sW4?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'ไฟล์จดหมาย & EMS', value: `${gLetters?.files ?? 22} ไฟล์` },
        { label: 'สถานะพิมพ์', value: 'NO_AUTO_PRINT (Paper = 0)' },
        { label: 'Offset A6 EMS', value: 'X +2.0mm · Y +1.0mm' },
        { label: 'สถานะล็อก', value: `${bW4?.status ?? 'LOCKED'} 100%` },
      ],
      handoffFlow: 'WORK 1 / 3 / 9 -> WORK 4 (1 Set: Notice + ใบนำส่ง + EMS A6) -> ปิดกลับ W1/W2',
      nextStep: 'คง Single-Target Script ในระบบพิมพ์จดหมาย และตรวจ Draft-Only ก่อนสั่งพิมพ์จริงโดยเจ้าของระบบ',
      runPaths: bW4?.run_paths as Record<string, string> | undefined,
      zeroPiiNote: 'Zero-PII & Print Safety: บังคับ Paper=0 ในเว็บและไม่เก็บที่อยู่สมาชิกจริง',
    },
    {
      id: 'WORK_9',
      groupId: 'track-print-followup',
      title: bW9?.name ?? sW9?.name ?? 'WORK 9 จดหมายเฉพาะราย (1 สัญญา/ฉบับ)',
      workCode: 'WORK 9',
      lockStatus: bW9?.status ?? sW9?.status ?? 'IN_PROGRESS',
      progressPct: bW9?.progress ?? sW9?.progress ?? 80,
      defaultStatus: 'blocked',
      priority: 'สูงสุด',
      cutoffDay: 19,
      cutoffDays: [19],
      cutoffLabel: 'วันที่ 19 · รอบเตรียมชุด ธ.ค. 69',
      sourceLabel: `Drive S · ${sW9?.target_files ?? 22} ไฟล์ (ล่าสุด ${sW9?.latest ?? '2026-08-21'})`,
      runnerScript: bW9?.runner ?? sW9?.script ?? '-',
      stagingFolder: bW9?.output_hub ?? sW9?.staging ?? '-',
      target2026Folder: sW9?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'ความคืบหน้าบล็อก', value: `${bW9?.progress ?? 80}% (${bW9?.status ?? 'IN_PROGRESS'})` },
        { label: 'ไฟล์เป้าหมาย 2026', value: `${sW9?.target_files ?? 22} ไฟล์` },
        { label: 'อัปเดตปลายทางล่าสุด', value: sW9?.latest ?? '-' },
        { label: 'เกณฑ์ปิดบล็อก', value: 'WORK9_SPECIFIC_GATE (No 0.00 interest)' },
      ],
      handoffFlow: 'WORK 9 (จดหมายเฉพาะราย 1 สัญญา/ฉบับ) -> WORK 4 (พิมพ์ A6 EMS) -> ล็อก 100%',
      nextStep: bW9?.next_step ?? 'เติมยอดดอกเบี้ยค้างจริงและรันครบชุด ธ.ค. 69 เพื่อล็อก 100%',
      zeroPiiNote: 'Zero-PII: ห้ามแสดงยอดดอกเบี้ยหรือชื่อรายบุคคลบนเว็บ (จัดการที่ CMS-2 เท่านั้น)',
    },

    // Track 3: Deferral & Off-System (WORK 6–7–8–5)
    {
      id: 'WORK_6',
      groupId: 'track-deferral-offsystem',
      title: bW6?.name ?? sW6?.name ?? 'WORK 6 (OCR เช็คลิสต์เอกสารผ่อนผัน 21 ช่อง)',
      workCode: 'WORK 6',
      lockStatus: bW6?.status ?? sW6?.status ?? 'LOCKED',
      progressPct: bW6?.progress ?? sW6?.progress ?? 100,
      defaultStatus: 'done',
      priority: 'กลาง',
      cutoffDay: 20,
      cutoffDays: [20],
      cutoffLabel: 'วันที่ 20 · ก่อน Cutoff ผ่อนผัน',
      sourceLabel: `Locked Engine · ${bW6?.runner ?? sW6?.script ?? '-'}`,
      runnerScript: bW6?.runner ?? sW6?.script ?? '-',
      stagingFolder: bW6?.output_hub ?? sW6?.staging ?? '-',
      target2026Folder: sW6?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'สถานะล็อก', value: `${bW6?.status ?? 'LOCKED'} 100%` },
        { label: 'โครงสร้างเช็คลิสต์', value: '21 ช่องมาตรฐาน' },
        { label: 'Excel Cutoff Rule', value: 'DATA!I (1969/1970 = พ.ศ. 2569/2570)' },
        { label: 'ปลายทาง 2026', value: sW6?.target_2026 ?? '-' },
      ],
      handoffFlow: 'WORK 6 (เช็คลิสต์ผ่อนผัน 21 ช่อง) -> ก่อนวันที่ 20 -> WORK 7 / ผิดนัดเด้งกลับ WORK 1',
      nextStep: 'ตรวจเช็คลิสต์ก่อนส่งปรับค่างวดวันที่ 20 ตามสเปก WORK6_LOCKED_STANDARD_SPEC.md',
      zeroPiiNote: 'Zero-PII: แสดงเฉพาะเมตาดาต้าสคริปต์และสถานะล็อก',
    },
    {
      id: 'WORK_7',
      groupId: 'track-deferral-offsystem',
      title: sW7?.name ?? 'WORK 7 ส่งปรับค่างวดหลังอนุมัติ',
      workCode: 'WORK 7',
      lockStatus: sW7?.status ?? 'MANUAL',
      progressPct: sW7?.progress ?? 45,
      defaultStatus: 'todo',
      priority: 'สูงสุด',
      cutoffDay: 20,
      cutoffDays: [20],
      cutoffLabel: 'ก่อนวันที่ 20 · ส่งปรับค่างวด',
      sourceLabel: `Manual · ${sW7?.script ?? 'ทำมือจากชีต DATA อนุมัติผ่อนผัน'}`,
      runnerScript: sW7?.script ?? '-',
      stagingFolder: sW7?.staging ?? '-',
      target2026Folder: sW7?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'ความคืบหน้าสายงาน', value: `${sW7?.progress ?? 45}%` },
        { label: 'สถานะปฏิบัติการ', value: sW7?.status ?? 'MANUAL' },
        { label: 'จุดพักตรวจ', value: sW7?.staging ?? '-' },
        { label: 'ปลายทาง 2026', value: sW7?.target_2026 ?? '-' },
      ],
      handoffFlow: 'WORK 6 (อนุมัติผ่อนผัน) -> WORK 7 (ส่งปรับค่างวดก่อน 20) -> มีผลเดือนถัดไป',
      nextStep: 'ตรวจสอบรายการอนุมัติในชีต DATA ก่อนเส้นตายวันที่ 20 ของทุกเดือน',
      zeroPiiNote: 'Zero-PII: ไม่มีข้อมูลสัญญาหรือยอดค่างวดรายบุคคล',
    },
    {
      id: 'WORK_8',
      groupId: 'track-deferral-offsystem',
      title: sW8?.name ?? 'WORK 8 ส่งหักนอกระบบ & มาตรการพิเศษ',
      workCode: 'WORK 8',
      lockStatus: sW8?.status ?? 'MANUAL',
      progressPct: sW8?.progress ?? 30,
      defaultStatus: 'todo',
      priority: 'กลาง',
      cutoffDay: null,
      cutoffDays: [],
      cutoffLabel: 'เฉพาะรอบ (ไม่มีวันตายตัว)',
      sourceLabel: `Manual · ${sW8?.target_2026 ?? '2026 ส่งหักนอกระบบ + มาตรการ'}`,
      runnerScript: sW8?.script ?? 'ทำมือเฉพาะรอบ',
      stagingFolder: sW8?.staging ?? '—',
      target2026Folder: sW8?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'ความคืบหน้าสายงาน', value: `${sW8?.progress ?? 30}%` },
        { label: 'โหมดงาน', value: sW8?.status ?? 'MANUAL' },
        { label: 'เส้นทางตีกลับ', value: 'หักไม่ผ่าน -> WORK 3 -> WORK 1' },
        { label: 'ปลายทาง 2026', value: sW8?.target_2026 ?? '-' },
      ],
      handoffFlow: 'WORK 8 (หักนอกระบบ/ธนาคาร) -> ไม่ผ่านวนกลับ WORK 3 -> WORK 1',
      nextStep: 'เตรียมล็อกสเตจต่อหลังปิดบล็อก WORK 2 / 3 / 7',
      zeroPiiNote: 'Zero-PII: บันทึกเฉพาะสถานะกระบวนการและโฟลเดอร์ปลายทาง',
    },
    {
      id: 'WORK_5',
      groupId: 'track-deferral-offsystem',
      title: sW5?.name ?? 'WORK 5 ทะเบียนส่งงานออก (พักไว้)',
      workCode: 'WORK 5',
      lockStatus: sW5?.status ?? 'ON_HOLD',
      progressPct: sW5?.progress ?? 15,
      defaultStatus: 'blocked',
      priority: 'ต่ำ',
      cutoffDay: null,
      cutoffDays: [],
      cutoffLabel: 'พักไว้ตามนโยบาย (ไม่มีวันตายตัว)',
      sourceLabel: `Hold · ${sW5?.staging ?? '05_งานส่งออก_สั่งงานนธี'}`,
      runnerScript: sW5?.script ?? 'พักการพัฒนาตามนโยบาย',
      stagingFolder: sW5?.staging ?? '-',
      target2026Folder: sW5?.target_2026 ?? '-',
      snapshotMetrics: [
        { label: 'สถานะนโยบาย', value: sW5?.status ?? 'ON_HOLD' },
        { label: 'ความคืบหน้าเดิม', value: `${sW5?.progress ?? 15}%` },
        { label: 'จุดพักตรวจ', value: sW5?.staging ?? '-' },
        { label: 'ปลายทาง 2026', value: sW5?.target_2026 ?? '-' },
      ],
      handoffFlow: 'ON_HOLD (คงทะเบียนอ้างอิง — ไม่รันอัตโนมัติ)',
      nextStep: 'พักการพัฒนาไว้ตามนโยบายจนกว่าเจ้าของระบบจะสั่งเปิดบล็อก',
      zeroPiiNote: 'Zero-PII: คงสถานะอ้างอิงโครงสร้างเท่านั้น',
    },

    // Track 4: Gateway, Sync & Governance
    {
      id: 'SYNC_2026',
      groupId: 'track-gateway-governance',
      title: bSync?.name ?? 'ซิงก์โฟลเดอร์ 2026 (One-Way Sync)',
      workCode: 'SYNC 2026',
      lockStatus: bSync?.status ?? 'LOCKED',
      progressPct: bSync?.progress ?? 100,
      defaultStatus: 'done',
      priority: 'กลาง',
      cutoffDay: null,
      cutoffDays: [],
      cutoffLabel: 'ซิงก์ตามคำสั่ง (ไม่มีวันตายตัว)',
      sourceLabel: `Write-Gate S4 · ${st4?.files ?? 1038} ไฟล์ (ล่าสุด ${st4?.latest ?? '2026-12-09'}) · S1 ${st1?.files ?? 46} ไฟล์`,
      runnerScript: bSync?.runner ?? '2026_UPDATE_SYSTEM\\crd_updater.py',
      stagingFolder: st1?.folder ?? '00_MASTER_SOURCE',
      target2026Folder: st4?.folder ?? '2026 (Write-Gate)',
      snapshotMetrics: [
        { label: 'S1 ต้นทางสด', value: `${st1?.files ?? 46} ไฟล์ (${st1?.latest ?? '-'})` },
        { label: 'S4 ปลายทาง 2026', value: `${st4?.files ?? 1038} ไฟล์ (${st4?.latest ?? '-'})` },
        { label: 'Launcher', value: bSync?.launcher ?? 'อัปเดตข้อมูล 2026.cmd' },
        { label: 'Write-Gate Lock', value: 'Owner Only (One-Way Read-Only Source)' },
      ],
      handoffFlow: 'S1 ต้นทางสด (Read-Only) -> S3 จุดพักตรวจ -> Owner Approval -> S4 2026 (Write-Gate)',
      nextStep: 'คง Source Read-Only 100% และห้ามเขียนลง S:\\@ฝ่ายสมาชิกสัมพันธ์\\2026 โดยไม่ได้รับอนุมัติ',
      zeroPiiNote: 'Zero-PII: แสดงเฉพาะจำนวนไฟล์รวมของสถานี S1–S4',
    },
    {
      id: 'CRD_WEB',
      groupId: 'track-gateway-governance',
      title: bWeb?.name ?? 'ศูนย์ควบคุมเว็บ & Pre-Lock Gates (crd.nateework.cloud)',
      workCode: 'CRD WEB',
      lockStatus: bWeb?.status ?? 'INTEGRATION',
      progressPct: bWeb?.progress ?? 60,
      defaultStatus: 'review',
      priority: 'สูง',
      cutoffDay: null,
      cutoffDays: [],
      cutoffLabel: 'เฝ้าระวังต่อเนื่อง (ไม่มีวันตายตัว)',
      sourceLabel: `Repo · ${bWeb?.repo ?? 'm3c07n05-code/Work-space-aap'} · ${workLockManifestRaw.pre_lock_automated_gates.length} Gates`,
      runnerScript: 'api/crd-gateway.ts + 4 Pre-Lock Automated Gates',
      stagingFolder: 'src/data/workLockManifest.json + crdSystemSnapshot.json',
      target2026Folder: 'Vercel Production (crd.nateework.cloud)',
      snapshotMetrics: [
        { label: 'Canonical Repo', value: bWeb?.repo ?? 'm3c07n05-code/Work-space-aap' },
        { label: 'Pre-Lock Gates', value: `${workLockManifestRaw.pre_lock_automated_gates.length} ข้อ (Active)` },
        { label: 'Write-Gate Locked Paths', value: `${workLockManifestRaw.policy.write_gate_locked_paths.length} พาธ` },
        { label: 'Manifest Schema', value: `v${workLockManifestRaw.schema_version}` },
      ],
      handoffFlow: 'Manifest + Snapshot -> Fail-Closed Gateway -> Pre-Lock 4 Gates -> Deploy Main',
      nextStep: bWeb?.next_step ?? 'แสดง workLockManifest.json และควบคุมงานหลังบ้านบนเว็บให้ครบถ้วน',
      zeroPiiNote: 'Zero-PII & Zero-Secrets: Token เก็บใน sessionStorage เท่านั้น ไม่มี Secrets ใน repo',
    },
  ];

  const items: BackOfficeTaskItem[] = rawItems.map((item) => ({
    ...item,
    status: statusOverrides[item.id] ?? item.defaultStatus,
  }));

  const groupMeta: Array<Omit<BackOfficeTrackGroup, 'items'>> = [
    {
      id: 'track-core-spine',
      title: 'สายงานหลัก & ประสานงาน (Core Spine · COORD / WORK 1–2)',
      subtitle: 'ดึงเมล 10 สาขา -> ฐานสะสม Mem_ID -> สรุปพ้นสมาชิกภาพ',
      accentBorderClass: 'border-l-indigo-500',
      badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
    },
    {
      id: 'track-print-followup',
      title: 'พิมพ์จดหมาย & ติดตามหนี้ (Print & Follow-up · WORK 3–4–9)',
      subtitle: 'ติดตามหนี้ 077, จดหมายเฉพาะราย WORK 9 และคิวพิมพ์ EMS A6 (Paper = 0)',
      accentBorderClass: 'border-l-sky-500',
      badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
    },
    {
      id: 'track-deferral-offsystem',
      title: 'ผ่อนผัน & นอกระบบ (Deferral & Off-System · WORK 6–7–8–5)',
      subtitle: 'เช็คลิสต์ผ่อนผัน 21 ช่อง, ปรับค่างวดก่อน 20, หักนอกระบบ และทะเบียนพักไว้',
      accentBorderClass: 'border-l-amber-500',
      badgeClass: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/25',
    },
    {
      id: 'track-gateway-governance',
      title: 'ซิงก์ข้อมูล, Gateway & Pre-Lock Gates',
      subtitle: 'คุม One-Way Sync สถานี S1–S4, Fail-Closed Gateway และ 4 Automated Gates',
      accentBorderClass: 'border-l-emerald-500',
      badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    },
  ];

  const groups: BackOfficeTrackGroup[] = groupMeta.map((meta) => ({
    ...meta,
    items: items.filter((item) => item.groupId === meta.id),
  }));

  const cutoffSchedules: BackOfficeCutoffScheduleItem[] = FIXED_CRD_CYCLE_DAYS.map((day) => {
    const calculation = calculateMonthlyCutoff(reportMonth, { defaultDay: day });
    const meta = CUTOFF_DAY_METADATA[day];
    const tasks = items.filter((item) => item.cutoffDays.includes(day));
    return {
      day,
      title: meta.title,
      description: meta.description,
      calculation,
      tasks,
    };
  });

  const unscheduledTasks = items.filter((item) => item.cutoffDays.length === 0);
  const calendarCells = buildMonthCalendarCells(reportMonth, cutoffSchedules);

  const byId = Object.fromEntries(items.map((it) => [it.id, it])) as Record<
    string,
    BackOfficeTaskItem
  >;

  const pipelines: BackOfficePipelineStage[] = [
    {
      id: 'pipe-term-spine',
      flowTitle: 'สายพ้นสมาชิกภาพ (1 Mem_ID Spine)',
      workChain: 'WORK 1 -> WORK 4 -> WORK 2',
      cutoffTag: 'วันที่ 7 / วันที่ 21',
      statusBadge: `${kpis.resolved_members} มติแล้ว · ${kpis.overdue_ready_members} ส่งพ้น`,
      toneClass: 'border-indigo-200/90 bg-indigo-50/55 dark:border-indigo-700/60 dark:bg-indigo-950/25',
      nodes: [
        {
          itemId: 'WORK_1',
          code: 'WORK 1',
          label: 'รวบรวม & มติ คณง.',
          metric: `${kpis.total_members} ราย / ${kpis.total_contracts} สัญญา`,
          lockStatus: byId.WORK_1.lockStatus,
        },
        {
          itemId: 'WORK_4',
          code: 'WORK 4',
          label: 'พิมพ์ใบฟ้า EMS A6',
          metric: `${gLetters?.files ?? 22} ไฟล์ (Paper=0)`,
          lockStatus: byId.WORK_4.lockStatus,
        },
        {
          itemId: 'WORK_2',
          code: 'WORK 2',
          label: 'สรุปพ้นจริงหลังมติ',
          metric: `${kpis.terminated_members} พ้นจริง`,
          lockStatus: byId.WORK_2.lockStatus,
        },
      ],
    },
    {
      id: 'pipe-debt-followup',
      flowTitle: 'สายติดตามหนี้ 077',
      workChain: 'WORK 3 -> WORK 4 / WORK 1',
      cutoffTag: 'วันที่ 19 (ก่อน Cutoff 20)',
      statusBadge: `คืบหน้า ${byId.WORK_3.progressPct}%`,
      toneClass: 'border-sky-200/90 bg-sky-50/55 dark:border-sky-700/60 dark:bg-sky-950/25',
      nodes: [
        {
          itemId: 'COORD',
          code: 'COORD',
          label: 'รับไฟล์ 10 สาขา',
          metric: `${work1LiveStatusRaw.branch_files_total} ไฟล์`,
          lockStatus: byId.COORD.lockStatus,
        },
        {
          itemId: 'WORK_3',
          code: 'WORK 3',
          label: 'ติดตามหนี้ 7 หมวด',
          metric: `AUTO_SYNC ${byId.WORK_3.progressPct}%`,
          lockStatus: byId.WORK_3.lockStatus,
        },
        {
          itemId: 'WORK_4',
          code: 'WORK 4',
          label: 'ออกใบแจ้ง/EMS หรือเข้า W1',
          metric: '1 Set / Draft-Only',
          lockStatus: byId.WORK_4.lockStatus,
        },
      ],
    },
    {
      id: 'pipe-deferral',
      flowTitle: 'สายผ่อนผัน & ปรับค่างวด',
      workChain: 'WORK 6 -> WORK 7 -> 20th Cutoff',
      cutoffTag: 'วันที่ 20 (BOT Adjusted)',
      statusBadge: 'DATA!I พ.ศ. 2569/2570',
      toneClass: 'border-amber-200/90 bg-amber-50/55 dark:border-amber-700/60 dark:bg-amber-950/25',
      nodes: [
        {
          itemId: 'WORK_6',
          code: 'WORK 6',
          label: 'OCR เช็คลิสต์ 21 ช่อง',
          metric: 'LOCKED 100%',
          lockStatus: byId.WORK_6.lockStatus,
        },
        {
          itemId: 'WORK_7',
          code: 'WORK 7',
          label: 'ส่งปรับค่างวดก่อน 20',
          metric: `MANUAL ${byId.WORK_7.progressPct}%`,
          lockStatus: byId.WORK_7.lockStatus,
        },
      ],
    },
    {
      id: 'pipe-offsystem',
      flowTitle: 'สายหักนอกระบบ & มาตรการพิเศษ',
      workChain: 'WORK 8 -> WORK 3 -> WORK 1',
      cutoffTag: 'เฉพาะรอบ',
      statusBadge: `MANUAL ${byId.WORK_8.progressPct}%`,
      toneClass: 'border-slate-200/90 bg-slate-50/75 dark:border-slate-700/60 dark:bg-slate-900/40',
      nodes: [
        {
          itemId: 'WORK_8',
          code: 'WORK 8',
          label: 'ส่งหักนอกระบบ',
          metric: `${byId.WORK_8.progressPct}%`,
          lockStatus: byId.WORK_8.lockStatus,
        },
        {
          itemId: 'WORK_3',
          code: 'WORK 3',
          label: 'ติดตามยอดค้าง',
          metric: `${byId.WORK_3.progressPct}%`,
          lockStatus: byId.WORK_3.lockStatus,
        },
        {
          itemId: 'WORK_1',
          code: 'WORK 1',
          label: 'เข้าเกณฑ์พ้นสมาชิกภาพ',
          metric: `${kpis.pending_members} รอมติ`,
          lockStatus: byId.WORK_1.lockStatus,
        },
      ],
    },
    {
      id: 'pipe-work9',
      flowTitle: 'สายจดหมายเฉพาะราย (1 สัญญา/ฉบับ)',
      workChain: 'WORK 9 -> WORK 4',
      cutoffTag: 'วันที่ 19 / ธ.ค. 69',
      statusBadge: `IN_PROGRESS ${byId.WORK_9.progressPct}%`,
      toneClass: 'border-rose-200/90 bg-rose-50/55 dark:border-rose-700/60 dark:bg-rose-950/25',
      nodes: [
        {
          itemId: 'WORK_9',
          code: 'WORK 9',
          label: 'จัดทำจดหมายเฉพาะราย',
          metric: `${sW9?.target_files ?? 22} ไฟล์ (${byId.WORK_9.progressPct}%)`,
          lockStatus: byId.WORK_9.lockStatus,
        },
        {
          itemId: 'WORK_4',
          code: 'WORK 4',
          label: 'พิมพ์ EMS A6 1 ชุด',
          metric: 'Single-Target Script',
          lockStatus: byId.WORK_4.lockStatus,
        },
      ],
    },
  ];

  const lockedBlocksCount = workLockManifestRaw.blocks.filter((b) => b.status === 'LOCKED').length;

  return {
    reportMonth,
    snapshotUpdatedAt: crdSystemSnapshotRaw.updated_at,
    manifestUpdatedAt: workLockManifestRaw.updated_at,
    zeroPiiVerified,
    summary: {
      totalItems: items.length,
      doneCount: items.filter((i) => i.status === 'done').length,
      pendingCount: items.filter((i) => i.status !== 'done').length,
      dueSoonCount: items.filter((i) => i.status !== 'done' && isTaskDueSoon(i)).length,
      lockedBlocksCount,
      totalManifestBlocks: workLockManifestRaw.blocks.length,
      station1Files: st1?.files ?? 46,
      station4Files: st4?.files ?? 1038,
      station4Latest: st4?.latest ?? '2026-12-09',
      branchFilesTotal: work1LiveStatusRaw.branch_files_total,
      branchesWithW1: work1LiveStatusRaw.branches_with_w1,
      missingBranches: work1LiveStatusRaw.missing_branches,
      work1Members: kpis.total_members,
      work1Contracts: kpis.total_contracts,
      work1Resolved: kpis.resolved_members,
      work1Pending: kpis.pending_members,
      work1OverdueReady: kpis.overdue_ready_members,
      work9TargetFiles: sW9?.target_files ?? 22,
    },
    groups,
    items,
    cutoffSchedules,
    unscheduledTasks,
    calendarCells,
    pipelines,
    preLockGates: workLockManifestRaw.pre_lock_automated_gates,
  };
}
