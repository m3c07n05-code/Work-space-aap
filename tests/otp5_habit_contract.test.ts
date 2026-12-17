/**
 * Contract test — REQ-UI-OTP5-HABIT-BUTTONS-EFFICIENCY-20261217
 * Track A: 5-digit Mem_ID OtpInput wired into 4 CRD flows.
 * Track B: CRD Weekly Ops HabitTracker persistence (toggle / clear / undo).
 * Track C: button focus-visible, 44px mobile targets, reduced-motion guards.
 * Zero-PII: mock storage only, no real identifiers.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CRD_WEEKLY_HABIT_STORAGE_KEY,
  CRD_THAI_WEEKDAYS,
  DEFAULT_CRD_OPS_HABITS,
  loadCrdHabitEntries,
  saveCrdHabitEntries,
  applyHabitToggle,
  createClearedHabitEntries,
  resolveCurrentThaiWeekdayIndex,
} from '../src/lib/crd-habit-tracker';

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
let passed = 0;
const check = (name: string, fn: () => void) => {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
};

console.log('OTP5 + HabitTracker + Button efficiency contract');

// ---- Track A: OtpInput component ----
const otp = read('src/components/ui/otp-input.tsx');
check('otp-input exports OtpInput / useOtpInput / OtpInputHandle / OtpStatus', () => {
  for (const sym of ['export function OtpInput', 'export function useOtpInput', 'export type OtpInputHandle', 'export type OtpStatus']) {
    assert.ok(otp.includes(sym), `missing ${sym}`);
  }
});
check('otp-input groupEvery logic guards groupEvery > 0', () => {
  assert.ok(otp.includes('groupEvery > 0 && i > 0 && i % groupEvery === 0'));
});
check('otp-input uses reduced motion', () => {
  assert.ok(otp.includes('useReducedMotion'));
});

const flows = [
  'src/components/work/WorkIsolatedPanel.tsx',
  'src/components/crd/Work6ChecklistStudio.tsx',
  'src/components/crd/WorkProcessSection.jsx',
  'src/components/crd/CooperativeAnalyticsDashboard.jsx',
];
for (const f of flows) {
  check(`${path.basename(f)} mounts 5-digit numeric OtpInput (no grouping)`, () => {
    const src = read(f);
    assert.ok(src.includes('<OtpInput'), 'OtpInput not mounted');
    assert.ok(src.includes('length={5}'), 'length={5} missing');
    assert.ok(src.includes('mode="numeric"'), 'mode="numeric" missing');
    assert.ok(src.includes('groupEvery={0}'), 'groupEvery={0} missing');
  });
}
check('search flows keep free-text input + Mem_ID toggle', () => {
  assert.ok(read('src/components/crd/WorkProcessSection.jsx').includes('data-work-memid-toggle'));
  assert.ok(read('src/components/crd/CooperativeAnalyticsDashboard.jsx').includes('data-reconcile-memid-toggle'));
});

// ---- Track B: HabitTracker component ----
const habit = read('src/components/ui/habit-tracker.tsx');
check('habit-tracker keeps verbatim labels + onUndo hook', () => {
  for (const s of ['Check-ins this week', 'Clear week', 'Undo', 'onUndo', 'export function HabitTracker']) {
    assert.ok(habit.includes(s), `missing ${s}`);
  }
});
check('habit card mounted in frontend works view & backend gridline board', () => {
  assert.ok(read('src/components/crd/WorkProcessSection.jsx').includes('<CrdWeeklyOpsHabitCard />'));
  assert.ok(read('src/components/crd/BackOfficeGridlineBoard.tsx').includes('<CrdWeeklyOpsHabitCard />'));
});

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) { return this.map.has(k) ? (this.map.get(k) as string) : null; }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
}

check('5 Zero-PII ops habits × 7 Thai weekdays', () => {
  assert.equal(DEFAULT_CRD_OPS_HABITS.length, 5);
  assert.deepEqual(CRD_THAI_WEEKDAYS, ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.']);
  const entries = loadCrdHabitEntries(null);
  for (const h of DEFAULT_CRD_OPS_HABITS) {
    assert.equal(entries[h.id].length, 7);
    assert.ok(!/\d{13}|@/.test(h.name), 'habit names must be Zero-PII');
  }
});
check('toggle → save → load round-trip persists', () => {
  const storage = new MemoryStorage();
  const start = loadCrdHabitEntries(storage);
  const id = DEFAULT_CRD_OPS_HABITS[0].id;
  const nextValue = !start[id][6];
  const toggled = applyHabitToggle(start, id, 6, nextValue);
  saveCrdHabitEntries(toggled, storage);
  assert.ok(storage.getItem(CRD_WEEKLY_HABIT_STORAGE_KEY));
  const reloaded = loadCrdHabitEntries(storage);
  assert.equal(reloaded[id][6], nextValue);
});
check('clear week → all false, undo restore re-saves snapshot', () => {
  const storage = new MemoryStorage();
  const snapshot = loadCrdHabitEntries(storage);
  const cleared = createClearedHabitEntries();
  saveCrdHabitEntries(cleared, storage);
  assert.ok(Object.values(loadCrdHabitEntries(storage)).every((row) => row.every((v) => v === false)));
  saveCrdHabitEntries(snapshot, storage);
  assert.deepEqual(loadCrdHabitEntries(storage), snapshot);
});
check('corrupt storage falls back safely', () => {
  const storage = new MemoryStorage();
  storage.setItem(CRD_WEEKLY_HABIT_STORAGE_KEY, '{not json');
  assert.equal(Object.keys(loadCrdHabitEntries(storage)).length, 5);
});
check('Thai weekday index maps Monday=0 … Sunday=6', () => {
  assert.equal(resolveCurrentThaiWeekdayIndex(new Date(2026, 11, 14)), 0); // Monday
  assert.equal(resolveCurrentThaiWeekdayIndex(new Date(2026, 11, 20)), 6); // Sunday
});

// ---- Track C: CSS polish ----
const css = read('src/index.css');
check('button focus-visible + 44px mobile + reduced-motion guards', () => {
  assert.ok(css.includes('.bento-pill-btn:focus-visible'));
  assert.ok(css.includes('.crd-btn-primary:focus-visible'));
  assert.ok(/@media \(max-width: 639px\)[\s\S]*?\.liquid-glass-btn[\s\S]*?min-height: 44px/.test(css));
  assert.ok(css.includes('REQ-UI-OTP5-HABIT-BUTTONS-EFFICIENCY-20261217'));
});
check('analytics dashboard uses waterdrop tabs', () => {
  const dash = read('src/components/crd/CooperativeAnalyticsDashboard.jsx');
  assert.ok(dash.includes('crd-waterdrop-track'));
  assert.ok(dash.includes('crd-waterdrop-pill'));
});

console.log(`\nPASS ${passed} checks`);
