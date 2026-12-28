/**
 * Contract test — CRD-WEB-MERGE-WORK9-PORTAL-20261223
 * Verifies:
 * 1. Locked Standalone PM-Only rule (2026-12-17), NO WORK 4 coupling, NO_AUTO_PRINT (Paper=0).
 * 2. Locked A6 EMS offsets (148x105mm, X+2.0mm, Y+1.0mm, Zip Y+1.2mm, Bold, Line1 <= 42 chars).
 * 3. Exact 5-digit Mem_ID lookup (no fuzzy matching) + free-text fallback.
 * 4. Strict contract separation (multiple PM contracts separate; non-PM locked).
 * 5. WORK9_SPECIFIC_GATE (0 appendix tables, signature preserved, no silent 0.00 interest).
 * 6. Pre-print verification gate fail-closed in cloud mode.
 * 7. Canonical /work/9 route, WorkProcessSection wiring, vercel.json SPA fallback, Zero-PII/Secrets.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  WORK9_A6_LOCKED_OFFSETS,
  WORK9_LOCK_RULE_DATE,
  WORK9_NO_AUTO_PRINT,
  WORK9_NO_WORK4_COUPLING,
  WORK9_OUTPUT_TABS,
  WORK9_SAMPLE_MEMBERS,
  WORK9_STANDALONE_PM_ONLY,
  WORK9_VERIFICATION_GATES,
  WORK9_ZERO_PII_CLOUD_MODE,
  buildWork9HandoffPayload,
  canSelectWork9Contract,
  evaluateWork9PrePrintGate,
  getVisibleWork9Contracts,
  isLocalCms2Hostname,
  lookupWork9Members,
  normalizeWork9MemId,
  validateWork9AddressLine1,
} from '../src/lib/work9-letter.js';

function isValidThaiMod11(digits: string): boolean {
  const clean = digits.replace(/[\s-]+/g, '');
  if (!/^\d{13}$/.test(clean) || /^(\d)\1{12}$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(clean[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(clean[12]);
}

function runWork9PortalContractTests() {
  console.log('===============================================================');
  console.log('🧪 WORK 9 Individual Letter Studio Portal Contract Test Suite');
  console.log('===============================================================\n');

  // 1. Locked governance flags & A6 offsets
  assert.equal(WORK9_STANDALONE_PM_ONLY, true);
  assert.equal(WORK9_NO_WORK4_COUPLING, true);
  assert.equal(WORK9_NO_AUTO_PRINT, true);
  assert.equal(WORK9_ZERO_PII_CLOUD_MODE, true);
  assert.equal(WORK9_LOCK_RULE_DATE, '2026-12-17');

  assert.equal(WORK9_A6_LOCKED_OFFSETS.widthMm, 148);
  assert.equal(WORK9_A6_LOCKED_OFFSETS.heightMm, 105);
  assert.equal(WORK9_A6_LOCKED_OFFSETS.offsetXmm, 2.0);
  assert.equal(WORK9_A6_LOCKED_OFFSETS.offsetYmm, 1.0);
  assert.equal(WORK9_A6_LOCKED_OFFSETS.zipOffsetYmm, 1.2);
  assert.equal(WORK9_A6_LOCKED_OFFSETS.addressLine1MaxChars, 42);
  assert.ok(WORK9_A6_LOCKED_OFFSETS.primaryFont.includes('Bold'));
  assert.ok(WORK9_A6_LOCKED_OFFSETS.secondaryFont.includes('Bold'));
  console.log('✅ Test 1: Standalone PM-Only flags & locked A6 EMS offsets verified');

  // 2. Exact 5-digit Mem_ID lookup & free-text search fallback
  assert.equal(normalizeWork9MemId('1'), '00001');
  assert.equal(normalizeWork9MemId('00002'), '00002');
  const exactHit = lookupWork9Members('00001', '');
  assert.equal(exactHit.mode, 'exact_memid');
  assert.equal(exactHit.exactMismatch, false);
  assert.equal(exactHit.matches.length, 1);
  assert.equal(exactHit.matches[0]?.memId, '00001');

  const exactMiss = lookupWork9Members('99999', '');
  assert.equal(exactMiss.mode, 'exact_memid');
  assert.equal(exactMiss.exactMismatch, true);
  assert.equal(exactMiss.matches.length, 0);

  const freeTextHit = lookupWork9Members('', 'PM-SAMPLE-2569-014');
  assert.equal(freeTextHit.mode, 'free_text');
  assert.equal(freeTextHit.matches.length, 1);
  assert.equal(freeTextHit.matches[0]?.memId, '00002');
  console.log('✅ Test 2: Exact 5-digit Mem_ID lookup (zero fuzzy match) & free-text fallback verified');

  // 3. Strict contract separation & PM-only filter
  const member1 = WORK9_SAMPLE_MEMBERS[0];
  assert.equal(member1.memId, '00001');
  const pmOnly = getVisibleWork9Contracts(member1.contracts, false);
  const allRows = getVisibleWork9Contracts(member1.contracts, true);
  assert.equal(pmOnly.length, 2);
  assert.equal(allRows.length, 3);
  assert.notEqual(pmOnly[0]?.newLoanId, pmOnly[1]?.newLoanId);

  const nonPmRow = allRows.find((c) => c.contractCategory === 'NON_PM');
  assert.ok(nonPmRow, 'Expected at least 1 locked NON_PM sample row');
  assert.equal(canSelectWork9Contract(pmOnly[0]), true);
  assert.equal(canSelectWork9Contract(nonPmRow), false);
  console.log('✅ Test 3: Strict contract separation (2 PM contracts distinct + NON_PM locked) verified');

  // 4. All 3 standalone output tabs & WORK9_SPECIFIC_GATE
  const tabLabels = WORK9_OUTPUT_TABS.map((t) => t.label);
  assert.deepEqual(tabLabels, ['หนังสือแจ้งชำระหนี้', 'ใบนำส่ง A4', 'ใบฟ้า EMS A6']);

  for (const m of WORK9_SAMPLE_MEMBERS) {
    assert.ok(m.displayName.includes('[SAMPLE DATA]'), 'Sample member must show [SAMPLE DATA]');
    const addrCheck = validateWork9AddressLine1(m.addressLine1);
    assert.equal(addrCheck.valid, true, `Address line 1 exceeds 42 chars for ${m.memId}`);
    for (const c of m.contracts) {
      assert.equal(c.appendixTableCount, 0);
      assert.equal(c.signaturePreserved, true);
      assert.ok(
        c.accruedInterestDisplay.includes('รอเติมดอกเบี้ย'),
        `Contract ${c.newLoanId} must not display silent 0.00 interest`
      );
      assert.ok(
        !/\b0\.00\b/.test(c.accruedInterestDisplay),
        `Contract ${c.newLoanId} must never output silent 0.00`
      );
    }
  }
  console.log('✅ Test 4: 3 output tabs & WORK9_SPECIFIC_GATE (0 appendix tables, no silent 0.00, <=42 chars) verified');

  // 5. Fail-closed pre-print gate & handoff payload
  assert.equal(isLocalCms2Hostname('crd.nateework.cloud'), false);
  assert.equal(isLocalCms2Hostname('localhost'), true);
  assert.equal(isLocalCms2Hostname('127.0.0.1'), true);

  const partialEval = evaluateWork9PrePrintGate({ 'gate-single-contract': true }, pmOnly[0], false);
  assert.equal(partialEval.handoffStatus, 'BLOCKED_INCOMPLETE_CHECKLIST');
  assert.equal(partialEval.canEnableLocalHandoff, false);

  const allChecked: Record<string, boolean> = {};
  for (const g of WORK9_VERIFICATION_GATES) allChecked[g.id] = true;

  const cloudEval = evaluateWork9PrePrintGate(allChecked, pmOnly[0], false);
  assert.equal(cloudEval.allChecklistPassed, true);
  assert.equal(cloudEval.handoffStatus, 'BLOCKED_CLOUD_FAIL_CLOSED');
  assert.equal(cloudEval.canEnableLocalHandoff, false);

  const localEval = evaluateWork9PrePrintGate(allChecked, pmOnly[0], true);
  assert.equal(localEval.handoffStatus, 'READY_CMS2_LOCAL_DRYRUN');
  assert.equal(localEval.canEnableLocalHandoff, true);

  const payload = buildWork9HandoffPayload(member1, pmOnly[0], 'ems_a6', allChecked, false);
  assert.equal(payload.standalonePmOnly, true);
  assert.equal(payload.work4Coupling, false);
  assert.equal(payload.noAutoPrint, true);
  assert.equal(payload.paper, 0);
  assert.equal(payload.sampleDataMode, true);
  console.log('✅ Test 5: Pre-print verification gate fails closed in cloud mode & preserves Paper=0');

  // 6. Route, UI wiring, vercel.json & Zero-PII/Zero-Secrets static assertions
  const studioSrc = fs.readFileSync('src/components/work/Work9IndividualLetterStudio.tsx', 'utf8');
  const libSrc = fs.readFileSync('src/lib/work9-letter.ts', 'utf8');
  const appSrc = fs.readFileSync('src/App.tsx', 'utf8');
  const processSrc = fs.readFileSync('src/components/crd/WorkProcessSection.jsx', 'utf8');
  const vercelJson = JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as {
    rewrites?: Array<{ source: string; destination: string }>;
  };

  for (const marker of [
    '<OtpInput',
    'length={5}',
    'mode="numeric"',
    'groupEvery={0}',
    '[SAMPLE DATA]',
    'NO_AUTO_PRINT',
    'crd-waterdrop-track',
    'crd-waterdrop-pill',
    '148×105mm',
  ]) {
    assert.ok(studioSrc.includes(marker), `Work9IndividualLetterStudio missing ${marker}`);
  }
  const combined = `${libSrc}\n${studioSrc}`;
  assert.ok(!/\bfetch\s*\(/i.test(combined), 'WORK 9 studio must not call fetch()');
  assert.ok(!/\baxios\b/i.test(combined), 'WORK 9 studio must not use axios');
  assert.ok(!/window\.print\s*\(/i.test(combined), 'WORK 9 studio must NEVER call window.print()');

  assert.ok(appSrc.includes('path="/work/9"'), 'App.tsx must register canonical /work/9 route');
  assert.ok(processSrc.includes('Work9IndividualLetterStudio'), 'WorkProcessSection must wire Work9IndividualLetterStudio');
  assert.ok(processSrc.includes('/work/9'), 'WorkProcessSection must link to /work/9');
  assert.ok(
    vercelJson.rewrites?.some((r) => r.destination === '/index.html' && r.source.includes('(?!api/)')),
    'vercel.json must rewrite /work/9 to /index.html'
  );

  const candidate13 = combined.match(/(?<!\d)\d(?:[\s-]?\d){12}(?!\d)/g) || [];
  assert.equal(candidate13.filter(isValidThaiMod11).length, 0, 'Zero valid Thai National IDs allowed');
  assert.ok(
    !/AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|xox[bp]-|client_secret/.test(combined),
    'Zero secrets allowed'
  );
  console.log('✅ Test 6: /work/9 route, OtpInput, waterdrop pills, SPA fallback & Zero-PII/Secrets verified\n');
  console.log('🎉 ALL WORK 9 PORTAL CONTRACT TESTS PASSED!\n');
}

runWork9PortalContractTests();
