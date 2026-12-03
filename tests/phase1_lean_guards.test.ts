import assert from 'node:assert/strict';
import {
  assertMemId5,
  assertZeroPiiPayload,
  CONFIRMED_STOP_GATES,
  getSessionGatewayToken,
  isValidThaiNationalId13,
  resolveIntakeContractKey,
  setSessionGatewayToken,
  toOpaqueSourceAmount,
} from '../src/guards/crd-guards';
import { calculateMonthlyCutoff } from '../src/modules/module-a-cutoff-mapper/cutoffCalculator';

function buildSyntheticValidMod11Id(prefix12: string): string {
  assert.match(prefix12, /^\d{12}$/);
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(prefix12[i]) * (13 - i);
  }
  const check = (11 - (sum % 11)) % 10;
  return `${prefix12}${check}`;
}

function runPhase1LeanGuardTests() {
  console.log('===============================================================');
  console.log('🧪 Phase 1 Lean CRD Guards, Mod-11 & Cutoff Unit Test Suite');
  console.log('===============================================================\n');

  // 1. GATE-01: assertMemId5 rejects numbers and malformed strings; preserves leading zeros
  const validMem = assertMemId5('00123');
  assert.equal(validMem, '00123');
  assert.throws(() => assertMemId5(123 as unknown), TypeError, 'Must reject raw number');
  assert.throws(() => assertMemId5(0 as unknown), TypeError, 'Must reject numeric zero');
  assert.throws(() => assertMemId5('123'), TypeError, 'Must reject <5 digit string');
  assert.throws(() => assertMemId5('001234'), TypeError, 'Must reject >5 digit string');
  assert.throws(() => assertMemId5('0012A'), TypeError, 'Must reject non-digit characters');
  console.log('✅ Test 1: GATE-01 assertMemId5 preserved "00123" and rejected numbers/invalid formats');

  // 2. GATE-02: Dual Contract Keys (NewLoanID vs Loan_ID_Detial) & UNRESOLVED_CONTRACT_KEY bridge
  const resolved = resolveIntakeContractKey({
    NewLoanID: 'NL-2569-0041',
    Loan_ID_Detial: 'DTL-8841',
  });
  assert.equal(resolved.contractKeyStatus, 'RESOLVED');
  assert.equal(resolved.NewLoanID, 'NL-2569-0041');
  assert.equal(resolved.Loan_ID_Detial, 'DTL-8841');

  const detialOnly = resolveIntakeContractKey({
    NewLoanID: '',
    Loan_ID_Detial: 'DTL-ONLY-0009',
  });
  assert.equal(detialOnly.contractKeyStatus, 'UNRESOLVED_CONTRACT_KEY');
  assert.equal(detialOnly.NewLoanID, null);
  assert.equal(detialOnly.Loan_ID_Detial, 'DTL-ONLY-0009');
  console.log('✅ Test 2: GATE-02 Loan_ID_Detial-only row resolved safely as UNRESOLVED_CONTRACT_KEY');

  // 3. GATE-03: Thai National ID Mod-11 validation & Zero-PII payload block + Financial pass-through
  const syntheticValidId = buildSyntheticValidMod11Id('110070234567');
  const invalidCheckDigit = String((Number(syntheticValidId[12]) + 1) % 10);
  const syntheticInvalidId = `110070234567${invalidCheckDigit}`;

  assert.equal(isValidThaiNationalId13(syntheticValidId), true);
  assert.equal(isValidThaiNationalId13(syntheticInvalidId), false);

  assert.throws(
    () => assertZeroPiiPayload({ refNote: `citizen ${syntheticValidId}` }),
    /GATE-03 ZERO_PII_VIOLATION/
  );
  assert.throws(
    () =>
      assertZeroPiiPayload({
        formatted: `${syntheticValidId.slice(0, 1)}-${syntheticValidId.slice(1, 5)}-${syntheticValidId.slice(5, 10)}-${syntheticValidId.slice(10, 12)}-${syntheticValidId.slice(12)}`,
      }),
    /GATE-03 ZERO_PII_VIOLATION/
  );
  assert.throws(
    () => assertZeroPiiPayload({ memberName: 'SYNTHETIC_BLOCK_CHECK' }),
    /GATE-03 ZERO_PII_VIOLATION/
  );

  const safeOpaque = toOpaqueSourceAmount('125,000.50');
  const safePayload = assertZeroPiiPayload({
    Mem_ID: assertMemId5('00123'),
    NewLoanID: resolved.NewLoanID,
    Loan_ID_Detial: detialOnly.Loan_ID_Detial,
    principalBalance: safeOpaque,
    nonIdRef13: syntheticInvalidId,
  });
  assert.equal(safePayload.principalBalance, '125,000.50');

  setSessionGatewayToken('UNIT_TEST_SESSION_TOKEN_123');
  assert.equal(getSessionGatewayToken(), 'UNIT_TEST_SESSION_TOKEN_123');
  setSessionGatewayToken('');
  assert.equal(CONFIRMED_STOP_GATES.length, 4);
  console.log('✅ Test 3: GATE-03 Thai ID Mod-11 blocker, PII guards & OpaqueSourceAmount pass-through verified');

  // 4. Module A cutoffCalculator: Weekend & Consecutive BOT Holiday SHIFT_BACKWARD
  const bizDayCutoff = calculateMonthlyCutoff('2026-05'); // 2026-05-20 Wed
  assert.equal(bizDayCutoff.cutoffDate, '2026-05-20');
  assert.equal(bizDayCutoff.shiftedDays, 0);
  assert.equal(bizDayCutoff.adjustmentRule, 'NONE');

  const saturdayCutoff = calculateMonthlyCutoff('2026-06'); // 2026-06-20 Sat -> 2026-06-19 Fri
  assert.equal(saturdayCutoff.cutoffDate, '2026-06-19');
  assert.equal(saturdayCutoff.shiftedDays, 1);
  assert.equal(saturdayCutoff.adjustmentRule, 'SHIFT_BACKWARD_1_BIZ_DAY');

  const sundayCutoff = calculateMonthlyCutoff('2026-09'); // 2026-09-20 Sun -> 2026-09-18 Fri
  assert.equal(sundayCutoff.cutoffDate, '2026-09-18');
  assert.equal(sundayCutoff.shiftedDays, 2);

  const botHolidayOn20 = calculateMonthlyCutoff('2027-05'); // 2027-05-20 Visakha Bucha Day -> 2027-05-19
  assert.equal(botHolidayOn20.cutoffDate, '2027-05-19');
  assert.equal(botHolidayOn20.skippedDates[0]?.reason, 'BOT_HOLIDAY');

  // Consecutive holiday + weekend: 2027-07-17(Sat), 2027-07-18(Sun), 2027-07-19(BOT Holiday) + extra 2027-07-20 -> Fri 2027-07-16
  const consecutiveCutoff = calculateMonthlyCutoff('2027-07', {
    extraHolidays: new Set(['2027-07-20']),
  });
  assert.equal(consecutiveCutoff.cutoffDate, '2027-07-16');
  assert.equal(consecutiveCutoff.shiftedDays, 4);

  // Songkran consecutive 2026-04-13..15 + Sat 11 + Sun 12 -> 2026-04-10
  const songkranShift = calculateMonthlyCutoff('2026-04', { defaultDay: 15 });
  assert.equal(songkranShift.cutoffDate, '2026-04-10');
  assert.equal(songkranShift.shiftedDays, 5);
  console.log('✅ Test 4: Module A cutoffCalculator weekend & multi-day Thai BOT holiday SHIFT_BACKWARD verified');

  console.log('\n🎉 ALL PHASE 1 LEAN GUARD & CUTOFF UNIT TESTS PASSED!');
}

runPhase1LeanGuardTests();
