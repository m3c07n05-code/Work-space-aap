import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  MAX_PDF_UPLOAD_BYTES,
  WORK6_OFFICIAL_FORM_TITLE,
  WORK6_STEPS,
  ZERO_PII_LOCAL_ONLY,
  buildMinimalSyntheticPdfBytes,
  computeWork6ChecklistSummary,
  createInitialWork6ItemStates,
  createSyntheticDemoPdfPages,
  cycleWork6ItemStatus,
  formatPageRanges,
  getVisibleWork6ChecklistItems,
  parseFirstPageNumber,
  runLocalKeywordAutoMatch,
} from '../src/lib/work6-checklist.js';

function isValidThaiMod11(digits: string): boolean {
  const clean = digits.replace(/[\s-]+/g, '');
  if (!/^\d{13}$/.test(clean) || /^(\d)\1{12}$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(clean[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(clean[12]);
}

function runWork6ChecklistContractTests() {
  console.log('===============================================================');
  console.log('🧪 WORK 6 Checklist Studio & Local-Only Zero-PII Contract Suite');
  console.log('===============================================================\n');

  // 1. Official 3 sections, 4 workflow steps, 50 MB guard & Zero-PII Local-Only flag
  assert.equal(ZERO_PII_LOCAL_ONLY, true);
  assert.equal(MAX_PDF_UPLOAD_BYTES, 50 * 1024 * 1024);
  assert.ok(WORK6_OFFICIAL_FORM_TITLE.includes('ชุดที่ 23'));
  assert.equal(WORK6_STEPS.length, 4);

  const salariedWithGuarantor = getVisibleWork6ChecklistItems('salaried', true);
  assert.equal(salariedWithGuarantor.filter((i) => i.section === 'section1').length, 5);
  assert.equal(salariedWithGuarantor.filter((i) => i.section === 'section2').length, 3);
  assert.equal(salariedWithGuarantor.filter((i) => i.section === 'section3').length, 4);
  console.log('✅ Test 1: Official 3 sections (5 + 3 + 4 = 12 items for salaried + guarantor) verified');

  // 2. Profession switcher & guarantor toggle filter cleanly without false missing counts
  const selfNoGuarantor = getVisibleWork6ChecklistItems('self_employed', false);
  assert.equal(selfNoGuarantor.filter((i) => i.section === 'section2').length, 3);
  assert.equal(selfNoGuarantor.filter((i) => i.section === 'section3').length, 2);
  assert.ok(!selfNoGuarantor.some((i) => i.requiresGuarantor));

  const amwayWithGuarantor = getVisibleWork6ChecklistItems('amway', true);
  assert.equal(amwayWithGuarantor.filter((i) => i.section === 'section2').length, 5);
  assert.ok(amwayWithGuarantor.some((i) => i.title.includes('Dream Sheet')));
  assert.equal(amwayWithGuarantor.length, 14);
  console.log('✅ Test 2: Profession switcher (salaried/self_employed/amway) & guarantor toggle verified');

  // 3. Thai keyword auto-matcher, page ranges, cycle status & live summary counters
  const demoPages = createSyntheticDemoPdfPages();
  const initialStates = createInitialWork6ItemStates(salariedWithGuarantor);
  const matchResult = runLocalKeywordAutoMatch(salariedWithGuarantor, demoPages, initialStates);

  assert.equal(matchResult.scannedPageCount, 0);
  assert.equal(matchResult.nextStates['s1-request']?.status, 'found');
  assert.equal(matchResult.nextStates['s1-request']?.pageNote, '1');
  assert.equal(matchResult.nextStates['s3-ncb']?.status, 'found');
  assert.equal(matchResult.nextStates['s3-ncb']?.pageNote, '2');

  const summary = computeWork6ChecklistSummary(salariedWithGuarantor, matchResult.nextStates);
  assert.equal(summary.totalVisible, 12);
  assert.ok(summary.foundCount >= 8);
  assert.equal(summary.foundCount + summary.missingCount + summary.uncertainCount, 12);
  assert.equal(formatPageRanges([1, 2, 6, 7, 8]), '1-2, 6-8');
  assert.equal(parseFirstPageNumber('2, 6-8', 10), 2);
  assert.equal(cycleWork6ItemStatus('missing'), 'found');
  assert.equal(cycleWork6ItemStatus('found'), 'uncertain');
  assert.equal(cycleWork6ItemStatus('uncertain'), 'missing');

  // Image-only scanned PDF falls back to uncertain locally (never fails open or uploads)
  const scannedOnly = runLocalKeywordAutoMatch(salariedWithGuarantor, [
    { pageNumber: 1, fileName: 'scan.pdf', text: '' },
    { pageNumber: 2, fileName: 'scan.pdf', text: '   ' },
  ]);
  assert.equal(scannedOnly.scannedPageCount, 2);
  assert.equal(scannedOnly.nextStates['s1-request']?.status, 'uncertain');
  console.log('✅ Test 3: Thai keyword auto-matcher, scanned-page fallback, status cycling & counters verified');

  // 4. Zero Cloud PII Exfiltration & Valid Minimal Synthetic PDF Bytes
  const pdfBytes = buildMinimalSyntheticPdfBytes();
  const pdfHead = new TextDecoder().decode(pdfBytes.slice(0, 8));
  assert.equal(pdfHead, '%PDF-1.4');

  const studioSource = fs.readFileSync('src/components/crd/Work6ChecklistStudio.tsx', 'utf8');
  const helperSource = fs.readFileSync('src/lib/work6-checklist.ts', 'utf8');
  const combinedSource = `${studioSource}\n${helperSource}`;

  assert.ok(!/\bfetch\s*\(/i.test(combinedSource), 'Work6ChecklistStudio must NEVER call fetch()');
  assert.ok(!/\baxios\b/i.test(combinedSource), 'Work6ChecklistStudio must NEVER use axios');
  assert.ok(
    !/script\.google\.com\/macros\/s\/|sendToUserBackend|backendGateway/i.test(combinedSource),
    'Work6ChecklistStudio must remain 100% Local-Only without backend/cloud upload'
  );

  const candidate13 = combinedSource.match(/(?<!\d)\d(?:[\s-]?\d){12}(?!\d)/g) || [];
  assert.equal(
    candidate13.filter(isValidThaiMod11).length,
    0,
    'WORK 6 modules must contain 0 real Thai National IDs'
  );
  console.log('✅ Test 4: 0 fetch/cloud exfiltration, 0 Thai National IDs & valid synthetic PDF verified\n');
  console.log('🎉 ALL WORK 6 CHECKLIST STUDIO CONTRACT TESTS PASSED!\n');
}

runWork6ChecklistContractTests();
