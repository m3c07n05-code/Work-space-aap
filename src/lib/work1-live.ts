import liveStatusRaw from '@/data/work1LiveStatus.json';
import resolutionSnapshotRaw from '@/data/work1ResolutionSnapshot.json';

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
  committee_resolved?: number;
  committee_pending?: number;
  committee_terminated?: number;
  committee_not_terminated?: number;
  committee_snapshot_at?: string;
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
  committeeTerminated: number | null;
  committeeNotTerminated: number | null;
  committeeSnapshotAt: string | null;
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
    committeeTerminated:
      typeof raw.committee_terminated === 'number' ? raw.committee_terminated : null,
    committeeNotTerminated:
      typeof raw.committee_not_terminated === 'number' ? raw.committee_not_terminated : null,
    committeeSnapshotAt: raw.committee_snapshot_at ?? null,
  };
}

export function getWork1Summary(): Work1Summary {
  return summarizeWork1(liveStatusRaw as unknown as Work1LiveRaw);
}

/* ---------- WORK 1 V2 Resolution Pre-Computed Zero-PII Snapshot ---------- */

export const RESOLUTION_BUCKET_ORDER = [
  '0_รอมติ',
  '1_พ้นจริงแล้ว',
  '2_ชะลอ/ชำระหลังมติ',
  '3_รอติดตาม (ยังไม่ชำระ)',
  '4_ครบเกณฑ์ส่งพ้นจริง',
] as const;

export type ResolutionBucketCode = (typeof RESOLUTION_BUCKET_ORDER)[number];
export type ResolutionGroupKey = 'pm_only' | 'pm_plus_other';
export type ResolutionGroupFilter = 'all' | ResolutionGroupKey;

export interface BucketCount {
  members: number;
  contracts: number;
}

export interface SnapshotBucketDef {
  code: ResolutionBucketCode;
  slug: string;
  label: string;
  members: number;
  contracts: number;
  pct_members: number;
  by_group: Record<ResolutionGroupKey, BucketCount>;
}

export interface SnapshotGroupDef {
  id: ResolutionGroupKey;
  label: string;
  members: number;
  contracts: number;
  buckets: Record<ResolutionBucketCode, BucketCount>;
}

export interface SnapshotMonthDef {
  month_key: string;
  label: string;
  members: number;
  contracts: number;
  rounds_count: number;
  buckets: Record<ResolutionBucketCode, BucketCount>;
}

export interface SnapshotRoundDef {
  id: string;
  round_label: string;
  meeting_date: string;
  month_key: string;
  month_label: string;
  members: number;
  contracts: number;
  buckets: Record<ResolutionBucketCode, BucketCount>;
  by_group: Record<
    ResolutionGroupKey,
    {
      members: number;
      contracts: number;
      buckets: Record<ResolutionBucketCode, BucketCount>;
    }
  >;
}

export interface Work1ResolutionSnapshot {
  schema_version: string;
  zero_pii: boolean;
  source_file: string;
  generated_at: string;
  threshold_days: number;
  kpis: {
    total_members: number;
    total_contracts: number;
    resolved_members: number;
    pending_members: number;
    terminated_members: number;
    resolved_not_terminated_members: number;
    paid_after_resolution_members: number;
    monitoring_members: number;
    overdue_ready_members: number;
  };
  buckets: SnapshotBucketDef[];
  groups: SnapshotGroupDef[];
  months: SnapshotMonthDef[];
  rounds: SnapshotRoundDef[];
}

export interface ResolutionFilterState {
  group: ResolutionGroupFilter;
  roundId: string;
  monthKey: string;
}

export interface FilteredBucketSummary {
  code: ResolutionBucketCode;
  slug: string;
  label: string;
  members: number;
  contracts: number;
  pct: number;
}

export interface FilteredResolutionOverview {
  totalMembers: number;
  totalContracts: number;
  contextLabel: string;
  buckets: FilteredBucketSummary[];
}

export interface RoundDrilldownRow {
  id: string;
  roundLabel: string;
  meetingDate: string;
  monthKey: string;
  monthLabel: string;
  members: number;
  contracts: number;
  pmOnly: BucketCount;
  pmPlusOther: BucketCount;
}

export function getWork1ResolutionSnapshot(): Work1ResolutionSnapshot {
  return resolutionSnapshotRaw as unknown as Work1ResolutionSnapshot;
}

function zeroBucketsRecord(): Record<ResolutionBucketCode, BucketCount> {
  return {
    '0_รอมติ': { members: 0, contracts: 0 },
    '1_พ้นจริงแล้ว': { members: 0, contracts: 0 },
    '2_ชะลอ/ชำระหลังมติ': { members: 0, contracts: 0 },
    '3_รอติดตาม (ยังไม่ชำระ)': { members: 0, contracts: 0 },
    '4_ครบเกณฑ์ส่งพ้นจริง': { members: 0, contracts: 0 },
  };
}

function getGroupLabel(group: ResolutionGroupFilter): string {
  if (group === 'pm_only') return 'พ้น พม.';
  if (group === 'pm_plus_other') return 'พ้น พม+สัญญาอื่น';
  return 'ทั้งหมด';
}

export function computeResolutionOverview(
  snapshot: Work1ResolutionSnapshot,
  filter: ResolutionFilterState
): FilteredResolutionOverview {
  const { group, roundId, monthKey } = filter;
  const groupTag = getGroupLabel(group);

  let bucketMap: Record<ResolutionBucketCode, BucketCount> = zeroBucketsRecord();
  let totalMembers = 0;
  let totalContracts = 0;
  let contextParts: string[] = [groupTag];
  let useExactSnapshotPct = false;

  if (roundId !== 'all') {
    const round = snapshot.rounds.find((r) => r.id === roundId);
    if (round) {
      contextParts.push(round.round_label);
      if (group === 'all') {
        bucketMap = round.buckets;
        totalMembers = round.members;
        totalContracts = round.contracts;
      } else {
        const gd = round.by_group[group];
        bucketMap = gd.buckets;
        totalMembers = gd.members;
        totalContracts = gd.contracts;
      }
    }
  } else if (monthKey !== 'all') {
    const month = snapshot.months.find((m) => m.month_key === monthKey);
    if (month) {
      contextParts.push(`เดือน ${month.label}`);
      if (group === 'all') {
        bucketMap = month.buckets;
        totalMembers = month.members;
        totalContracts = month.contracts;
      } else {
        const matchingRounds = snapshot.rounds.filter((r) => r.month_key === monthKey);
        for (const round of matchingRounds) {
          const gd = round.by_group[group];
          totalMembers += gd.members;
          totalContracts += gd.contracts;
          for (const code of RESOLUTION_BUCKET_ORDER) {
            bucketMap[code].members += gd.buckets[code]?.members ?? 0;
            bucketMap[code].contracts += gd.buckets[code]?.contracts ?? 0;
          }
        }
      }
    }
  } else if (group === 'all') {
    useExactSnapshotPct = true;
    totalMembers = snapshot.kpis.total_members;
    totalContracts = snapshot.kpis.total_contracts;
    contextParts = ['ทั้งหมด · ทุกรอบมติ (40 รอบ)'];
    for (const b of snapshot.buckets) {
      bucketMap[b.code] = { members: b.members, contracts: b.contracts };
    }
  } else {
    const grp = snapshot.groups.find((g) => g.id === group);
    contextParts.push('ทุกรอบมติ (40 รอบ)');
    if (grp) {
      bucketMap = grp.buckets;
      totalMembers = grp.members;
      totalContracts = grp.contracts;
    }
  }

  const buckets: FilteredBucketSummary[] = snapshot.buckets.map((def) => {
    const counts = bucketMap[def.code] ?? { members: 0, contracts: 0 };
    const pct = useExactSnapshotPct
      ? def.pct_members
      : totalMembers > 0
        ? Number(((counts.members / totalMembers) * 100).toFixed(1))
        : 0;
    return {
      code: def.code,
      slug: def.slug,
      label: def.label,
      members: counts.members,
      contracts: counts.contracts,
      pct,
    };
  });

  return {
    totalMembers,
    totalContracts,
    contextLabel: contextParts.join(' · '),
    buckets,
  };
}

export function getRoundDrilldownForBucket(
  snapshot: Work1ResolutionSnapshot,
  bucketCode: ResolutionBucketCode,
  filter: ResolutionFilterState
): RoundDrilldownRow[] {
  const rows: RoundDrilldownRow[] = [];

  for (const round of snapshot.rounds) {
    if (filter.roundId !== 'all' && round.id !== filter.roundId) continue;
    if (filter.roundId === 'all' && filter.monthKey !== 'all' && round.month_key !== filter.monthKey) {
      continue;
    }

    const pmOnly = round.by_group.pm_only.buckets[bucketCode] ?? { members: 0, contracts: 0 };
    const pmPlusOther =
      round.by_group.pm_plus_other.buckets[bucketCode] ?? { members: 0, contracts: 0 };
    const total = round.buckets[bucketCode] ?? { members: 0, contracts: 0 };

    const activeCount =
      filter.group === 'pm_only'
        ? pmOnly
        : filter.group === 'pm_plus_other'
          ? pmPlusOther
          : total;

    if (activeCount.members === 0 && activeCount.contracts === 0) continue;

    rows.push({
      id: round.id,
      roundLabel: round.round_label,
      meetingDate: round.meeting_date,
      monthKey: round.month_key,
      monthLabel: round.month_label,
      members: activeCount.members,
      contracts: activeCount.contracts,
      pmOnly,
      pmPlusOther,
    });
  }

  return rows;
}
