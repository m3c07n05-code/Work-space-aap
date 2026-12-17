import type { Habit } from '@/components/ui/habit-tracker';

export const CRD_WEEKLY_HABIT_STORAGE_KEY = 'crd_weekly_ops_habit_entries_v1';

export const CRD_THAI_WEEKDAYS = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];

export const DEFAULT_CRD_OPS_HABITS: Habit[] = [
  {
    id: 'work1-snapshot',
    name: 'WORK 1 Snapshot & คิวรับคำขอ',
    accent: 'sky',
    target: 5,
  },
  {
    id: 'work4-ems-print',
    name: 'WORK 4 EMS Print & ใบปะหน้า A6',
    accent: 'violet',
    target: 5,
  },
  {
    id: 'work6-checklist',
    name: 'WORK 6 Checklist ตรวจเอกสารคำขอกู้',
    accent: 'emerald',
    target: 5,
  },
  {
    id: 'cms2-watchdog',
    name: 'CMS-2 Watchdog & ตรวจสถานะ Gateway',
    accent: 'amber',
    target: 6,
  },
  {
    id: 'docb-closure',
    name: 'Doc B Closure & บันทึกรายงานประจำวัน',
    accent: 'rose',
    target: 5,
  },
];

export const DEFAULT_CRD_HABIT_ENTRIES: Record<string, boolean[]> = {
  'work1-snapshot': [true, true, true, false, true, false, false],
  'work4-ems-print': [true, false, true, true, false, false, false],
  'work6-checklist': [true, true, true, true, false, false, false],
  'cms2-watchdog': [true, true, true, true, true, false, false],
  'docb-closure': [false, true, true, false, false, false, false],
};

export function normalizeHabitEntries(
  habits: readonly Habit[],
  rawEntries?: Record<string, unknown> | null,
  dayCount = CRD_THAI_WEEKDAYS.length
): Record<string, boolean[]> {
  const normalized: Record<string, boolean[]> = {};
  for (const habit of habits) {
    const candidate = rawEntries && Array.isArray(rawEntries[habit.id])
      ? (rawEntries[habit.id] as unknown[])
      : [];
    normalized[habit.id] = Array.from({ length: dayCount }, (_, idx) =>
      Boolean(candidate[idx])
    );
  }
  return normalized;
}

export function loadCrdHabitEntries(
  storage?: Pick<Storage, 'getItem'> | null,
  habits: readonly Habit[] = DEFAULT_CRD_OPS_HABITS,
  dayCount = CRD_THAI_WEEKDAYS.length
): Record<string, boolean[]> {
  const fallback = normalizeHabitEntries(habits, DEFAULT_CRD_HABIT_ENTRIES, dayCount);
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(CRD_WEEKLY_HABIT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fallback;
    }
    return normalizeHabitEntries(
      habits,
      parsed as Record<string, unknown>,
      dayCount
    );
  } catch {
    return fallback;
  }
}

export function saveCrdHabitEntries(
  entries: Record<string, boolean[]>,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  if (!storage) return;
  try {
    const sanitized = normalizeHabitEntries(DEFAULT_CRD_OPS_HABITS, entries);
    storage.setItem(CRD_WEEKLY_HABIT_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore browser storage quota or privacy-mode errors
  }
}

export function applyHabitToggle(
  entries: Record<string, boolean[]>,
  habitId: string,
  dayIndex: number,
  completed: boolean,
  dayCount = CRD_THAI_WEEKDAYS.length
): Record<string, boolean[]> {
  const base = entries[habitId] ?? [];
  const nextRow = Array.from({ length: dayCount }, (_, idx) =>
    idx === dayIndex ? Boolean(completed) : Boolean(base[idx])
  );
  return {
    ...entries,
    [habitId]: nextRow,
  };
}

export function createClearedHabitEntries(
  habits: readonly Habit[] = DEFAULT_CRD_OPS_HABITS,
  dayCount = CRD_THAI_WEEKDAYS.length
): Record<string, boolean[]> {
  return normalizeHabitEntries(habits, {}, dayCount);
}

export function resolveCurrentThaiWeekdayIndex(now: Date = new Date()): number {
  const jsDay = now.getDay(); // 0=Sun, 1=Mon, ... 6=Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}
