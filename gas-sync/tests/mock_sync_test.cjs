// Synthetic mock-GAS test (Zero-PII). Run: node gas-sync/tests/mock_sync_test.cjs
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
const path = require('path');
const assert = require('assert');

function Sheet(name) {
  this.name = name;
  this.rows = [];
  this.frozenRows = 0;
}
Sheet.prototype = {
  getLastRow() {
    return this.rows.length;
  },
  getLastColumn() {
    return this.rows.reduce((m, r) => Math.max(m, r.length), 0);
  },
  setFrozenRows(n) {
    this.frozenRows = n;
  },
  appendRow(r) {
    this.rows.push(r.map((x) => (typeof x === 'string' && x[0] === "'" ? x.slice(1) : x)));
  },
  getDataRange() {
    const s = this;
    return {
      getValues() {
        return s.rows.map((r) => r.slice());
      }
    };
  },
  getRange(r, c, nr, nc) {
    const s = this;
    nr = nr || 1;
    nc = nc || 1;
    return {
      setNumberFormat() {
        return this;
      },
      getValue() {
        return (s.rows[r - 1] || [])[c - 1] === undefined ? '' : s.rows[r - 1][c - 1];
      },
      setValue(v) {
        while (s.rows.length < r) s.rows.push([]);
        s.rows[r - 1][c - 1] = typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
        return this;
      },
      getValues() {
        const o = [];
        for (let i = 0; i < nr; i++) {
          const row = [];
          for (let j = 0; j < nc; j++) {
            const val = (s.rows[r - 1 + i] || [])[c - 1 + j];
            row.push(val === undefined ? '' : val);
          }
          o.push(row);
        }
        return o;
      },
      setValues(vals) {
        vals.forEach((v, i) => {
          while (s.rows.length < r + i) s.rows.push([]);
          v.forEach((x, j) => {
            s.rows[r - 1 + i][c - 1 + j] = typeof x === 'string' && x[0] === "'" ? x.slice(1) : x;
          });
        });
        return this;
      }
    };
  }
};

const book = {
  sheets: {},
  getSheetByName(n) {
    return this.sheets[n] || null;
  },
  insertSheet(n) {
    this.sheets[n] = new Sheet(n);
    return this.sheets[n];
  },
  getId() {
    return 'MOCK_SYNC_DB_ID';
  },
  getUrl() {
    return 'https://docs.google.com/spreadsheets/d/MOCK_SYNC_DB_ID';
  }
};

const props = {};
const cache = {};
const triggers = [];
let nextTriggerId = 1;
const fetchRoutes = new Map();

const ctx = {
  console,
  JSON,
  Math,
  Date,
  parseInt,
  parseFloat,
  isNaN,
  String,
  Number,
  Boolean,
  Array,
  Object,
  RegExp,
  Error,
  encodeURIComponent,
  SpreadsheetApp: {
    create() {
      return book;
    },
    openById() {
      return book;
    },
    getActiveSpreadsheet() {
      return null;
    },
    flush() {},
    getUi() {
      throw new Error('No UI in headless test');
    }
  },
  PropertiesService: {
    getScriptProperties() {
      return {
        getProperty: (k) => (Object.prototype.hasOwnProperty.call(props, k) ? props[k] : null),
        setProperty: (k, v) => {
          props[k] = String(v);
        },
        setProperties: (o) => Object.assign(props, o)
      };
    }
  },
  CacheService: {
    getScriptCache() {
      return {
        get: (k) => cache[k] || null,
        put: (k, v) => {
          cache[k] = String(v);
        },
        remove: (k) => {
          delete cache[k];
        }
      };
    }
  },
  LockService: {
    getScriptLock() {
      return {
        tryLock() {
          return true;
        },
        releaseLock() {}
      };
    }
  },
  UrlFetchApp: {
    fetch(url, options) {
      const handler = fetchRoutes.get(url);
      if (!handler) {
        // Check prefix match
        for (const [pattern, fn] of fetchRoutes.entries()) {
          if (url.startsWith(pattern)) {
            return fn(url, options);
          }
        }
        return {
          getResponseCode: () => 404,
          getContentText: () => 'Not Found: ' + url
        };
      }
      return handler(url, options);
    }
  },
  ScriptApp: {
    getProjectTriggers() {
      return triggers.slice();
    },
    deleteTrigger(t) {
      const idx = triggers.findIndex((x) => x.getUniqueId() === t.getUniqueId());
      if (idx >= 0) triggers.splice(idx, 1);
    },
    newTrigger(handlerName) {
      return {
        timeBased() {
          const spec = { handlerName, schedule: '' };
          const builder = {
            everyMinutes(m) {
              spec.schedule = 'MINUTES:' + m;
              return builder;
            },
            everyHours(h) {
              spec.schedule = 'HOURS:' + h;
              return builder;
            },
            everyDays(d) {
              spec.schedule = 'DAYS:' + d;
              return builder;
            },
            atHour(h) {
              spec.schedule += '@HOUR:' + h;
              return builder;
            },
            inTimezone(tz) {
              spec.schedule += '@' + tz;
              return builder;
            },
            create() {
              const id = 'TRG_' + nextTriggerId++;
              const tObj = {
                getUniqueId: () => id,
                getHandlerFunction: () => spec.handlerName,
                getEventType: () => 'CLOCK',
                triggerSource: () => 'CLOCK',
                getTriggerSource: () => 'CLOCK',
                _schedule: spec.schedule
              };
              triggers.push(tObj);
              return tObj;
            }
          };
          return builder;
        }
      };
    }
  },
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    formatDate: (d) => new Date(d).toISOString().slice(0, 19).replace('T', ' '),
    base64EncodeWebSafe: (str) => Buffer.from(str, 'utf8').toString('base64url'),
    computeDigest: (a, s) =>
      Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
    DigestAlgorithm: { SHA_256: 1 },
    Charset: { UTF_8: 1 }
  },
  ContentService: {
    MimeType: { JSON: 'application/json' },
    createTextOutput(text) {
      return {
        _text: text,
        setMimeType() {
          return this;
        },
        getContent() {
          return this._text;
        }
      };
    }
  }
};

vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'GasSync.gs'), 'utf8'), ctx);

// Load real Zero-PII catalog snapshot from repo for realistic test
const catalogPath = path.join(__dirname, '..', '..', 'src', 'data', 'onedriveCatalogSnapshot.json');
const catalogJsonText = fs.readFileSync(catalogPath, 'utf8');
const catalogObj = JSON.parse(catalogJsonText);

// 1. Setup database idempotency
const db1 = ctx.setupSyncDatabase();
assert.strictEqual(db1.ok, true);
assert.strictEqual(db1.sheetsCreated.length, 7);
const db2 = ctx.setupSyncDatabase();
assert.strictEqual(db2.ok, true);
assert.strictEqual(db2.sheetsCreated.length, 0);

// 2. CMS-2 fetch & sync
props.SYNC_SOURCE_TYPE = 'CMS2';
props.CMS2_JSON_URL = 'https://cms2.example.invalid/api/catalog.json';
props.CMS2_AUTH_TOKEN = 'synthetic-token-123';

fetchRoutes.set('https://cms2.example.invalid/api/catalog.json', (url, opts) => {
  assert.strictEqual(opts.headers.Authorization, 'Bearer synthetic-token-123');
  return { getResponseCode: () => 200, getContentText: () => catalogJsonText };
});

let res = ctx.scheduledSyncFromSource();
assert.strictEqual(res.ok, true);
assert.strictEqual(res.status, 'SYNCED');
assert.strictEqual(res.sourceType, 'CMS-2');
assert.ok(res.recordsUpserted > 20, 'Should upsert works, branches, folders, aggregates, and metadata');

assert.strictEqual(book.sheets['Works_1_To_9'].rows.length, 1 + catalogObj.works1To9.length);
assert.strictEqual(
  book.sheets['Branch_Receipt_Status'].rows.length,
  1 + catalogObj.coordinationCenter202611.receiptSummary.branches.length
);

// 3. SHA-256 deduplication skips unchanged payload
res = ctx.scheduledSyncFromSource();
assert.strictEqual(res.ok, true);
assert.strictEqual(res.status, 'SKIPPED_UNCHANGED');
assert.strictEqual(res.recordsUpserted, 0);

// 4. OneDrive sharing link auto-normalizes ?download=1
props.SYNC_SOURCE_TYPE = 'ONEDRIVE';
props.ONEDRIVE_JSON_URL = 'https://onedrive.live.com/download?resid=SYNTHETIC123';
fetchRoutes.set('https://onedrive.live.com/download?resid=SYNTHETIC123&download=1', () => ({
  getResponseCode: () => 200,
  getContentText: () => catalogJsonText
}));
res = ctx.scheduledSyncFromSource();
assert.strictEqual(res.ok, true);
assert.strictEqual(res.status, 'SYNCED');
assert.strictEqual(res.sourceType, 'ONEDRIVE');

// 5. OneDrive Microsoft Graph API OAuth2 flow
delete props.ONEDRIVE_JSON_URL;
props.ONEDRIVE_ITEM_ID = 'ITEM_SYNTHETIC_001';
props.MS_TENANT_ID = 'common';
props.MS_CLIENT_ID = 'client-id-synthetic';
props.MS_CLIENT_SECRET = 'client-secret-synthetic';
props.MS_REFRESH_TOKEN = 'refresh-token-synthetic';

fetchRoutes.set('https://login.microsoftonline.com/common/oauth2/v2.0/token', () => ({
  getResponseCode: () => 200,
  getContentText: () => JSON.stringify({ access_token: 'graph-access-token-xyz', expires_in: 3600 })
}));
fetchRoutes.set('https://graph.microsoft.com/v1.0/me/drive/items/ITEM_SYNTHETIC_001/content', (u, opts) => {
  assert.strictEqual(opts.headers.Authorization, 'Bearer graph-access-token-xyz');
  return {
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify([{ id: 'REC-001', metric: 'ok' }, { id: 'REC-002', metric: 'ok' }])
  };
});

res = ctx.manualSyncNow();
assert.strictEqual(res.ok, true);
assert.strictEqual(res.status, 'SYNCED');
assert.strictEqual(book.sheets['Raw_JSON_Records'].rows.length, 3); // header + 2 rows

// 6. Zero-PII & SSRF guardrails
delete props.ONEDRIVE_ITEM_ID;
props.SYNC_SOURCE_TYPE = 'CMS2';
props.CMS2_JSON_URL = 'https://cms2.example.invalid/api/pii.json';
fetchRoutes.set('https://cms2.example.invalid/api/pii.json', () => ({
  getResponseCode: () => 200,
  getContentText: () => JSON.stringify({ items: [{ id: '1', citizenId: '1234567890123' }] })
}));
res = ctx.manualSyncNow();
assert.strictEqual(res.ok, false);
assert.ok(res.error.includes('ZERO_PII_VIOLATION'));

props.CMS2_JSON_URL = 'http://127.0.0.1:8080/internal.json';
res = ctx.manualSyncNow();
assert.strictEqual(res.ok, false);
assert.ok(res.error.includes('HTTPS'));

// 7. Time-driven trigger lifecycle
let trig = ctx.setupTimeDrivenTrigger('MINUTES', 15);
assert.strictEqual(trig.ok, true);
assert.strictEqual(trig.schedule, 'Every 15 minute(s)');
assert.strictEqual(ctx.listSyncTriggers().count, 1);

trig = ctx.setupTimeDrivenTrigger('HOURS', 4);
assert.strictEqual(trig.ok, true);
assert.strictEqual(trig.removedPreviousCount, 1);
assert.strictEqual(ctx.listSyncTriggers().count, 1);
assert.strictEqual(trig.schedule, 'Every 4 hour(s)');

trig = ctx.setupTimeDrivenTrigger('DAYS', 1, 8);
assert.strictEqual(trig.ok, true);
assert.strictEqual(trig.removedPreviousCount, 1);
assert.strictEqual(ctx.listSyncTriggers().count, 1);
assert.ok(trig.schedule.includes('Daily at 08:00 Asia/Bangkok'));

const rem = ctx.removeSyncTriggers();
assert.strictEqual(rem.removedCount, 1);
assert.strictEqual(ctx.listSyncTriggers().count, 0);

// 8. Fail-closed Web App endpoints
props.CRD_GATEWAY_TOKEN = 'secret-gw-token';
let unauth = JSON.parse(ctx.doGetSync({ parameter: { action: 'GET_STATUS' } }).getContent());
assert.strictEqual(unauth.ok, false);

let authed = JSON.parse(
  ctx.doPostSync({
    postData: {
      contents: JSON.stringify({ token: 'secret-gw-token', action: 'SETUP_TRIGGER', intervalUnit: 'MINUTES', intervalValue: 10 })
    }
  }).getContent()
);
assert.strictEqual(authed.ok, true);
assert.strictEqual(authed.schedule, 'Every 10 minute(s)');

console.log('MOCK GAS SYNC TEST: ALL PASSED');
