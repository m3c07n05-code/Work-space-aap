import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HabitTracker } from '@/components/ui/habit-tracker';
import {
  CRD_THAI_WEEKDAYS,
  CRD_WEEKLY_HABIT_STORAGE_KEY,
  DEFAULT_CRD_OPS_HABITS,
  applyHabitToggle,
  createClearedHabitEntries,
  loadCrdHabitEntries,
  resolveCurrentThaiWeekdayIndex,
  saveCrdHabitEntries,
} from '@/lib/crd-habit-tracker';

const HABIT_SYNC_EVENT = 'crd-habit-storage-sync';

export default function CrdWeeklyOpsHabitCard(): React.ReactElement {
  const getSafeStorage = useCallback((): Storage | null => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }, []);

  const [initialEntries, setInitialEntries] = useState<Record<string, boolean[]>>(() =>
    loadCrdHabitEntries(
      typeof window !== 'undefined' ? window.localStorage : null,
      DEFAULT_CRD_OPS_HABITS,
      CRD_THAI_WEEKDAYS.length
    )
  );
  const [syncRevision, setSyncRevision] = useState<number>(0);
  const entriesRef = useRef<Record<string, boolean[]>>(initialEntries);

  useEffect(() => {
    entriesRef.current = initialEntries;
  }, [initialEntries]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (e: StorageEvent) => {
      if (e.key && e.key !== CRD_WEEKLY_HABIT_STORAGE_KEY) return;
      const latest = loadCrdHabitEntries(window.localStorage);
      entriesRef.current = latest;
      setInitialEntries(latest);
      setSyncRevision((n) => n + 1);
    };
    const handleCustomSync = () => {
      const latest = loadCrdHabitEntries(window.localStorage);
      entriesRef.current = latest;
      setInitialEntries(latest);
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(HABIT_SYNC_EVENT, handleCustomSync);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(HABIT_SYNC_EVENT, handleCustomSync);
    };
  }, []);

  const handleToggle = useCallback(
    (habitId: string, dayIndex: number, completed: boolean) => {
      const next = applyHabitToggle(
        entriesRef.current,
        habitId,
        dayIndex,
        completed,
        CRD_THAI_WEEKDAYS.length
      );
      entriesRef.current = next;
      saveCrdHabitEntries(next, getSafeStorage());
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(HABIT_SYNC_EVENT));
      }
    },
    [getSafeStorage]
  );

  const handleClear = useCallback(() => {
    const cleared = createClearedHabitEntries(
      DEFAULT_CRD_OPS_HABITS,
      CRD_THAI_WEEKDAYS.length
    );
    entriesRef.current = cleared;
    saveCrdHabitEntries(cleared, getSafeStorage());
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(HABIT_SYNC_EVENT));
    }
  }, [getSafeStorage]);

  const handleUndo = useCallback(
    (restoredEntries: Record<string, boolean[]>) => {
      entriesRef.current = restoredEntries;
      saveCrdHabitEntries(restoredEntries, getSafeStorage());
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(HABIT_SYNC_EVENT));
      }
    },
    [getSafeStorage]
  );

  const todayIdx = resolveCurrentThaiWeekdayIndex();

  return (
    <section
      id="crd-weekly-ops-habit-tracker"
      data-crd-habit-tracker
      aria-label="ตารางติดตามวินัยงานปฏิบัติการรายสัปดาห์ CRD"
      className="min-w-0"
    >
      <HabitTracker
        key={syncRevision}
        title="ตารางติดตามวินัยงานปฏิบัติการรายสัปดาห์ (CRD Weekly Ops Cadence)"
        description="ติ๊กติดตามจังหวะปิดรอบงานรายวันของระบบ CRD ครบทั้ง 5 งานหลัก — กด Clear week และ Undo ได้ภายใน 5 วินาที"
        weekLabel="รอบสัปดาห์ปฏิบัติการ (จันทร์ – อาทิตย์ · บันทึกอัตโนมัติในเบราว์เซอร์ Zero-PII)"
        habits={DEFAULT_CRD_OPS_HABITS}
        days={CRD_THAI_WEEKDAYS}
        initialEntries={initialEntries}
        todayIndex={todayIdx}
        onToggle={handleToggle}
        onClear={handleClear}
        onUndo={handleUndo}
        className="max-w-none crd-glass-card rounded-2xl border-white/95 dark:border-slate-700/75"
      />
    </section>
  );
}
