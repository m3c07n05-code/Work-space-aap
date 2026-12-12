import liveStatusRaw from '@/data/work1LiveStatus.json';

/** Zero-PII: ข้อมูลระดับสาขา/ยอดรวมเท่านั้น (สร้างโดย CMS-2) */
export interface Work1BranchRow {
  row_id: string;
  branch: string;
  total_files: number;
  w1_files: number;
  status: string;
}

export interface Work1LiveRaw {
  run_id?: string;
  run_time?: string;
  report_month?: string;
  rebuild_status?: string;
  status_level?: string;
  agenda_441?: number;
  agenda_442?: number;
  total_cases?: number;
  branches?: Work1BranchRow[];
  // ฟิลด์ Stage 2 (ยังไม่มีในไฟล์ปัจจุบัน — ต้องให้ CMS-2 สร้างเพิ่ม)
  committee_resolved?: number;
  committee_pending?: number;
}

export type BranchState = 'w1' | 'other' | 'none';

export const BRANCH_STATE_LABEL: Record<BranchState, string> = {
  w1: 'ส่ง WORK 1 แล้ว',
  other: 'ส่งงานอื่นแล้ว·รอตรวจ WORK 1',
  none: 'ยังไม่ส่ง',
};

export const TOTAL_BRANCHES = 10;

const TEST_BRANCH_PATTERN = /ทดสอบ|neovibes/i;

export function classifyBranch(b: Work1BranchRow): BranchState {
  if ((b.w1_files ?? 0) > 0) return 'w1';
  if ((b.total_files ?? 0) > 0) return 'other';
  return 'none';
}

export interface Work1Summary {
  runId: string | null;
  runTime: string | null;
  reportMonth: string | null;
  statusLevel: string;
  engineStatus: string | null;
  agenda441: number | null;
  agenda442: number | null;
  totalCases: number | null;
  /** ส่ง WORK 1: นับเฉพาะ w1_files > 0 (หน่วย: สาขา) */
  sentW1: number;
  /** ส่งเมลรวม: total_files > 0 (หน่วย: สาขา) */
  sentAny: number;
  branches: Array<Work1BranchRow & { state: BranchState }>;
  committeeResolved: number | null;
  committeePending: number | null;
}

export function summarizeWork1(raw: Work1LiveRaw): Work1Summary {
  const rows = (raw.branches ?? []).filter((b) => !TEST_BRANCH_PATTERN.test(b.branch ?? ''));
  const branches = rows.map((b) => ({ ...b, state: classifyBranch(b) }));
  return {
    runId: raw.run_id ?? null,
    runTime: raw.run_time ?? null,
    reportMonth: raw.report_month ?? null,
    statusLevel: raw.status_level ?? 'Documented',
    engineStatus: raw.rebuild_status ?? null,
    agenda441: typeof raw.agenda_441 === 'number' ? raw.agenda_441 : null,
    agenda442: typeof raw.agenda_442 === 'number' ? raw.agenda_442 : null,
    totalCases: typeof raw.total_cases === 'number' ? raw.total_cases : null,
    sentW1: branches.filter((b) => b.state === 'w1').length,
    sentAny: branches.filter((b) => b.state !== 'none').length,
    branches,
    committeeResolved: typeof raw.committee_resolved === 'number' ? raw.committee_resolved : null,
    committeePending: typeof raw.committee_pending === 'number' ? raw.committee_pending : null,
  };
}

export function getWork1Summary(): Work1Summary {
  return summarizeWork1(liveStatusRaw as unknown as Work1LiveRaw);
}
