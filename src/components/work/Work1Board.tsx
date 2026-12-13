import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, Info } from 'lucide-react';
import {
  BRANCH_STATE_LABEL,
  TOTAL_BRANCHES,
  getWork1Summary,
  type BranchState,
} from '@/lib/work1-live';
import { setActiveWorkId } from '@/lib/crd-work-store';
import { dispatchBoardTab, focusBoardElement } from '@/lib/board-tabs';
import Work1ResolutionExplorer from '@/components/work/Work1ResolutionExplorer';

const STATE_CLASS: Record<BranchState, string> = {
  w1: 'bg-emerald-600 text-white',
  other: 'bg-amber-100 text-amber-900',
  none: 'bg-slate-200 text-slate-800',
};

function Counter({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="bento-card px-4 py-3 md:px-5 md:py-4 lg:px-6 lg:py-5 min-w-0">
      <span className="text-xs md:text-sm font-semibold text-muted-foreground block truncate">{label}</span>
      <span className="text-2xl md:text-3xl lg:text-[34px] font-bold font-mono tabular-nums text-foreground leading-tight block mt-0.5 md:mt-1">{value}</span>
      <span className="text-[11px] md:text-xs lg:text-sm text-muted-foreground block mt-0.5 md:mt-1">{hint}</span>
    </div>
  );
}

/** แถบตัวเลขจริงของ WORK 1 (แทนตัวเลขแข็งเดิม) — อ่านจาก work1LiveStatus.json */
export function Work1KpiStrip(): React.ReactElement {
  const s = useMemo(getWork1Summary, []);
  return (
    <div data-front-kpi-strip className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 xl:gap-5">
      <Counter label="ส่ง WORK 1" value={`${s.sentW1}/${TOTAL_BRANCHES}`} hint="หน่วย: สาขา" />
      <Counter label="ส่งเมลรวม" value={`${s.sentAny}/${TOTAL_BRANCHES}`} hint="หน่วย: สาขา" />
      <Counter
        label="เคสรอตรวจ (หน่วย: ราย)"
        value={s.totalCases === null ? '—' : String(s.totalCases)}
        hint={`4.4.1 = ${s.agenda441 ?? '—'} · 4.4.2 = ${s.agenda442 ?? '—'}`}
      />
      <Counter label="สถานะข้อมูล" value={s.statusLevel} hint={s.runTime ? `ดึงล่าสุด ${s.runTime}` : 'ยังไม่มีเวลาดึง'} />
    </div>
  );
}

export interface Work1BoardProps {
  /** แสดงแถบ KPI ด้านบน (ค่าเริ่มต้น true; ส่ง false เมื่อฝังใน WORK 1–9 เพื่อลดการซ้ำซ้อน) */
  showKpi?: boolean;
  /** callback เมื่อกดปุ่ม "ไปขั้น WORK 2" */
  onSelectWork2?: () => void;
}

/** แท็บ WORK 1: Stage 1 รับเข้า/ตรวจ 10 สาขา → Stage 2 มติ คณง. ส่งต่อ WORK 2–4 */
export default function Work1Board({
  showKpi = true,
  onSelectWork2,
}: Work1BoardProps): React.ReactElement {
  const s = useMemo(getWork1Summary, []);

  return (
    <div className="space-y-6">
      {showKpi && <Work1KpiStrip />}

      <section className="bento-card p-5 md:p-6 lg:p-7 space-y-3 md:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg lg:text-xl font-bold text-foreground">
            ขั้น 1 · รับเข้าและตรวจ 10 สาขา
          </h2>
          <span className="text-xs md:text-sm font-mono text-muted-foreground">
            รอบ {s.reportMonth ?? '—'} · {s.runId ?? '—'}
          </span>
        </div>
        <p className="text-xs md:text-sm lg:text-[15px] text-muted-foreground">
          สถานะข้อมูล (ตามบันได): <strong>{s.statusLevel}</strong>
          {s.engineStatus ? ` · เครื่องยนต์รายงาน: ${s.engineStatus}` : ''}
        </p>

        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3 lg:gap-4" aria-label="สถานะรายสาขา">
          {s.branches.map((b) => (
            <li
              key={b.row_id}
              className="rounded-xl border border-border bg-card/80 p-3 md:p-4 flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="font-semibold text-sm md:text-[15px] lg:text-base text-foreground">{b.branch}</div>
                <div className="text-[11px] md:text-xs lg:text-sm text-muted-foreground tabular-nums mt-0.5">
                  ไฟล์รวม {b.total_files} · ไฟล์ WORK 1 {b.w1_files}
                </div>
              </div>
              <span className={`px-2.5 py-1 md:px-3.5 md:py-1.5 rounded-full text-[11px] md:text-xs lg:text-sm font-semibold shrink-0 ${STATE_CLASS[b.state]}`}>
                {BRANCH_STATE_LABEL[b.state]}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-[11px] md:text-xs lg:text-sm text-muted-foreground inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" /> ไม่นับศูนย์ทดสอบ · ตัวเลขเป็นรายสาขา ไม่ปนกับรายคน/รายสัญญา
        </p>
      </section>

      <section className="bento-card p-5 md:p-6 lg:p-7 space-y-4 md:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg lg:text-xl font-bold text-foreground">
            ขั้น 2 · มติ คณง. และส่งต่อ WORK 2–4
          </h2>
          {s.committeeSnapshotAt && (
            <span className="text-[11px] md:text-xs lg:text-sm font-mono text-muted-foreground tabular-nums">
              มติ ณ {s.committeeSnapshotAt}
            </span>
          )}
        </div>
        {s.committeeResolved === null && s.committeePending === null ? (
          <div className="rounded-xl border border-dashed border-border p-4 md:p-5 text-xs md:text-sm text-muted-foreground space-y-1">
            <div className="font-semibold text-foreground">ยังไม่มีข้อมูลจาก CMS-2</div>
            <div>
              ต้องให้ตัวสร้างข้อมูล (build_hub_snapshot.py) เพิ่มฟิลด์รวม:{' '}
              <code>committee_resolved</code>, <code>committee_pending</code>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 xl:gap-5">
            <Counter label="มีมติ คณง. แล้ว" value={String(s.committeeResolved ?? '—')} hint="หน่วย: ราย" />
            <Counter label="รอมติ คณง." value={String(s.committeePending ?? '—')} hint="หน่วย: ราย" />
            <Counter label="พ้นจริงแล้ว" value={String(s.committeeTerminated ?? '—')} hint="หน่วย: ราย" />
            <Counter label="มีมติยังไม่พ้นจริง" value={String(s.committeeNotTerminated ?? '—')} hint="รวมชะลอ/ติดตาม/ครบเกณฑ์" />
          </div>
        )}

        <Work1ResolutionExplorer />

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              setActiveWorkId(2);
              dispatchBoardTab('works');
              if (onSelectWork2) {
                onSelectWork2();
              } else {
                focusBoardElement('active-work-control-panel');
              }
            }}
            className="bento-pill-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>ไปขั้น WORK 2</span>
            <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
          </button>
          <Link
            to="/work/1/plan"
            className="bento-pill-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <BookOpen className="h-3.5 w-3.5 md:h-4 md:w-4" />
            <span>ดูแผนงาน WORK 1</span>
          </Link>
        </div>
        <p className="text-[11px] md:text-xs lg:text-sm text-muted-foreground">
          ห้ามรวมเป็นพ้นจริงก่อนผ่าน WORK 2 · ประมวลผลจริงทำบน CMS-2 เท่านั้น (เว็บแสดงผล/ควบคุม)
        </p>
      </section>
    </div>
  );
}
