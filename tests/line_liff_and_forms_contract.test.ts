/**
 * Contract Test Suite — CRD-WEB-LINE-LIFF-AND-FORMS-20261229
 * Verifies:
 * 1. LINE LIFF Full-Screen App Mode (2013484495-N2OYd1jm capital O), normal browser fallback, ?liff=1, & manifest standalone.
 * 2. Dedicated /forms route for 10-branch (ศปง.) intake portal (Zero-PII, mobile-first, zero overlapping Payload button).
 * 3. Cloud Ops Rich Menu deploy reads ADMIN_LIFF_URL, BRANCH_LIFF_URL, LINE_BRANCH_GROUP_URL while keeping Google Sheets/Docs/Apps Script as external URLs.
 * 4. Protected Core Files remain 100% untouched.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import {
  DEFAULT_ADMIN_LIFF_ID,
  DEFAULT_BRANCH_LIFF_ID,
  detectLiffContext,
  initializeLineLiff,
  isValidLiffId,
  resolveConfiguredLiffId,
  resolveSafeLiffStateTarget,
} from '../src/lib/line-liff.js';
import {
  BRANCH_INTAKE_CATEGORIES,
  FTC_10_BRANCH_CENTERS,
  buildBranchIntakeReceipt,
  createEmptyBranchCounts,
  detectPiiInBranchNote,
  formatZeroPiiLineSummary,
} from '../src/lib/branch-forms-portal.js';
import {
  DEFAULT_ADMIN_LIFF_URL,
  DEFAULT_BRANCH_LIFF_URL,
  buildDualRichMenuAreas,
} from '../ops/line-oa/create-admin-rich-menu.mjs';

async function runTests() {
  console.log('===================================================================');
  console.log('🧪 LINE LIFF Full-Screen + /forms 10-Branch Portal Contract Suite');
  console.log('===================================================================\n');

  // 1. LIFF ID exact check (capital O, not digit 0) & context detection
  assert.equal(DEFAULT_ADMIN_LIFF_ID, '2013484495-N2OYd1jm');
  assert.equal(DEFAULT_ADMIN_LIFF_ID[13], 'O', 'Character after N2 must be capital letter O');
  assert.equal(DEFAULT_BRANCH_LIFF_ID, '2013484495-2dxTAju5');
  assert.equal(isValidLiffId(DEFAULT_ADMIN_LIFF_ID), true);
  assert.equal(isValidLiffId(DEFAULT_BRANCH_LIFF_ID), true);
  assert.equal(isValidLiffId('invalid-id'), false);

  assert.equal(
    resolveConfiguredLiffId({ pathname: '/', search: '', envLiffId: '' }),
    '2013484495-N2OYd1jm'
  );
  assert.equal(
    resolveConfiguredLiffId({
      pathname: '/forms',
      search: '?liffId=2013484495-2dxTAju5',
      envLiffId: '2013484495-N2OYd1jm',
    }),
    '2013484495-2dxTAju5'
  );

  const normalBrowser = detectLiffContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0.0.0 Safari/537.36',
    search: '',
  });
  assert.equal(normalBrowser.shouldActivateFullScreen, false);

  const queryLiff = detectLiffContext({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1',
    search: '?liff=1',
  });
  assert.equal(queryLiff.shouldActivateFullScreen, true);
  assert.equal(queryLiff.isExplicitLiffParam, true);

  const lineWebView = detectLiffContext({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1 Line/15.2.0 LIFF',
    search: '',
  });
  assert.equal(lineWebView.shouldActivateFullScreen, true);
  assert.equal(lineWebView.isLineUserAgent, true);

  assert.equal(resolveSafeLiffStateTarget('?liff.state=%2Fforms'), '/forms');
  assert.equal(resolveSafeLiffStateTarget('?liff.state=%2F%2Fevil.example'), null);
  assert.equal(resolveSafeLiffStateTarget('?liff.state=https%3A%2F%2Fevil.example'), null);

  const stdSnap = await initializeLineLiff({
    pathname: '/',
    search: '',
    userAgent: 'Mozilla/5.0 Chrome/136.0',
  });
  assert.equal(stdSnap.status, 'browser-standard');
  assert.equal(stdSnap.isLiffMode, false);

  const simSnap = await initializeLineLiff({
    pathname: '/forms',
    search: '?liff=1',
    userAgent: 'Mozilla/5.0 Chrome/136.0',
  });
  assert.equal(simSnap.status, 'liff-simulated');
  assert.equal(simSnap.isLiffMode, true);
  console.log('✅ Test 1: LINE LIFF ID (capital O), ?liff=1, & normal browser fallback verified');

  // 2. Manifest standalone preservation
  const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8')) as Record<
    string,
    unknown
  >;
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  console.log('✅ Test 2: public/manifest.webmanifest standalone configuration preserved');

  // 3. 10-Branch (ศปง.) Zero-PII intake portal logic & PII guard
  assert.equal(FTC_10_BRANCH_CENTERS.length, 10);
  assert.deepEqual(
    FTC_10_BRANCH_CENTERS.map((b) => b.code),
    ['PK', 'CB', 'SK', 'YST', 'NK', 'CM', 'SR', 'KK', 'KJP', 'NST']
  );
  assert.equal(BRANCH_INTAKE_CATEGORIES.length, 8);

  const zeroReceipt = buildBranchIntakeReceipt({
    branchCode: 'PK',
    reportMonth: '2026-12',
    counts: createEmptyBranchCounts(),
    attachmentSentViaEmail: false,
    note: 'ไม่มีรายการส่งในรอบเดือนนี้',
    now: new Date('2026-12-29T12:00:00Z'),
  });
  assert.equal(zeroReceipt.submissionStatus, 'ZERO_CONFIRMED');
  assert.equal(zeroReceipt.totalItems, 0);
  assert.equal(zeroReceipt.zeroPiiVerified, true);

  const nonZeroCounts = createEmptyBranchCounts();
  nonZeroCounts['01_DEBT'] = 12;
  nonZeroCounts['05_1_PM'] = 3;
  const activeReceipt = buildBranchIntakeReceipt({
    branchCode: 'CM',
    reportMonth: '2026-12',
    counts: nonZeroCounts,
    attachmentSentViaEmail: true,
    note: 'ส่งเมลแล้ว 2 ไฟล์',
    now: new Date('2026-12-29T12:00:00Z'),
  });
  assert.equal(activeReceipt.submissionStatus, 'SUBMITTED_COUNTS');
  assert.equal(activeReceipt.totalItems, 15);
  const summaryText = formatZeroPiiLineSummary(activeReceipt);
  assert.ok(summaryText.includes('[CM] ศูนย์ประสานงานเชียงใหม่'));
  assert.ok(summaryText.includes('15 รายการ'));

  // PII blocking assertions
  assert.equal(detectPiiInBranchNote('1101400123456').hasPii, true);
  assert.equal(detectPiiInBranchNote('โทร 081-234-5678').hasPii, true);
  assert.equal(detectPiiInBranchNote('นายสมมติ ทดสอบ').hasPii, true);
  assert.equal(detectPiiInBranchNote('00123 ทดสอบ ระบบ').hasPii, true);
  assert.equal(detectPiiInBranchNote('ส่งเมลแล้ว 3 ไฟล์ เวลา 14:20 น.').hasPii, false);
  console.log('✅ Test 3: 10-Branch (ศปง.) Zero-PII intake receipt & strict PII blocker verified');

  // 4. Dedicated /forms route wiring & no overlapping Payload button
  const appSrc = fs.readFileSync('src/App.tsx', 'utf8');
  const formsSrc = fs.readFileSync('src/pages/BranchFormsPortalPage.tsx', 'utf8');
  const vercelJson = JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as {
    rewrites?: Array<{ source: string; destination: string }>;
  };

  assert.ok(appSrc.includes('path="/forms"'), 'App.tsx must register /forms route');
  assert.ok(appSrc.includes('<LiffProvider>'), 'App.tsx must wrap routes in LiffProvider');
  assert.ok(!formsSrc.includes('PayloadLogsModal'), '/forms must not mount PayloadLogsModal');
  assert.ok(!formsSrc.includes('FloatingBottomDock'), '/forms must not mount FloatingBottomDock');
  assert.ok(!/fixed\s+[^"']*bottom-/.test(formsSrc), '/forms must have zero fixed-bottom overlapping buttons');
  assert.ok(
    vercelJson.rewrites?.some((r) => r.destination === '/index.html' && r.source.includes('(?!api/)')),
    'vercel.json SPA fallback must serve /forms'
  );
  console.log('✅ Test 4: Dedicated /forms route wired cleanly with zero overlapping Payload/dock buttons');

  // 5. Cloud Ops workflow & Dual Rich Menu LIFF + external URL preservation
  const workflowYml = fs.readFileSync('.github/workflows/crd-cloud-ops.yml', 'utf8');
  for (const key of [
    'VITE_LINE_LIFF_ID',
    'ADMIN_LIFF_URL: ${{ secrets.ADMIN_LIFF_URL }}',
    'BRANCH_LIFF_URL: ${{ secrets.BRANCH_LIFF_URL }}',
    'LINE_BRANCH_GROUP_URL',
  ]) {
    assert.ok(workflowYml.includes(key), `crd-cloud-ops.yml missing ${key}`);
  }

  assert.equal(DEFAULT_ADMIN_LIFF_URL, 'https://liff.line.me/2013484495-N2OYd1jm');
  assert.equal(DEFAULT_BRANCH_LIFF_URL, 'https://liff.line.me/2013484495-2dxTAju5');

  const sampleSixAdminCards = [
    { type: 'uri', label: 'CRD WEB', uri: 'https://crd.nateework.cloud' },
    { type: 'uri', label: 'Tracker Sheet', uri: 'https://docs.google.com/spreadsheets/d/15Pcrq0d4O5I4OZKRS64PcRiVtAHYTZ0JFATdFsCNx88/edit' },
    { type: 'uri', label: 'Control Sheet', uri: 'https://docs.google.com/spreadsheets/d/1KEUmhzxmapGoAizuV5AzElDsCtaI9uL0NIQ9V-P4uE4/edit' },
    { type: 'uri', label: 'Master Plan', uri: 'https://docs.google.com/document/d/1WX5hJNgc4UyjrioQAdE4D57iQdlhfMqhFIF_aApqqNE/edit' },
    { type: 'uri', label: 'FTC Welfare', uri: 'https://ftc-welfare.netlify.app' },
    { type: 'uri', label: 'Apps Script', uri: 'https://script.google.com/d/1Zc55nNAGM6rUYAcpnrkhxhH241krpNmmJPx-V7EVC3Bxgh2S8RFjn3x9/edit' },
  ];

  const { userAreas, adminAreas } = buildDualRichMenuAreas({
    adminLiffUrl: DEFAULT_ADMIN_LIFF_URL,
    branchLiffUrl: DEFAULT_BRANCH_LIFF_URL,
    branchGroupUrl: 'https://line.me/ti/g/sample_branch_group',
    sixCardActions: sampleSixAdminCards,
  });

  assert.equal(userAreas[0]?.action.uri, DEFAULT_BRANCH_LIFF_URL);
  assert.equal(userAreas[1]?.action.uri, DEFAULT_ADMIN_LIFF_URL);
  assert.equal(userAreas[2]?.action.uri, 'https://ftc-welfare.netlify.app');
  assert.equal(userAreas[3]?.action.uri, 'https://line.me/ti/g/sample_branch_group');

  assert.equal(adminAreas[0]?.action.uri, DEFAULT_BRANCH_LIFF_URL);
  assert.equal(adminAreas[1]?.action.uri, DEFAULT_ADMIN_LIFF_URL);
  assert.equal(adminAreas[2]?.action.uri, sampleSixAdminCards[1].uri, 'Google Sheets URL must remain external');
  assert.equal(adminAreas[3]?.action.uri, sampleSixAdminCards[2].uri, 'Control Sheet URL must remain external');
  assert.equal(adminAreas[4]?.action.uri, sampleSixAdminCards[3].uri, 'Google Docs URL must remain external');
  assert.equal(adminAreas[5]?.action.uri, sampleSixAdminCards[4].uri, 'FTC Welfare URL must remain external');
  assert.equal(adminAreas[6]?.action.uri, sampleSixAdminCards[5].uri, 'Apps Script URL must remain external');
  console.log('✅ Test 5: Cloud Ops Rich Menu LIFF secrets & external Google Sheets/Docs/GAS URLs verified');

  // 6. Protected Core Files 0-diff assertion
  const protectedFiles = [
    'api/crd-gateway.ts',
    'src/services/backendGateway.ts',
    'src/services/work4Service.ts',
    'branch-portal/gas/Code.gs',
    'gas-sync/GasSync.gs',
  ];
  const changedOutput = execSync('git status --porcelain', { encoding: 'utf8' });
  for (const pf of protectedFiles) {
    assert.ok(!changedOutput.includes(pf), `Protected core file must NOT be modified: ${pf}`);
  }
  console.log('✅ Test 6: Protected Core Files verified at 0 diffs\n');
  console.log('🎉 ALL LINE LIFF & /FORMS CONTRACT TESTS PASSED!\n');
}

await runTests();
