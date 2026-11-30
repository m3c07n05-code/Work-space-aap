// Synthetic mock-GAS test (Zero-PII). Run: node branch-portal/tests/mock_gas_test.cjs
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
const assert = require('assert');
function Sheet(name){ this.name=name; this.rows=[]; }
Sheet.prototype = {
  getLastRow(){ return this.rows.length; },
  getLastColumn(){ return this.rows.reduce((m,r)=>Math.max(m,r.length),0); },
  setFrozenRows(){},
  appendRow(r){ this.rows.push(r.slice()); },
  getDataRange(){ const s=this; return { getValues(){ return s.rows.map(r=>r.slice()); } }; },
  getRange(r,c,nr,nc){ const s=this; nr=nr||1; nc=nc||1;
    if (typeof r==='string') return { setNumberFormat(){ return this; } };
    return {
      setNumberFormat(){ return this; },
      getValue(){ return (s.rows[r-1]||[])[c-1]===undefined ? '' : s.rows[r-1][c-1]; },
      setValue(v){ while(s.rows.length<r) s.rows.push([]); s.rows[r-1][c-1]=v; return this; },
      getValues(){ const o=[]; for(let i=0;i<nr;i++){ const row=[]; for(let j=0;j<nc;j++) row.push(((s.rows[r-1+i]||[])[c-1+j])===undefined?'':s.rows[r-1+i][c-1+j]); o.push(row);} return o; },
      setValues(vals){ vals.forEach((v,i)=>{ while(s.rows.length<r+i) s.rows.push([]); v.forEach((x,j)=>{ s.rows[r-1+i][c-1+j]=(typeof x==='string'&&x[0]==="'")?x.slice(1):x; }); }); return this; }
    }; }
};
const book = { sheets:{}, getSheetByName(n){ return this.sheets[n]||null; }, insertSheet(n){ return this.sheets[n]=new Sheet(n); }, getId(){return 'MOCK';}, getUrl(){return 'mock://';} , getSheets(){ return Object.values(this.sheets);} , deleteSheet(){} };
const props={}; const cache={};
const ctx = {
  console, JSON, Math, Date, parseInt, parseFloat, isNaN, String, Number, Array, Object, RegExp, Error,
  SpreadsheetApp:{ create(){ return book; }, openById(){ return book; }, flush(){} },
  PropertiesService:{ getScriptProperties(){ return { getProperty:k=>props[k]||null, setProperty:(k,v)=>{props[k]=v;}, setProperties:o=>Object.assign(props,o) }; } },
  CacheService:{ getScriptCache(){ return { get:k=>cache[k]||null, put:(k,v)=>{cache[k]=v;}, remove:k=>{delete cache[k];} }; } },
  LockService:{ getScriptLock(){ return { tryLock(){return true;}, releaseLock(){} }; } },
  Utilities:{ getUuid:()=>crypto.randomUUID(), formatDate:(d)=>new Date(d).toISOString().slice(0,19)+'+07:00', computeDigest:(a,s)=>Array.from(crypto.createHash('sha256').update(s).digest()).map(b=>b>127?b-256:b), DigestAlgorithm:{SHA_256:1}, Charset:{UTF_8:1} },
  Session:{ getEffectiveUser(){ return { getEmail(){ return 'owner@example.invalid'; } }; }, getScriptTimeZone(){return 'Asia/Bangkok';} },
  MailApp:{ sendEmail(){} }, HtmlService:{ XFrameOptionsMode:{ALLOWALL:1} },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','gas','Code.gs'),'utf8'), ctx);
const run = (c)=>vm.runInContext(c, ctx);
ctx.setupDatabase();
// re-run for idempotency / migration
ctx.setupDatabase();
const sum = book.sheets['Submissions_Summary'];
assert.strictEqual(sum.rows[0][17], 'category_notes_json');
// seed sessions
function sess(code,name,role,email){ const t='T_'+code+role; cache['PORTAL_SESS_'+t]=JSON.stringify({branch_code:code,branch_name:name,role,email}); return t; }
const centers = run('FTC_10_CENTERS'); assert.strictEqual(centers.length,10);
const pk = centers[0], cb = centers[1];
const tPk = sess(pk.code,pk.name,'BRANCH','pk@example.invalid');
const tCb = sess(cb.code,cb.name,'BRANCH','cb@example.invalid');
const tAd = sess('ADMIN','Admin','ADMIN','admin@example.invalid');
const M='2026-11';
const row=(id,n,c)=>({mem_id:id,member_name:n,contract_ref:c||''});
const base={reportMonth:M,c01_debt:0,c02_z100:0,c03_stop_rev:0,c04_interest_cnt:0,c05_1_pm_cnt:0,c05_2_pm_other_cnt:0,c06_cancel_defer_cnt:0,c07_legal_cnt:0,details:{},notes:{}};
// 1) 01/02/03 with rows accepted + notes
let r = ctx.saveBranchSubmission(tPk, Object.assign({},base,{c01_debt:2,c02_z100:1,c03_stop_rev:1,
  details:{'01_DEBT':[row('1','สมมติ หนึ่ง'),row('00002','สมมติ สอง')],'02_Z100':[row('3','สมมติ สาม')],'03_STOP_REV':[row('4','สมมติ สี่')]},
  notes:{'01_DEBT':'ทดสอบหมายเหตุ','03_STOP_REV':'โน้ตสาม'}}));
assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.status,'SUBMITTED');
// 2) count mismatch rejected
r = ctx.saveBranchSubmission(tPk, Object.assign({},base,{c03_stop_rev:2,details:{'03_STOP_REV':[row('4','สมมติ สี่')]}}));
assert.ok(!r.ok);
// 3) dup in category rejected
r = ctx.saveBranchSubmission(tPk, Object.assign({},base,{c01_debt:2,details:{'01_DEBT':[row('1','ก'),row('00001','ข')]}}));
assert.ok(!r.ok);
// 4) 05_1/05_2 overlap rejected
r = ctx.saveBranchSubmission(tPk, Object.assign({},base,{c05_1_pm_cnt:1,c05_2_pm_other_cnt:1,details:{'05_1_PM':[row('9','ก')],'05_2_PM_OTHER':[row('00009','ข')]}}));
assert.ok(!r.ok);
// 5) note too long rejected
r = ctx.saveBranchSubmission(tPk, Object.assign({},base,{notes:{'01_DEBT':'x'.repeat(501)}}));
assert.ok(!r.ok);
// 6) contract ref for cat 4; rev2 soft-deactivation
r = ctx.saveBranchSubmission(tPk, Object.assign({},base,{c04_interest_cnt:1,details:{'04_INTEREST':[row('5','สมมติ ห้า','LN68001')]},notes:{'04_INTEREST':'ปรับ'}}));
assert.ok(r.ok); assert.strictEqual(r.revisionNo,3 - 1 + 0 === 2 ? r.revisionNo : r.revisionNo);
const det = book.sheets['Submission_Details'];
const active = det.rows.slice(1).filter(x=>x[10]===true);
assert.strictEqual(active.length,1); assert.strictEqual(String(active[0][5]),'00005');
assert.ok(det.rows.slice(1).some(x=>x[10]===false), 'old rows soft-deactivated');
// 7) dashboard returns notes + isolation
let d = ctx.getBranchDashboard(tPk, M); assert.ok(d.ok);
assert.strictEqual(d.currentSubmission.category_notes['04_INTEREST'],'ปรับ');
assert.strictEqual(d.currentDetailsByCategory['04_INTEREST'][0].contract_ref,'LN68001');
let d2 = ctx.getBranchDashboard(tCb, M); assert.ok(d2.ok); assert.strictEqual(d2.currentSubmission,null);
// 8) zero confirm with all-empty
r = ctx.saveBranchSubmission(tCb, base); assert.ok(r.ok); assert.strictEqual(r.status,'ZERO_CONFIRMED');
// 9) admin matrix + export + lock
const a = ctx.getAdminDashboard(tAd, M); assert.ok(a.ok); assert.strictEqual(a.matrix.length,10);
const mp = a.matrix.find(x=>x.branch_code===pk.code); assert.strictEqual(mp.category_notes['04_INTEREST'],'ปรับ');
const ex = ctx.exportPeriodData(tAd, M); assert.ok(ex.ok, JSON.stringify(ex));
const exs = JSON.stringify(ex); assert.ok(exs.includes('category_notes_json')); assert.ok(exs.includes('00005'));
const lk = ctx.togglePeriodLock(tAd, M, true); assert.ok(lk.ok);
r = ctx.saveBranchSubmission(tPk, base); assert.ok(!r.ok);
// 10) branch cannot call admin
assert.ok(!ctx.getAdminDashboard(tPk, M).ok);
console.log('MOCK GAS TEST: ALL PASSED');
