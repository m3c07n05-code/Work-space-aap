import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  RESOLUTION_BUCKET_ORDER,
  computeResolutionOverview,
  getRoundDrilldownForBucket,
  getWork1ResolutionSnapshot,
  getWork1Summary,
} from '../src/lib/work1-live.js';

function isValidThaiMod11(digits: string): boolean {
  const clean = digits.replace(/[\s-]+/g, '');
  if (!/^\d{13}$/.test(clean) || /^(\d)\1{12}$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(clean[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(clean[12]);
}

function runWork1V2ResolutionTests() {
  console.log('===============================================================');
  console.log('🧪 WORK 1 Excel V2 Pre-Computed Snapshot & Drill-Down Test Suite');
  console.log('===============================================================\n');

  const snapshot = getWork1ResolutionSnapshot();
  const liveSummary = getWork1Summary();

  // 1. Metadata & Zero-PII invariants
  assert.equal(snapshot.schema_version, '2.0.0');
  assert.equal(snapshot.zero_pii, true);
  assert.equal(snapshot.threshold_days, 60);
  assert.equal(snapshot.buckets.length, 5);
  assert.equal(snapshot.groups.length, 2);
  assert.equal(snapshot.rounds.length, 40);

  const rawJson = fs.readFileSync('src/data/work1ResolutionSnapshot.json', 'utf8');
  const candidate13 = rawJson.match(/(?<!\d)\d(?:[\s-]?\d){12}(?!\d)/g) || [];
  const validMod11 = candidate13.filter(isValidThaiMod11);
  assert.equal(validMod11.length, 0, 'work1ResolutionSnapshot.json must contain 0 Thai National IDs');
  assert.ok(
    !/"(member_name|full_name|mem_id|citizen_id|national_id|address|phone)"\s*:/i.test(rawJson),
    'work1ResolutionSnapshot.json must contain 0 PII fields'
  );
  console.log('✅ Test 1: Zero-PII, schema_version 2.0.0, 5 buckets, 2 groups, 40 rounds verified');

  // 2. Exact 5-bucket totals & KPI parity
  assert.deepEqual(
    snapshot.buckets.map((b) => b.code),
    [...RESOLUTION_BUCKET_ORDER]
  );
  assert.deepEqual(
    snapshot.buckets.map((b) => b.members),
    [76, 202, 51, 16, 86]
  );
  assert.deepEqual(
    snapshot.buckets.map((b) => b.contracts),
    [233, 251, 51, 20, 118]
  );
  assert.equal(snapshot.kpis.total_members, 431);
  assert.equal(snapshot.kpis.total_contracts, 673);
  assert.equal(snapshot.kpis.resolved_members, 355);
  assert.equal(snapshot.kpis.pending_members, 76);
  assert.equal(snapshot.kpis.terminated_members, 202);
  assert.equal(snapshot.kpis.resolved_not_terminated_members, 153);

  assert.equal(liveSummary.committeeResolved, 355);
  assert.equal(liveSummary.committeePending, 76);
  assert.equal(liveSummary.committeeTerminated, 202);
  assert.equal(liveSummary.committeeNotTerminated, 153);
  console.log('✅ Test 2: 5-bucket totals [76,202,51,16,86] and liveStatus KPIs (355/76/202/153) match');

  // 3. Overview filtering across group, round, and month
  const allOverview = computeResolutionOverview(snapshot, {
    group: 'all',
    roundId: 'all',
    monthKey: 'all',
  });
  assert.equal(allOverview.totalMembers, 431);
  assert.equal(allOverview.totalContracts, 673);
  assert.equal(
    allOverview.buckets.reduce((acc, b) => acc + b.members, 0),
    431
  );

  const pmOnlyOverview = computeResolutionOverview(snapshot, {
    group: 'pm_only',
    roundId: 'all',
    monthKey: 'all',
  });
  assert.equal(pmOnlyOverview.totalMembers, 183);
  assert.equal(pmOnlyOverview.totalContracts, 183);

  const pmPlusOverview = computeResolutionOverview(snapshot, {
    group: 'pm_plus_other',
    roundId: 'all',
    monthKey: 'all',
  });
  assert.equal(pmPlusOverview.totalMembers, 248);
  assert.equal(pmPlusOverview.totalContracts, 490);
  assert.equal(pmOnlyOverview.totalMembers + pmPlusOverview.totalMembers, 431);

  const r001Overview = computeResolutionOverview(snapshot, {
    group: 'all',
    roundId: 'R001',
    monthKey: 'all',
  });
  assert.equal(r001Overview.totalMembers, 8);
  assert.equal(r001Overview.totalContracts, 9);

  const m256911 = computeResolutionOverview(snapshot, {
    group: 'all',
    roundId: 'all',
    monthKey: '2569-11',
  });
  assert.equal(m256911.totalMembers, 16);
  assert.equal(m256911.totalContracts, 20);
  console.log('✅ Test 3: Group/Round/Month filters compute exact pre-computed totals cleanly');

  // 4. Drill-down breakdown matches bucket totals across all rounds
  for (const code of RESOLUTION_BUCKET_ORDER) {
    const rows = getRoundDrilldownForBucket(snapshot, code, {
      group: 'all',
      roundId: 'all',
      monthKey: 'all',
    });
    const expected = snapshot.buckets.find((b) => b.code === code)!;
    assert.equal(
      rows.reduce((s, r) => s + r.members, 0),
      expected.members,
      `Drill-down members sum mismatch for ${code}`
    );
    assert.equal(
      rows.reduce((s, r) => s + r.contracts, 0),
      expected.contracts,
      `Drill-down contracts sum mismatch for ${code}`
    );
    for (const r of rows) {
      assert.equal(r.pmOnly.members + r.pmPlusOther.members, r.members);
      assert.equal(r.pmOnly.contracts + r.pmPlusOther.contracts, r.contracts);
    }
  }
  console.log('✅ Test 4: Round drill-down rows + pm_only/pm_plus_other splits match all 5 buckets');

  console.log('\n🎉 ALL WORK 1 V2 SNAPSHOT & DRILL-DOWN CONTRACT TESTS PASSED!\n');
}

runWork1V2ResolutionTests();
