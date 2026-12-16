import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  BACKOFFICE_STATUS_ORDER,
  FIXED_CRD_CYCLE_DAYS,
  buildBackOfficeGridlineDataset,
} from '../src/lib/backoffice-gridline-data.js';

function isValidThaiMod11(digits: string): boolean {
  const clean = digits.replace(/[\s-]+/g, '');
  if (!/^\d{13}$/.test(clean) || /^(\d)\1{12}$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(clean[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(clean[12]);
}

function runBackOfficeGridlineTests() {
  console.log('===============================================================');
  console.log('🧪 Back-Office Gridline 4-View Board Contract Test Suite');
  console.log('===============================================================\n');

  const manifestRaw = JSON.parse(fs.readFileSync('src/data/workLockManifest.json', 'utf8'));
  const snapshotRaw = JSON.parse(fs.readFileSync('src/data/crdSystemSnapshot.json', 'utf8'));
  const liveRaw = JSON.parse(fs.readFileSync('src/data/work1LiveStatus.json', 'utf8'));
  const resRaw = JSON.parse(fs.readFileSync('src/data/work1ResolutionSnapshot.json', 'utf8'));

  const dataset = buildBackOfficeGridlineDataset('2026-12');

  // 1. Real canonical snapshot grounding (zero invented numbers)
  assert.equal(dataset.zeroPiiVerified, true);
  assert.equal(dataset.groups.length, 4);
  assert.equal(dataset.items.length, 12);
  assert.equal(dataset.summary.totalItems, 12);
  assert.equal(
    dataset.summary.lockedBlocksCount,
    manifestRaw.blocks.filter((b: { status: string }) => b.status === 'LOCKED').length
  );
  assert.equal(dataset.summary.totalManifestBlocks, manifestRaw.blocks.length);
  assert.equal(dataset.summary.work1Members, resRaw.kpis.total_members);
  assert.equal(dataset.summary.work1Contracts, resRaw.kpis.total_contracts);
  assert.equal(dataset.summary.branchFilesTotal, liveRaw.branch_files_total);
  assert.equal(
    dataset.summary.station4Files,
    snapshotRaw.stations.find((s: { id: string }) => s.id === 'S4').files
  );
  assert.equal(
    dataset.summary.work9TargetFiles,
    snapshotRaw.works.find((w: { id: string }) => w.id === 'WORK_9').target_files
  );
  console.log('✅ Test 1: Grounded 100% in real workLockManifest, crdSystemSnapshot, work1LiveStatus & V2 snapshot');

  // 2. 4-View model integrity & 5 Kanban columns + session override mapping
  assert.deepEqual(BACKOFFICE_STATUS_ORDER, ['todo', 'in_progress', 'blocked', 'review', 'done']);
  for (const st of BACKOFFICE_STATUS_ORDER) {
    assert.ok(
      dataset.items.some((item) => item.status === st),
      `Initial dataset must cover Kanban status column "${st}"`
    );
  }
  const overridden = buildBackOfficeGridlineDataset('2026-12', { WORK_9: 'done' });
  assert.equal(overridden.items.find((i) => i.id === 'WORK_9')?.status, 'done');
  assert.equal(overridden.summary.doneCount, dataset.summary.doneCount + 1);
  console.log('✅ Test 2: 4-track table groups, 5 Kanban statuses & status override cycle verified');

  // 3. Dynamic BOT 2026-2027 holiday-adjusted cutoff calendar & unscheduled tray
  assert.deepEqual(
    dataset.cutoffSchedules.map((s) => s.day),
    [...FIXED_CRD_CYCLE_DAYS]
  );
  const decCutoffs = Object.fromEntries(
    dataset.cutoffSchedules.map((s) => [s.day, s.calculation.cutoffDate])
  );
  assert.deepEqual(decCutoffs, {
    5: '2026-12-04',
    7: '2026-12-04',
    19: '2026-12-18',
    20: '2026-12-18',
    21: '2026-12-21',
  });
  assert.equal(dataset.calendarCells.length, 31);
  assert.ok(dataset.unscheduledTasks.length >= 4, 'Unscheduled tray must include WORK_2/8/5/CRD_WEB');
  console.log('✅ Test 3: BOT holiday-adjusted fixed cycle dates (5,7,19,20,21) & unscheduled tray verified');

  // 4. Locked WORK 1-9 Timeline flows + 100% Zero-PII & Zero-Secrets
  assert.equal(dataset.pipelines.length, 5);
  const chains = dataset.pipelines.map((p) => p.workChain);
  assert.ok(chains.includes('WORK 1 -> WORK 4 -> WORK 2'));
  assert.ok(chains.includes('WORK 3 -> WORK 4 / WORK 1'));
  assert.ok(chains.includes('WORK 6 -> WORK 7 -> 20th Cutoff'));
  assert.ok(chains.includes('WORK 8 -> WORK 3 -> WORK 1'));
  assert.ok(chains.includes('WORK 9 -> WORK 4'));

  const serialized = JSON.stringify(dataset);
  const candidate13 = serialized.match(/(?<!\d)\d(?:[\s-]?\d){12}(?!\d)/g) || [];
  assert.equal(
    candidate13.filter(isValidThaiMod11).length,
    0,
    'Dataset must contain 0 Thai National IDs'
  );
  assert.ok(
    !/(AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|github_pat_|script\.google\.com\/macros\/s\/)/i.test(
      serialized
    ),
    'Dataset must contain 0 secrets or GAS exec URLs'
  );
  console.log('✅ Test 4: 5 locked WORK 1-9 handoff pipelines & 100% Zero-PII/Zero-Secrets verified\n');
  console.log('🎉 ALL BACK-OFFICE GRIDLINE 4-VIEW CONTRACT TESTS PASSED!\n');
}

runBackOfficeGridlineTests();
