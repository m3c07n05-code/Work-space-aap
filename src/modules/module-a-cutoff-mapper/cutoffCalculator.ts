import { asYearMonth } from '../../guards/crd-guards';
import type { YearMonth } from '../../types/crd-core';

/**
 * Official Bank of Thailand (BOT) financial institutions holidays for 2026 & 2027 (B.E. 2569–2570).
 * Verified against BOT official schedules & notifications (No. 31/2568, 24/2569, 46/2569, 37/2569).
 */
export const THAI_BOT_HOLIDAYS_2026_2027: ReadonlySet<string> = new Set([
  // --- 2026 (B.E. 2569) ---
  '2026-01-01', // New Year's Day
  '2026-01-02', // Additional special holiday
  '2026-03-03', // Makha Bucha Day
  '2026-04-06', // Chakri Memorial Day
  '2026-04-13', // Songkran Festival
  '2026-04-14', // Songkran Festival
  '2026-04-15', // Songkran Festival
  '2026-05-01', // National Labor Day
  '2026-05-04', // Coronation Day
  '2026-06-01', // Substitution for Visakha Bucha Day
  '2026-06-03', // H.M. Queen Suthida's Birthday
  '2026-07-28', // H.M. King's Birthday
  '2026-07-29', // Asarnha Bucha Day
  '2026-08-12', // Mother's Day
  '2026-10-13', // H.M. King Bhumibol Adulyadej Memorial Day
  '2026-10-16', // Special Bank Holiday (Bangkok)
  '2026-10-23', // Chulalongkorn Day
  '2026-12-07', // Substitution for Father's Day
  '2026-12-10', // Constitution Day
  '2026-12-16', // Additional special bank holiday
  '2026-12-31', // New Year's Eve

  // --- 2027 (B.E. 2570) ---
  '2027-01-01', // New Year's Day
  '2027-02-22', // Substitution for Makha Bucha Day
  '2027-04-06', // Chakri Memorial Day
  '2027-04-13', // Songkran Festival
  '2027-04-14', // Songkran Festival
  '2027-04-15', // Songkran Festival
  '2027-05-03', // Substitution for National Labor Day
  '2027-05-04', // Coronation Day
  '2027-05-20', // Visakha Bucha Day
  '2027-06-03', // H.M. Queen Suthida's Birthday
  '2027-07-19', // Substitution for Asarnha Bucha Day
  '2027-07-28', // H.M. King's Birthday
  '2027-08-12', // Mother's Day
  '2027-10-13', // H.M. King Bhumibol Adulyadej Memorial Day
  '2027-10-25', // Substitution for Chulalongkorn Day
  '2027-12-06', // Substitution for Father's Day
  '2027-12-10', // Constitution Day
  '2027-12-31', // New Year's Eve
]);

export type NonBusinessReason = 'SATURDAY' | 'SUNDAY' | 'BOT_HOLIDAY';

export interface SkippedDayDetail {
  date: string;
  reason: NonBusinessReason;
}

export interface MonthlyCutoffCalculation {
  reportMonth: YearMonth;
  nominalDate: string;
  cutoffDate: string;
  shiftedDays: number;
  adjustmentRule: 'NONE' | 'SHIFT_BACKWARD_1_BIZ_DAY';
  skippedDates: SkippedDayDetail[];
}

function formatUtcIsoDate(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getNonBusinessReason(
  isoDate: string,
  extraHolidays?: ReadonlySet<string>
): NonBusinessReason | null {
  const [yStr, mStr, dStr] = isoDate.split('-');
  const utcDay = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr))).getUTCDay();
  if (utcDay === 6) return 'SATURDAY';
  if (utcDay === 0) return 'SUNDAY';
  if (THAI_BOT_HOLIDAYS_2026_2027.has(isoDate) || extraHolidays?.has(isoDate)) {
    return 'BOT_HOLIDAY';
  }
  return null;
}

/**
 * Computes monthly cutoff defaulting to day 20, looping backward by 1 calendar day
 * (`SHIFT_BACKWARD`) whenever landing on Sat/Sun or a Thai BOT holiday until reaching a business day.
 */
export function calculateMonthlyCutoff(
  reportMonthRaw: string,
  options: {
    defaultDay?: number;
    extraHolidays?: ReadonlySet<string>;
  } = {}
): MonthlyCutoffCalculation {
  const reportMonth = asYearMonth(reportMonthRaw);
  const [yearNum, monthNum] = reportMonth.split('-').map(Number);
  const targetDay = Math.min(28, Math.max(1, Math.floor(options.defaultDay ?? 20)));

  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  let currentMs = Date.UTC(yearNum, monthNum - 1, targetDay);
  const nominalDate = formatUtcIsoDate(currentMs);
  const skippedDates: SkippedDayDetail[] = [];

  for (let guard = 0; guard < 15; guard += 1) {
    const currentIso = formatUtcIsoDate(currentMs);
    const reason = getNonBusinessReason(currentIso, options.extraHolidays);
    if (!reason) {
      return {
        reportMonth,
        nominalDate,
        cutoffDate: currentIso,
        shiftedDays: skippedDates.length,
        adjustmentRule: skippedDates.length > 0 ? 'SHIFT_BACKWARD_1_BIZ_DAY' : 'NONE',
        skippedDates,
      };
    }
    skippedDates.push({ date: currentIso, reason });
    currentMs -= ONE_DAY_MS;
  }

  throw new Error(`Exceeded consecutive non-business days guard starting at ${nominalDate}`);
}
