import React, { useMemo, useState } from 'react';
import { CalendarClock, CalendarDays, CheckCircle2, Mail, PlayCircle } from 'lucide-react';
import { calculateMonthlyCutoff } from './cutoffCalculator';

const REASON_LABEL_TH: Record<'SATURDAY' | 'SUNDAY' | 'BOT_HOLIDAY', string> = {
  SATURDAY: 'เสาร์',
  SUNDAY: 'อาทิตย์',
  BOT_HOLIDAY: 'วันหยุด ธปท.',
};

export default function MonthlyCutoffCard() {
  const [reportMonth, setReportMonth] = useState<string>('2026-06');
  const [emailReceivedAt, setEmailReceivedAt] = useState<string>('2026-06-19 09:30');
  const [actionAt, setActionAt] = useState<string>('');

  const cutoff = useMemo(() => {
    try {
      return calculateMonthlyCutoff(reportMonth);
    } catch {
      return calculateMonthlyCutoff('2026-06');
    }
  }, [reportMonth]);

  const isShifted = cutoff.adjustmentRule === 'SHIFT_BACKWARD_1_BIZ_DAY';

  return (
    <section
      id="module-a-cutoff-card"
      data-module-a-cutoff
      className="bento-card rounded-2xl p-4 sm:p-6 space-y-4 min-w-0"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <CalendarDays className="h-4 w-4" />
          </div>
          <h3 className="font-display text-base sm:text-lg font-bold text-foreground truncate">
            รอบตัดยอดรายเดือน (Cutoff)
          </h3>
          <span
            data-cutoff-rule-badge
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
              isShifted
                ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35'
                : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
            }`}
          >
            {isShifted ? `SHIFT_BACKWARD_1_BIZ_DAY (-${cutoff.shiftedDays}d)` : 'ON_DAY_20'}
          </span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground shrink-0">
          <span>เลือกเดือน</span>
          <input
            type="month"
            aria-label="เลือกเดือนรายงาน"
            data-cutoff-month-input
            value={reportMonth}
            min="2026-01"
            max="2027-12"
            onChange={(e) => {
              if (e.target.value) setReportMonth(e.target.value);
            }}
            className="h-8 px-2.5 rounded-xl border border-border bg-white/90 dark:bg-slate-900/80 text-xs font-mono text-foreground tabular-nums"
          />
        </label>
      </div>

      {/* 4 Strictly Separated Timestamps: reportMonth, cutoffDate, emailReceivedAt, actionAt */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
        <div
          data-cutoff-date-slot="reportMonth"
          className="rounded-xl border border-border/80 bg-white/75 dark:bg-slate-900/60 p-3 space-y-1 min-w-0"
        >
          <div className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <span>reportMonth</span>
          </div>
          <div className="text-sm font-mono font-bold text-foreground tabular-nums">
            {cutoff.reportMonth}
          </div>
          <div className="text-[11px] text-muted-foreground truncate">งวดข้อมูลต้นทาง</div>
        </div>

        <div
          data-cutoff-date-slot="cutoffDate"
          className="rounded-xl border border-indigo-500/30 bg-indigo-500/8 p-3 space-y-1 min-w-0"
        >
          <div className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            <span>cutoffDate</span>
          </div>
          <div
            data-cutoff-result-date
            className="text-sm font-mono font-bold text-foreground tabular-nums"
          >
            {cutoff.cutoffDate}
          </div>
          <div className="text-[11px] text-muted-foreground tabular-nums truncate">
            วันที่ 20 ปกติ: {cutoff.nominalDate}
          </div>
        </div>

        <div
          data-cutoff-date-slot="emailReceivedAt"
          className="rounded-xl border border-border/80 bg-white/75 dark:bg-slate-900/60 p-3 space-y-1.5 min-w-0"
        >
          <div className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-sky-500 shrink-0" />
            <span>emailReceivedAt</span>
          </div>
          <input
            type="text"
            aria-label="emailReceivedAt"
            value={emailReceivedAt}
            onChange={(e) => setEmailReceivedAt(e.target.value)}
            placeholder="YYYY-MM-DD HH:mm"
            className="w-full h-7 px-2 rounded-lg border border-border bg-background/80 text-xs font-mono text-foreground tabular-nums"
          />
        </div>

        <div
          data-cutoff-date-slot="actionAt"
          className="rounded-xl border border-border/80 bg-white/75 dark:bg-slate-900/60 p-3 space-y-1.5 min-w-0"
        >
          <div className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5">
            <PlayCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>actionAt</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <input
              type="text"
              aria-label="actionAt"
              value={actionAt}
              onChange={(e) => setActionAt(e.target.value)}
              placeholder="ยังไม่ลงเวลาปฏิบัติจริง"
              className="w-full min-w-0 h-7 px-2 rounded-lg border border-border bg-background/80 text-xs font-mono text-foreground tabular-nums"
            />
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const bangkokStr = now.toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }).slice(0, 16);
                setActionAt(bangkokStr);
              }}
              className="h-7 px-2 rounded-lg border border-border bg-card text-[10px] font-semibold text-foreground hover:border-indigo-400 shrink-0 cursor-pointer"
            >
              ประทับเวลา
            </button>
          </div>
        </div>
      </div>

      {cutoff.skippedDates.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-semibold text-muted-foreground">วันที่เลื่อนถอยหลัง:</span>
          {cutoff.skippedDates.map((item) => (
            <span
              key={item.date}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/25 font-mono tabular-nums"
            >
              {item.date} ({REASON_LABEL_TH[item.reason]})
            </span>
          ))}
        </div>
      ) : (
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>วันที่ 20 ของงวดนี้เป็นวันทำการปกติ</span>
        </div>
      )}
    </section>
  );
}
