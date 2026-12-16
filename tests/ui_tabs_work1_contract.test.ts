import assert from 'node:assert/strict';
import {
  BOARD_TABS,
  ELEMENT_TAB,
  defaultTab,
  resolveTab,
} from '../src/lib/board-tabs.js';
import { summarizeWork1 } from '../src/lib/work1-live.js';

function runUiTabsAndWork1Tests() {
  console.log('===============================================================');
  console.log('🧪 UI Liquid Tabs & WORK 1 Consolidation Contract Test Suite');
  console.log('===============================================================\n');

  // 1. Front Office must have exactly 4 tabs and NO standalone work1 tab
  const frontendIds = BOARD_TABS.frontend.map((t) => t.id);
  assert.deepEqual(frontendIds, ['works', 'a6', 'branches', 'workspace']);
  assert.equal(frontendIds.includes('work1'), false, 'Standalone work1 tab must be removed');
  assert.equal(defaultTab('frontend'), 'works');
  assert.equal(resolveTab('frontend', 'work1'), 'works', 'Legacy ?tab=work1 must resolve to works');
  assert.equal(resolveTab('frontend', 'a6'), 'a6');
  console.log('✅ Test 1: BOARD_TABS.frontend consolidated to 4 tabs and ?tab=work1 falls back to works');

  // 2. ELEMENT_TAB['crd-work1-board'] maps to frontend/works
  assert.deepEqual(ELEMENT_TAB['crd-work1-board'], { category: 'frontend', tab: 'works' });
  assert.deepEqual(ELEMENT_TAB['crd-work6-checklist-studio'], { category: 'frontend', tab: 'works' });
  assert.deepEqual(ELEMENT_TAB['work-isolated-panel'], { category: 'frontend', tab: 'works' });
  assert.deepEqual(ELEMENT_TAB['work4-a6-preview-panel'], { category: 'frontend', tab: 'a6' });
  assert.deepEqual(ELEMENT_TAB['crd-branch-onedrive-hub'], { category: 'frontend', tab: 'branches' });
  assert.deepEqual(ELEMENT_TAB['crd-workspace-hub'], { category: 'frontend', tab: 'workspace' });
  console.log('✅ Test 2: ELEMENT_TAB mappings verified across all Front Office entries');

  // 3. Back Office has 4 tabs (including gridline) & Security tabs remain 3 tabs
  assert.deepEqual(
    BOARD_TABS.backend.map((t) => t.id),
    ['gridline', 'cutoff', 'script', 'tools']
  );
  assert.deepEqual(ELEMENT_TAB['crd-backoffice-gridline-board'], {
    category: 'backend',
    tab: 'gridline',
  });
  assert.deepEqual(
    BOARD_TABS.security.map((t) => t.id),
    ['gate', 'audit', 'utilities']
  );
  console.log('✅ Test 3: Back Office (4 tabs w/ gridline) & Security & Gateway tab definitions verified');

  // 4. summarizeWork1 excludes test branches and computes Zero-PII counts cleanly
  const summary = summarizeWork1({
    run_id: 'TEST-RUN-01',
    run_time: '2026-12-13 00:00:00',
    report_month: '2026-12',
    status_level: 'Prepared',
    agenda_441: 2,
    agenda_442: 3,
    total_cases: 5,
    branches: [
      { row_id: 'B01', branch: 'สาขาทดสอบ', total_files: 9, w1_files: 9, status: 'OK' },
      { row_id: 'B02', branch: 'ศูนย์ทดสอบ neovibes', total_files: 4, w1_files: 2, status: 'OK' },
      { row_id: 'PK', branch: 'สาขา PK', total_files: 3, w1_files: 1, status: 'OK' },
      { row_id: 'CB', branch: 'สาขา CB', total_files: 2, w1_files: 0, status: 'OTHER' },
      { row_id: 'SK', branch: 'สาขา SK', total_files: 0, w1_files: 0, status: 'NONE' },
    ],
  });
  assert.equal(summary.branches.length, 3);
  assert.equal(summary.sentW1, 1);
  assert.equal(summary.sentAny, 2);
  assert.equal(summary.totalCases, 5);
  console.log('✅ Test 4: summarizeWork1 excludes test branches cleanly');

  console.log('\n🎉 ALL UI LIQUID TABS & WORK 1 CONSOLIDATION TESTS PASSED!\n');
}

runUiTabsAndWork1Tests();
