"use client";

import * as React from "react";
import { CalendarDays, Check, RotateCcw, Target } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const subscribe = () => () => {};

function useHydratedReducedMotion() {
  const prefersReduced = useReducedMotion() ?? false;
  const hydrated = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return hydrated ? prefersReduced : false;
}

export type HabitAccent = "sky" | "violet" | "amber" | "emerald" | "rose";

export interface Habit {
  id: string;
  name: string;
  accent?: HabitAccent;
  target?: number;
}

export interface HabitTrackerProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "onToggle"> {
  habits: Habit[];
  days?: string[];
  initialEntries?: Record<string, boolean[]>;
  todayIndex?: number;
  weekLabel?: string;
  title?: string;
  description?: string;
  onToggle?: (habitId: string, dayIndex: number, completed: boolean) => void;
  onClear?: () => void;
  onUndo?: (restoredEntries: Record<string, boolean[]>) => void;
}

const DEFAULT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const ACCENTS: Record<
  HabitAccent,
  { dot: string; cell: string; bar: string }
> = {
  sky: {
    dot: "bg-sky-500",
    cell: "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300",
    bar: "bg-sky-500",
  },
  violet: {
    dot: "bg-violet-500",
    cell: "border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300",
    bar: "bg-violet-500",
  },
  amber: {
    dot: "bg-amber-500",
    cell: "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300",
    bar: "bg-amber-500",
  },
  emerald: {
    dot: "bg-emerald-500",
    cell: "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    bar: "bg-emerald-500",
  },
  rose: {
    dot: "bg-rose-500",
    cell: "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300",
    bar: "bg-rose-500",
  },
};

const ACCENT_ORDER: HabitAccent[] = [
  "sky",
  "violet",
  "amber",
  "emerald",
  "rose",
];

function accentFor(habit: Habit, index: number): HabitAccent {
  return habit.accent ?? ACCENT_ORDER[index % ACCENT_ORDER.length] ?? "sky";
}

function makeEntries(
  habits: Habit[],
  seed: Record<string, boolean[]> | undefined,
  dayCount: number,
): Record<string, boolean[]> {
  const out: Record<string, boolean[]> = {};
  habits.forEach((habit) => {
    const row = seed?.[habit.id];
    out[habit.id] = Array.from({ length: dayCount }, (_, i) => !!row?.[i]);
  });
  return out;
}

function clampTarget(habit: Habit, dayCount: number): number {
  return Math.max(1, Math.min(dayCount, habit.target ?? dayCount));
}

export function HabitTracker({
  habits,
  days = DEFAULT_DAYS,
  initialEntries,
  todayIndex = 2,
  weekLabel,
  title = "Weekly habits",
  description = "Small daily check-ins, tracked across the week.",
  onToggle,
  onClear,
  onUndo,
  className,
  ...props
}: HabitTrackerProps) {
  const reduced = useHydratedReducedMotion();
  const safeDays = days.length > 0 ? days : DEFAULT_DAYS;
  const dayCount = safeDays.length;
  const clampedToday = Math.max(0, Math.min(dayCount - 1, todayIndex));

  const [entries, setEntries] = React.useState<Record<string, boolean[]>>(() =>
    makeEntries(habits, initialEntries, dayCount),
  );
  const [focusedKey, setFocusedKey] = React.useState(() =>
    habits[0] ? `${habits[0].id}:0` : "",
  );
  const [undoSnapshot, setUndoSnapshot] = React.useState<Record<
    string,
    boolean[]
  > | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  const cellRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const undoTimerRef = React.useRef<number | null>(null);

  React.useEffect(
    () => () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    },
    [],
  );

  const totalCells = habits.length * dayCount;
  const totalChecked = habits.reduce(
    (sum, habit) => sum + (entries[habit.id] ?? []).filter(Boolean).length,
    0,
  );
  const weekCompletion =
    totalCells === 0 ? 0 : Math.round((totalChecked / totalCells) * 100);
  const habitsOnTarget = habits.filter(
    (habit) =>
      (entries[habit.id] ?? []).filter(Boolean).length >=
      clampTarget(habit, dayCount),
  ).length;

  const fallbackFocusKey = habits[0] ? `${habits[0].id}:0` : "";
  const activeFocusKey = habits.some((habit) =>
    safeDays.some((_, d) => `${habit.id}:${d}` === focusedKey),
  )
    ? focusedKey
    : fallbackFocusKey;

  const toggle = (habitId: string, dayIndex: number) => {
    const current = !!(entries[habitId] ?? [])[dayIndex];
    setEntries((prev) => {
      const existing = prev[habitId] ?? [];
      const nextRow = Array.from({ length: dayCount }, (_, i) =>
        i === dayIndex ? !current : !!existing[i],
      );
      return { ...prev, [habitId]: nextRow };
    });
    onToggle?.(habitId, dayIndex, !current);
  };

  const clearWeek = () => {
    setUndoSnapshot(entries);
    setEntries(makeEntries(habits, undefined, dayCount));
    onClear?.();
    setAnnouncement("Week cleared. Undo is available for a few seconds.");
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoSnapshot(null);
    }, 5000);
  };

  const undoClear = () => {
    if (!undoSnapshot) return;
    const restored = undoSnapshot;
    setEntries(restored);
    onUndo?.(restored);
    setUndoSnapshot(null);
    setAnnouncement("Week restored.");
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    rowIndex: number,
    colIndex: number,
  ) => {
    let nextRow = rowIndex;
    let nextCol = colIndex;
    if (e.key === "ArrowLeft") nextCol = Math.max(0, colIndex - 1);
    else if (e.key === "ArrowRight")
      nextCol = Math.min(dayCount - 1, colIndex + 1);
    else if (e.key === "ArrowUp") nextRow = Math.max(0, rowIndex - 1);
    else if (e.key === "ArrowDown")
      nextRow = Math.min(habits.length - 1, rowIndex + 1);
    else if (e.key === "Home") nextCol = 0;
    else if (e.key === "End") nextCol = dayCount - 1;
    else return;

    e.preventDefault();
    const targetHabit = habits[nextRow];
    if (!targetHabit) return;
    const nextKey = `${targetHabit.id}:${nextCol}`;
    setFocusedKey(nextKey);
    cellRefs.current.get(nextKey)?.focus();
  };

  return (
    <div
      data-slot="habit-tracker"
      className={cn(
        "flex w-full max-w-2xl flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm sm:p-6",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-md bg-primary/10 text-primary">
              <CalendarDays className="size-3.5" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-semibold tracking-[-0.01em]">{title}</h3>
          </div>
          <p className="text-sm leading-5 text-muted-foreground">{description}</p>
          {weekLabel ? (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {weekLabel}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={clearWeek}
          disabled={totalChecked === 0}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium transition-colors hover:bg-muted disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          Clear week
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3 sm:grid-cols-[1fr_1fr_1.2fr]">
        <div className="flex flex-col gap-0.5">
          <p className="text-2xl font-semibold tabular-nums">
            {totalChecked}
            <span className="text-sm font-normal text-muted-foreground">
              /{totalCells}
            </span>
          </p>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Check-ins this week
          </p>
        </div>

        <div className="flex flex-col gap-0.5">
          <p className="flex items-center gap-1 text-2xl font-semibold tabular-nums">
            {habitsOnTarget}
            <span className="text-sm font-normal text-muted-foreground">
              /{habits.length}
            </span>
            <Target
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </p>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Habits on target
          </p>
        </div>

        <div className="col-span-2 flex flex-col justify-center gap-1 sm:col-span-1">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>Week completion</span>
            <span className="font-medium tabular-nums text-foreground">
              {weekCompletion}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Week completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={weekCompletion}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={reduced ? false : { width: 0 }}
              animate={{ width: `${weekCompletion}%` }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 150, damping: 24 }
              }
            />
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {undoSnapshot ? (
          <motion.div
            key="undo"
            initial={reduced ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs"
          >
            <span className="truncate">Week cleared.</span>
            <button
              type="button"
              onClick={undoClear}
              className="shrink-0 rounded px-1.5 py-0.5 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Undo
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {habits.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No habits were provided.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[560px] border-separate border-spacing-y-1 px-2 py-1">
            <caption className="sr-only">
              Weekly habit tracker{weekLabel ? ` for ${weekLabel}` : ""}
            </caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  className="w-[38%] px-2 py-1 text-left text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
                >
                  Habit
                </th>
                {safeDays.map((day, dIdx) => (
                  <th
                    key={day}
                    scope="col"
                    className={cn(
                      "px-1 py-1 text-center text-[10px] font-medium",
                      dIdx === clampedToday
                        ? "text-primary"
                        : "text-muted-foreground",
                    )}
                  >
                    <span className="block">{day}</span>
                    <span
                      className={cn(
                        "mx-auto mt-0.5 block size-1 rounded-full",
                        dIdx === clampedToday ? "bg-primary" : "bg-transparent",
                      )}
                      aria-hidden="true"
                    />
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-2 py-1 text-right text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
                >
                  Done
                </th>
              </tr>
            </thead>
            <tbody>
              {habits.map((habit, rowIdx) => {
                const style = ACCENTS[accentFor(habit, rowIdx)];
                const rowEntries = entries[habit.id] ?? [];
                const doneCount = rowEntries.filter(Boolean).length;
                const targetCount = clampTarget(habit, dayCount);
                const rowPct = Math.min(
                  100,
                  Math.round((doneCount / targetCount) * 100),
                );

                return (
                  <tr key={habit.id}>
                    <th
                      scope="row"
                      className="rounded-l-lg bg-muted/25 px-2.5 py-2 text-left align-middle"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            style.dot,
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-medium">
                          {habit.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="h-1 w-14 overflow-hidden rounded-full bg-muted">
                          <motion.span
                            className={cn(
                              "block h-full rounded-full",
                              style.bar,
                            )}
                            initial={reduced ? false : { width: 0 }}
                            animate={{ width: `${rowPct}%` }}
                            transition={
                              reduced
                                ? { duration: 0 }
                                : { type: "spring", stiffness: 180, damping: 24 }
                            }
                          />
                        </span>
                        <span className="text-[10px] tabular-nums text-muted-foreground">
                          {doneCount}/{targetCount}
                        </span>
                      </div>
                    </th>

                    {safeDays.map((day, colIdx) => {
                      const key = `${habit.id}:${colIdx}`;
                      const checked = !!rowEntries[colIdx];
                      return (
                        <td
                          key={key}
                          className="p-0 text-center align-middle"
                        >
                          <button
                            ref={(el) => {
                              if (el) cellRefs.current.set(key, el);
                              else cellRefs.current.delete(key);
                            }}
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            aria-label={`${habit.name} on ${day}${
                              colIdx === clampedToday ? ", today" : ""
                            }: ${checked ? "done" : "not done"}`}
                            tabIndex={activeFocusKey === key ? 0 : -1}
                            onClick={() => toggle(habit.id, colIdx)}
                            onFocus={() => setFocusedKey(key)}
                            onKeyDown={(e) =>
                              handleCellKeyDown(e, rowIdx, colIdx)
                            }
                            className={cn(
                              "mx-auto grid size-7 place-items-center rounded-lg border transition-colors",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                              checked
                                ? style.cell
                                : "border-border bg-background hover:bg-muted",
                              colIdx === clampedToday &&
                                "ring-1 ring-primary/40",
                            )}
                          >
                            <AnimatePresence initial={false}>
                              {checked ? (
                                <motion.span
                                  key="check"
                                  initial={
                                    reduced
                                      ? false
                                      : { scale: 0, opacity: 0 }
                                  }
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={
                                    reduced
                                      ? { opacity: 0 }
                                      : { scale: 0, opacity: 0 }
                                  }
                                  transition={
                                    reduced
                                      ? { duration: 0 }
                                      : {
                                          type: "spring",
                                          stiffness: 520,
                                          damping: 24,
                                        }
                                  }
                                >
                                  <Check
                                    className="size-3.5"
                                    strokeWidth={3}
                                    aria-hidden="true"
                                  />
                                </motion.span>
                              ) : null}
                            </AnimatePresence>
                          </button>
                        </td>
                      );
                    })}

                    <td className="rounded-r-lg bg-muted/25 px-2 text-right align-middle">
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums",
                          doneCount >= targetCount
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {doneCount >= targetCount ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : null}
                        {doneCount}/{targetCount}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Use the arrow keys to move between days and Space to toggle a check-in.
      </p>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
