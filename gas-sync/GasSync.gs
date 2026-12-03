/**
 * ============================================================================
 * CRD CMS-2 / OneDrive JSON Auto-Sync — Google Apps Script (V8)
 * ============================================================================
 * Fetches Zero-PII JSON data from CMS-2 or OneDrive and automatically syncs
 * it into a Google Sheets database on a configurable time-driven trigger.
 *
 * Security & Operational Invariants:
 * 1. Zero-PII & Zero-Secrets: No hardcoded tokens, URLs, or personal data.
 *    All credentials and endpoints live in PropertiesService (ScriptProperties).
 * 2. SSRF Guard: Only HTTPS external URLs are permitted (no localhost/private IPs).
 * 3. Atomic Writes: LockService + SHA-256 payload deduplication.
 * 4. Plain-Text IDs: '@' text format enforced on ID/month columns.
 * 5. Fail-Closed Web App: Optional doGet/doPost requires CRD_GATEWAY_TOKEN.
 */

var SYNC_CONFIG = {
  DB_NAME: 'CRD_CMS2_OneDrive_Sync_DB',
  TIMEZONE: 'Asia/Bangkok',
  LOCK_WAIT_MS: 20000,
  HTTP_TIMEOUT_MS: 30000,
  TRIGGER_HANDLER: 'scheduledSyncFromSource',
  MAX_LOG_ROWS: 500,
  SHEETS: {
    META: 'Sync_Metadata',
    WORKS: 'Works_1_To_9',
    BRANCHES: 'Branch_Receipt_Status',
    FOLDERS: 'Folder_Directory_Stats',
    AUDIT_AGG: 'Audit_Aggregate_2569',
    RAW_RECORDS: 'Raw_JSON_Records',
    LOG: 'Sync_Execution_Log'
  },
  PII_BLOCKLIST_KEYS: [
    'citizenid',
    'nationalid',
    'idcard',
    'cid',
    'phonenumber',
    'mobilephone',
    'homeaddress',
    'bankaccount',
    'accountnumber',
    'password',
    'clientsecret',
    'refreshtoken',
    'accesstoken',
    'privatekey'
  ],
  ALLOWED_MINUTE_INTERVALS: [1, 5, 10, 15, 30],
  ALLOWED_HOUR_INTERVALS: [1, 2, 4, 6, 8, 12]
};

/* ==========================================================================
 * 1. SPREADSHEET MENU & ONE-TIME DATABASE BOOTSTRAP
 * ========================================================================== */

function onOpenSyncMenu() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('CRD Sync')
      .addItem('1. Setup / Verify Database Tabs', 'setupSyncDatabase')
      .addItem('2. Sync Now (Manual)', 'manualSyncNow')
      .addSeparator()
      .addItem('3. Enable Time Trigger (From Properties / 15m)', 'setupTimeDrivenTrigger')
      .addItem('4. Disable Time Triggers', 'removeSyncTriggers')
      .addToUi();
  } catch (err) {
    // Ignore when executed outside a bound spreadsheet UI context
  }
}

/**
 * Creates or opens SYNC_SPREADSHEET_ID in ScriptProperties and ensures all
 * database tabs exist with headers, frozen rows, and '@' plain-text formatting.
 */
function setupSyncDatabase() {
  var props = PropertiesService.getScriptProperties();
  var ss = openOrCreateSyncSpreadsheet_(props);
  var created = [];

  if (ensureSheetHeaders_(ss, SYNC_CONFIG.SHEETS.META, [
    'sync_key',
    'source_type',
    'schema_version',
    'host',
    'generated_at',
    'payload_hash',
    'status',
    'synced_at_bangkok'
  ], [1, 2, 3])) {
    created.push(SYNC_CONFIG.SHEETS.META);
  }

  if (ensureSheetHeaders_(ss, SYNC_CONFIG.SHEETS.WORKS, [
    'work_id',
    'name',
    'stream',
    'handoff_to',
    'destination_exists',
    'active_file_exists',
    'active_file_updated',
    'synced_at_bangkok'
  ], [1])) {
    created.push(SYNC_CONFIG.SHEETS.WORKS);
  }

  if (ensureSheetHeaders_(ss, SYNC_CONFIG.SHEETS.BRANCHES, [
    'branch_period_key',
    'report_month',
    'branch_id',
    'branch_name',
    'status',
    'received',
    'total_files',
    'form_response_count',
    'categories_json',
    'synced_at_bangkok'
  ], [1, 2, 3])) {
    created.push(SYNC_CONFIG.SHEETS.BRANCHES);
  }

  if (ensureSheetHeaders_(ss, SYNC_CONFIG.SHEETS.FOLDERS, [
    'folder_key',
    'hub_group',
    'folder_name',
    'file_count',
    'last_modified',
    'synced_at_bangkok'
  ], [1, 2])) {
    created.push(SYNC_CONFIG.SHEETS.FOLDERS);
  }

  if (ensureSheetHeaders_(ss, SYNC_CONFIG.SHEETS.AUDIT_AGG, [
    'period_key',
    'total_audited',
    'total_completed',
    'total_uncompleted',
    'completion_rate_pct',
    'extra_json',
    'synced_at_bangkok'
  ], [1])) {
    created.push(SYNC_CONFIG.SHEETS.AUDIT_AGG);
  }

  if (ensureSheetHeaders_(ss, SYNC_CONFIG.SHEETS.RAW_RECORDS, [
    'record_key',
    'source_type',
    'record_json',
    'synced_at_bangkok'
  ], [1, 2])) {
    created.push(SYNC_CONFIG.SHEETS.RAW_RECORDS);
  }

  if (ensureSheetHeaders_(ss, SYNC_CONFIG.SHEETS.LOG, [
    'timestamp_bangkok',
    'trigger_type',
    'source_type',
    'http_status',
    'records_upserted',
    'payload_hash',
    'status',
    'message'
  ], [1, 2, 3])) {
    created.push(SYNC_CONFIG.SHEETS.LOG);
  }

  return {
    ok: true,
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    sheetsCreated: created
  };
}

function openOrCreateSyncSpreadsheet_(props) {
  var ssId = props.getProperty('SYNC_SPREADSHEET_ID');
  var ss = null;

  if (ssId) {
    try {
      ss = SpreadsheetApp.openById(ssId);
    } catch (err) {
      ss = null;
    }
  }

  if (!ss) {
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (err2) {
      ss = null;
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create(SYNC_CONFIG.DB_NAME);
  }

  props.setProperty('SYNC_SPREADSHEET_ID', ss.getId());
  return ss;
}

function ensureSheetHeaders_(ss, sheetName, headers, textColIndices) {
  var sh = ss.getSheetByName(sheetName);
  var isNew = false;
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    isNew = true;
  }

  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  } else {
    var existingLastCol = sh.getLastColumn();
    var firstRow = existingLastCol > 0
      ? sh.getRange(1, 1, 1, existingLastCol).getValues()[0]
      : [];
    for (var i = 0; i < headers.length; i++) {
      if (String(firstRow[i] || '').trim() !== headers[i]) {
        sh.getRange(1, i + 1).setValue(headers[i]);
      }
    }
    sh.setFrozenRows(1);
  }

  if (Array.isArray(textColIndices)) {
    for (var c = 0; c < textColIndices.length; c++) {
      var colIdx = textColIndices[c];
      sh.getRange(1, colIdx, 1000, 1).setNumberFormat('@');
    }
  }

  return isNew;
}

/* ==========================================================================
 * 2. PUBLIC SYNC ENTRYPOINTS (TRIGGER, MANUAL, WEBHOOK)
 * ========================================================================== */

/**
 * Invoked automatically by Google Apps Script Time-Driven Trigger.
 */
function scheduledSyncFromSource() {
  return syncCms2OrOneDriveToDatabase({
    triggerType: 'TIME_DRIVEN',
    force: false
  });
}

/**
 * Invoked manually from the Apps Script Editor or Spreadsheet Menu.
 */
function manualSyncNow() {
  return syncCms2OrOneDriveToDatabase({
    triggerType: 'MANUAL',
    force: true
  });
}

/**
 * Core orchestration:
 * 1. Ensures database tabs exist.
 * 2. Fetches JSON from CMS-2 or OneDrive (with AUTO fallback).
 * 3. Validates Zero-PII & Zero-Secrets invariants.
 * 4. Checks SHA-256 payload hash for deduplication (unless force === true).
 * 5. Atomically upserts normalized records into Google Sheets under LockService.
 */
function syncCms2OrOneDriveToDatabase(options) {
  var opts = options || {};
  var triggerType = String(opts.triggerType || 'MANUAL');
  var force = Boolean(opts.force);
  var props = PropertiesService.getScriptProperties();

  var dbInfo = setupSyncDatabase();
  var ss = SpreadsheetApp.openById(dbInfo.spreadsheetId);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(SYNC_CONFIG.LOCK_WAIT_MS)) {
    var lockMsg = 'Could not acquire ScriptLock within ' + SYNC_CONFIG.LOCK_WAIT_MS + 'ms';
    appendExecutionLog_(ss, triggerType, 'UNKNOWN', 0, 0, '', 'LOCK_TIMEOUT', lockMsg);
    return { ok: false, status: 'LOCK_TIMEOUT', error: lockMsg };
  }

  try {
    var fetched = fetchJsonFromSource_(props, opts.sourceType);
    var payload = fetched.data;
    var rawText = fetched.rawText;
    var sourceType = fetched.sourceType;
    var httpStatus = fetched.httpStatus;

    // Zero-PII guardrail before any persistence
    validateZeroPiiPayload_(payload);

    var payloadHash = computeSha256Hex_(rawText);
    var lastHash = getLastPayloadHash_(ss, sourceType);

    if (!force && lastHash && lastHash === payloadHash) {
      var skipMsg = 'Payload unchanged (SHA-256 match); skipped redundant database write.';
      appendExecutionLog_(ss, triggerType, sourceType, httpStatus, 0, payloadHash, 'SKIPPED_UNCHANGED', skipMsg);
      return {
        ok: true,
        status: 'SKIPPED_UNCHANGED',
        sourceType: sourceType,
        httpStatus: httpStatus,
        payloadHash: payloadHash,
        recordsUpserted: 0,
        syncedAt: formatBangkokNow_()
      };
    }

    var recordsUpserted = upsertPayloadToDatabase_(ss, sourceType, payload, payloadHash);
    SpreadsheetApp.flush();

    var successMsg = 'Synced ' + recordsUpserted + ' record(s) from ' + sourceType + ' into database.';
    appendExecutionLog_(ss, triggerType, sourceType, httpStatus, recordsUpserted, payloadHash, 'SYNCED', successMsg);

    return {
      ok: true,
      status: 'SYNCED',
      sourceType: sourceType,
      httpStatus: httpStatus,
      payloadHash: payloadHash,
      recordsUpserted: recordsUpserted,
      spreadsheetId: ss.getId(),
      syncedAt: formatBangkokNow_()
    };
  } catch (err) {
    var errMsg = String(err && err.message ? err.message : err);
    appendExecutionLog_(ss, triggerType, String(opts.sourceType || props.getProperty('SYNC_SOURCE_TYPE') || 'AUTO'), 0, 0, '', 'ERROR', errMsg);
    return {
      ok: false,
      status: 'ERROR',
      error: errMsg
    };
  } finally {
    lock.releaseLock();
  }
}

/* ==========================================================================
 * 3. CMS-2 & ONEDRIVE JSON FETCHERS
 * ========================================================================== */

function fetchJsonFromSource_(props, explicitSourceType) {
  var configuredType = String(explicitSourceType || props.getProperty('SYNC_SOURCE_TYPE') || 'AUTO').toUpperCase().trim();

  if (configuredType === 'CMS2' || configuredType === 'CMS-2') {
    return fetchFromCms2_(props);
  }
  if (configuredType === 'ONEDRIVE') {
    return fetchFromOneDrive_(props);
  }

  // AUTO mode: try CMS-2 first if configured, otherwise OneDrive
  var cms2Url = String(props.getProperty('CMS2_JSON_URL') || '').trim();
  if (cms2Url) {
    try {
      return fetchFromCms2_(props);
    } catch (cmsErr) {
      var hasOneDrive = Boolean(
        String(props.getProperty('ONEDRIVE_JSON_URL') || '').trim() ||
        String(props.getProperty('ONEDRIVE_ITEM_ID') || '').trim() ||
        String(props.getProperty('ONEDRIVE_SHARE_URL') || '').trim()
      );
      if (!hasOneDrive) {
        throw cmsErr;
      }
      var fallbackRes = fetchFromOneDrive_(props);
      fallbackRes.fallbackFrom = 'CMS2: ' + String(cmsErr && cmsErr.message ? cmsErr.message : cmsErr);
      return fallbackRes;
    }
  }

  return fetchFromOneDrive_(props);
}

function fetchFromCms2_(props) {
  var url = validateSafeHttpsUrl_(props.getProperty('CMS2_JSON_URL'), 'CMS2_JSON_URL');
  var token = String(props.getProperty('CMS2_AUTH_TOKEN') || '').trim();
  var headerName = String(props.getProperty('CMS2_AUTH_HEADER') || 'Authorization').trim();

  var headers = {
    'Accept': 'application/json'
  };
  if (token) {
    headers[headerName] = headerName.toLowerCase() === 'authorization' && token.indexOf('Bearer ') !== 0
      ? 'Bearer ' + token
      : token;
  }

  var response = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true,
    followRedirects: true
  });

  var code = response.getResponseCode();
  var rawText = response.getContentText('UTF-8');
  if (code < 200 || code >= 300) {
    throw new Error('CMS-2 HTTP ' + code + ': ' + rawText.slice(0, 240));
  }

  var parsed = parseJsonStrict_(rawText, 'CMS-2');
  return {
    sourceType: 'CMS-2',
    httpStatus: code,
    rawText: rawText,
    data: parsed
  };
}

function fetchFromOneDrive_(props) {
  var directUrl = String(props.getProperty('ONEDRIVE_JSON_URL') || '').trim();
  var itemId = String(props.getProperty('ONEDRIVE_ITEM_ID') || '').trim();
  var shareUrl = String(props.getProperty('ONEDRIVE_SHARE_URL') || '').trim();

  // Mode A: Microsoft Graph API using OAuth2 Refresh Token or Client Credentials
  if (itemId || shareUrl) {
    var accessToken = getMicrosoftGraphAccessToken_(props);
    var graphUrl = itemId
      ? 'https://graph.microsoft.com/v1.0/me/drive/items/' + encodeURIComponent(itemId) + '/content'
      : 'https://graph.microsoft.com/v1.0/shares/' + encodeOneDriveShareId_(shareUrl) + '/driveItem/content';

    var graphRes = UrlFetchApp.fetch(graphUrl, {
      method: 'get',
      headers: {
        'Authorization': 'Bearer ' + accessToken,
        'Accept': 'application/json'
      },
      muteHttpExceptions: true,
      followRedirects: true
    });

    var gCode = graphRes.getResponseCode();
    var gText = graphRes.getContentText('UTF-8');
    if (gCode < 200 || gCode >= 300) {
      throw new Error('OneDrive Graph HTTP ' + gCode + ': ' + gText.slice(0, 240));
    }
    return {
      sourceType: 'ONEDRIVE',
      httpStatus: gCode,
      rawText: gText,
      data: parseJsonStrict_(gText, 'OneDrive Graph')
    };
  }

  // Mode B: Direct / Sharing download URL
  var safeUrl = validateSafeHttpsUrl_(directUrl, 'ONEDRIVE_JSON_URL');
  var normalizedUrl = normalizeOneDriveDownloadUrl_(safeUrl);

  var res = UrlFetchApp.fetch(normalizedUrl, {
    method: 'get',
    headers: { 'Accept': 'application/json' },
    muteHttpExceptions: true,
    followRedirects: true
  });

  var code = res.getResponseCode();
  var rawText = res.getContentText('UTF-8');
  if (code < 200 || code >= 300) {
    throw new Error('OneDrive HTTP ' + code + ': ' + rawText.slice(0, 240));
  }

  return {
    sourceType: 'ONEDRIVE',
    httpStatus: code,
    rawText: rawText,
    data: parseJsonStrict_(rawText, 'OneDrive')
  };
}

function getMicrosoftGraphAccessToken_(props) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('CRD_MS_GRAPH_TOKEN');
  if (cached) return cached;

  var tenantId = String(props.getProperty('MS_TENANT_ID') || 'common').trim();
  var clientId = String(props.getProperty('MS_CLIENT_ID') || '').trim();
  var clientSecret = String(props.getProperty('MS_CLIENT_SECRET') || '').trim();
  var refreshToken = String(props.getProperty('MS_REFRESH_TOKEN') || '').trim();

  if (!clientId || !clientSecret || (!refreshToken && tenantId === 'common')) {
    throw new Error('Missing Microsoft Graph OAuth2 ScriptProperties (MS_CLIENT_ID, MS_CLIENT_SECRET, MS_REFRESH_TOKEN/MS_TENANT_ID).');
  }

  var tokenUrl = 'https://login.microsoftonline.com/' + encodeURIComponent(tenantId) + '/oauth2/v2.0/token';
  var payload = refreshToken
    ? {
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
        scope: 'https://graph.microsoft.com/Files.Read offline_access'
      }
    : {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
        scope: 'https://graph.microsoft.com/.default'
      };

  var res = UrlFetchApp.fetch(tokenUrl, {
    method: 'post',
    payload: payload,
    muteHttpExceptions: true
  });

  var code = res.getResponseCode();
  var text = res.getContentText('UTF-8');
  if (code < 200 || code >= 300) {
    throw new Error('Microsoft OAuth2 token error HTTP ' + code + ': ' + text.slice(0, 200));
  }

  var json = parseJsonStrict_(text, 'Microsoft OAuth2');
  if (!json.access_token) {
    throw new Error('Microsoft OAuth2 response missing access_token');
  }

  var ttl = Math.max(60, Math.min(3500, Number(json.expires_in || 3600) - 120));
  cache.put('CRD_MS_GRAPH_TOKEN', json.access_token, ttl);
  return json.access_token;
}

function encodeOneDriveShareId_(shareUrl) {
  var base64 = Utilities.base64EncodeWebSafe(shareUrl, Utilities.Charset.UTF_8);
  return 'u!' + base64.replace(/=+$/, '');
}

function normalizeOneDriveDownloadUrl_(url) {
  if (/onedrive\.live\.com|1drv\.ms|sharepoint\.com/i.test(url) && url.indexOf('download=1') === -1) {
    return url + (url.indexOf('?') === -1 ? '?download=1' : '&download=1');
  }
  return url;
}

function validateSafeHttpsUrl_(rawUrl, propName) {
  var trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new Error('Missing required ScriptProperty: ' + propName);
  }
  if (trimmed.indexOf('https://') !== 0) {
    throw new Error(propName + ' must use HTTPS.');
  }
  var hostMatch = trimmed.match(/^https:\/\/([^\/:?#]+)/i);
  var host = hostMatch ? hostMatch[1].toLowerCase() : '';
  if (
    !host ||
    host.indexOf('.') === -1 ||
    /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[?::1\]?|172\.(1[6-9]|2\d|3[01])\.)/i.test(host) ||
    host.slice(-6) === '.local' ||
    host.slice(-9) === '.internal'
  ) {
    throw new Error('SSRF Guard blocked unsafe host in ' + propName + ': ' + host);
  }
  return trimmed;
}

function parseJsonStrict_(rawText, label) {
  try {
    return JSON.parse(rawText);
  } catch (err) {
    throw new Error(label + ' returned invalid JSON: ' + String(err && err.message ? err.message : err));
  }
}

/* ==========================================================================
 * 4. ZERO-PII GUARDRAIL & DATABASE UPSERT ENGINE
 * ========================================================================== */

function validateZeroPiiPayload_(node, depth) {
  var d = depth || 0;
  if (d > 12 || node === null || node === undefined || typeof node !== 'object') {
    return;
  }
  if (Array.isArray(node)) {
    for (var i = 0; i < node.length; i++) {
      validateZeroPiiPayload_(node[i], d + 1);
    }
    return;
  }
  var keys = Object.keys(node);
  for (var k = 0; k < keys.length; k++) {
    var key = keys[k];
    var normalizedKey = String(key).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (SYNC_CONFIG.PII_BLOCKLIST_KEYS.indexOf(normalizedKey) !== -1) {
      var val = node[key];
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        throw new Error('ZERO_PII_VIOLATION: Forbidden field "' + key + '" detected in fetched JSON.');
      }
    }
    validateZeroPiiPayload_(node[key], d + 1);
  }
}

function upsertPayloadToDatabase_(ss, sourceType, payload, payloadHash) {
  var nowBangkok = formatBangkokNow_();
  var upsertedCount = 0;

  var isCrdCatalog = Boolean(
    payload &&
    typeof payload === 'object' &&
    !Array.isArray(payload) &&
    (payload.schemaVersion || Array.isArray(payload.works1To9) || payload.coordinationCenter202611)
  );

  var schemaVersion = isCrdCatalog ? String(payload.schemaVersion || 'crd-onedrive-web-catalog-v1') : 'generic-json-v1';
  var host = isCrdCatalog ? String(payload.host || sourceType) : sourceType;
  var generatedAt = isCrdCatalog ? String(payload.generatedAt || nowBangkok) : nowBangkok;

  // 1. Upsert Sync_Metadata
  upsertedCount += upsertRowsByKey_(ss.getSheetByName(SYNC_CONFIG.SHEETS.META), 0, [
    [
      sourceType + ':' + schemaVersion,
      sourceType,
      schemaVersion,
      host,
      generatedAt,
      payloadHash,
      'SYNCED',
      nowBangkok
    ]
  ], [0, 1, 2]);

  if (!isCrdCatalog) {
    // Generic JSON fallback (array of objects or single object)
    var items = Array.isArray(payload) ? payload : [payload];
    var rawRows = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var rKey = (item && typeof item === 'object' && (item.id || item.key || item.code))
        ? String(item.id || item.key || item.code)
        : (sourceType + '_ROW_' + (i + 1));
      rawRows.push([
        rKey,
        sourceType,
        JSON.stringify(item),
        nowBangkok
      ]);
    }
    upsertedCount += upsertRowsByKey_(ss.getSheetByName(SYNC_CONFIG.SHEETS.RAW_RECORDS), 0, rawRows, [0, 1]);
    return upsertedCount;
  }

  // 2. Upsert Works_1_To_9
  if (Array.isArray(payload.works1To9) && payload.works1To9.length > 0) {
    var workRows = [];
    for (var w = 0; w < payload.works1To9.length; w++) {
      var wk = payload.works1To9[w] || {};
      workRows.push([
        String(wk.workId || ('WORK' + (w + 1))),
        String(wk.name || ''),
        String(wk.stream || ''),
        String(wk.handoffTo || ''),
        Boolean(wk.destinationExists),
        Boolean(wk.activeFileExists),
        String(wk.activeFileUpdated || ''),
        nowBangkok
      ]);
    }
    upsertedCount += upsertRowsByKey_(ss.getSheetByName(SYNC_CONFIG.SHEETS.WORKS), 0, workRows, [0]);
  }

  // 3. Upsert Branch_Receipt_Status
  var coord = payload.coordinationCenter202611;
  if (coord && coord.receiptSummary && Array.isArray(coord.receiptSummary.branches)) {
    var reportMonth = String(coord.receiptSummary.reportMonth || 'UNKNOWN');
    var branches = coord.receiptSummary.branches;
    var branchRows = [];
    for (var b = 0; b < branches.length; b++) {
      var br = branches[b] || {};
      var branchId = String(br.branchId || ('BR_' + (b + 1)));
      branchRows.push([
        reportMonth + '|' + branchId,
        reportMonth,
        branchId,
        String(br.branchName || ''),
        String(br.status || ''),
        Boolean(br.received),
        Number(br.totalFiles || 0),
        Number(br.formResponseCount || 0),
        JSON.stringify(br.categories || {}),
        nowBangkok
      ]);
    }
    upsertedCount += upsertRowsByKey_(ss.getSheetByName(SYNC_CONFIG.SHEETS.BRANCHES), 0, branchRows, [0, 1, 2]);
  }

  // 4. Upsert Folder_Directory_Stats
  var folderRows = [];
  collectFolderRows_(folderRows, 'reviewHub00', payload.reviewHub00, nowBangkok);
  collectFolderRows_(folderRows, 'folder2026', payload.folder2026, nowBangkok);
  if (coord && coord.folderStats) {
    collectFolderRows_(folderRows, 'coordinationCenter', coord.folderStats, nowBangkok);
  }
  if (folderRows.length > 0) {
    upsertedCount += upsertRowsByKey_(ss.getSheetByName(SYNC_CONFIG.SHEETS.FOLDERS), 0, folderRows, [0, 1]);
  }

  // 5. Upsert Audit_Aggregate_2569
  var agg = payload.uncompletedWork2569Aggregate;
  if (agg && typeof agg === 'object') {
    var aggRows = [[
      '2569_AGGREGATE',
      Number(agg.totalAudited || 0),
      Number(agg.totalCompleted || 0),
      Number(agg.totalUncompleted || 0),
      Number(agg.completionRatePercent || 0),
      JSON.stringify(agg.novCrosscheck || {}),
      nowBangkok
    ]];
    if (agg.monthlyBreakdown && typeof agg.monthlyBreakdown === 'object') {
      var mKeys = Object.keys(agg.monthlyBreakdown);
      for (var m = 0; m < mKeys.length; m++) {
        var mk = mKeys[m];
        var mv = agg.monthlyBreakdown[mk] || {};
        aggRows.push([
          'MONTH_' + mk,
          Number(mv.total || 0),
          Number(mv.completed || 0),
          Number(mv.uncompleted || 0),
          mv.total ? Math.round((Number(mv.completed || 0) / Number(mv.total)) * 10000) / 100 : 0,
          JSON.stringify({
            pending_hourglass: Number(mv.pending_hourglass || 0),
            pending_blank: Number(mv.pending_blank || 0)
          }),
          nowBangkok
        ]);
      }
    }
    upsertedCount += upsertRowsByKey_(ss.getSheetByName(SYNC_CONFIG.SHEETS.AUDIT_AGG), 0, aggRows, [0]);
  }

  return upsertedCount;
}

function collectFolderRows_(outRows, hubGroup, dirStats, nowBangkok) {
  if (!dirStats || !Array.isArray(dirStats.folders)) return;
  for (var i = 0; i < dirStats.folders.length; i++) {
    var f = dirStats.folders[i] || {};
    var fName = String(f.name || ('folder_' + (i + 1)));
    outRows.push([
      hubGroup + '|' + fName,
      hubGroup,
      fName,
      Number(f.fileCount || 0),
      String(f.lastModified || ''),
      nowBangkok
    ]);
  }
}

/**
 * Upserts rows into a sheet matched by keyColIndex (0-based).
 * Forces leading "'" on textColIndices so spreadsheet preserves leading zeros.
 */
function upsertRowsByKey_(sheet, keyColIndex, rows, textColIndices) {
  if (!sheet || !rows || rows.length === 0) return 0;

  var lastRow = sheet.getLastRow();
  var lastCol = Math.max(sheet.getLastColumn(), rows[0].length);
  var keyToRowNum = {};

  if (lastRow > 1) {
    var existingKeys = sheet.getRange(2, keyColIndex + 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < existingKeys.length; i++) {
      var k = String(existingKeys[i][0] || '').trim();
      if (k) {
        keyToRowNum[k] = i + 2;
      }
    }
  }

  var toAppend = [];
  for (var r = 0; r < rows.length; r++) {
    var row = formatRowForSheet_(rows[r], textColIndices);
    var rawKey = String(rows[r][keyColIndex] || '').trim();
    var targetRowNum = keyToRowNum[rawKey];
    if (targetRowNum) {
      sheet.getRange(targetRowNum, 1, 1, row.length).setValues([row]);
    } else {
      toAppend.push(row);
    }
  }

  if (toAppend.length > 0) {
    var startRow = Math.max(2, sheet.getLastRow() + 1);
    sheet.getRange(startRow, 1, toAppend.length, lastCol).setValues(toAppend);
  }

  return rows.length;
}

function formatRowForSheet_(row, textColIndices) {
  var out = row.slice();
  if (Array.isArray(textColIndices)) {
    for (var i = 0; i < textColIndices.length; i++) {
      var idx = textColIndices[i];
      if (idx >= 0 && idx < out.length && out[idx] !== null && out[idx] !== undefined) {
        var str = String(out[idx]);
        out[idx] = str.charAt(0) === "'" ? str : "'" + str;
      }
    }
  }
  return out;
}

function getLastPayloadHash_(ss, sourceType) {
  var metaSheet = ss.getSheetByName(SYNC_CONFIG.SHEETS.META);
  if (!metaSheet || metaSheet.getLastRow() <= 1) return '';
  var values = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 8).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][1] || '').trim() === sourceType) {
      return String(values[i][5] || '').trim();
    }
  }
  return '';
}

function appendExecutionLog_(ss, triggerType, sourceType, httpStatus, recordsUpserted, payloadHash, status, message) {
  try {
    var logSheet = ss.getSheetByName(SYNC_CONFIG.SHEETS.LOG);
    if (!logSheet) return;
    logSheet.appendRow([
      "'" + formatBangkokNow_(),
      String(triggerType || ''),
      String(sourceType || ''),
      Number(httpStatus || 0),
      Number(recordsUpserted || 0),
      String(payloadHash || ''),
      String(status || ''),
      String(message || '').slice(0, 500)
    ]);
  } catch (err) {
    // Non-fatal logging failure
  }
}

/* ==========================================================================
 * 5. TIME-DRIVEN TRIGGER MANAGEMENT
 * ========================================================================== */

/**
 * Idempotently configures a time-driven trigger for `scheduledSyncFromSource`.
 * Removes existing sync triggers first so duplicate triggers never accumulate.
 *
 * @param {string=} intervalUnit 'MINUTES' | 'HOURS' | 'DAYS' (defaults to ScriptProperty SYNC_INTERVAL_UNIT or 'MINUTES')
 * @param {number=} intervalValue e.g. 15 for MINUTES, 1 for HOURS (defaults to ScriptProperty SYNC_INTERVAL_VALUE or 15)
 * @param {number=} atHour 0-23 Asia/Bangkok hour when intervalUnit === 'DAYS' (defaults to 8)
 */
function setupTimeDrivenTrigger(intervalUnit, intervalValue, atHour) {
  var props = PropertiesService.getScriptProperties();
  var unit = String(intervalUnit || props.getProperty('SYNC_INTERVAL_UNIT') || 'MINUTES').toUpperCase().trim();
  var rawVal = Number(intervalValue || props.getProperty('SYNC_INTERVAL_VALUE') || 15);
  var hour = (atHour !== undefined && atHour !== null)
    ? Number(atHour)
    : Number(props.getProperty('SYNC_AT_HOUR') || 8);

  var removed = removeSyncTriggers();
  var builder = ScriptApp.newTrigger(SYNC_CONFIG.TRIGGER_HANDLER).timeBased();
  var trigger;
  var scheduleDesc;

  if (unit === 'HOURS') {
    var hrs = SYNC_CONFIG.ALLOWED_HOUR_INTERVALS.indexOf(rawVal) !== -1 ? rawVal : 1;
    trigger = builder.everyHours(hrs).create();
    scheduleDesc = 'Every ' + hrs + ' hour(s)';
  } else if (unit === 'DAYS') {
    var validHour = (!isNaN(hour) && hour >= 0 && hour <= 23) ? Math.floor(hour) : 8;
    trigger = builder.everyDays(1).atHour(validHour).inTimezone(SYNC_CONFIG.TIMEZONE).create();
    scheduleDesc = 'Daily at ' + (validHour < 10 ? '0' + validHour : validHour) + ':00 ' + SYNC_CONFIG.TIMEZONE;
  } else {
    var mins = SYNC_CONFIG.ALLOWED_MINUTE_INTERVALS.indexOf(rawVal) !== -1 ? rawVal : 15;
    trigger = builder.everyMinutes(mins).create();
    scheduleDesc = 'Every ' + mins + ' minute(s)';
  }

  return {
    ok: true,
    handler: SYNC_CONFIG.TRIGGER_HANDLER,
    triggerId: trigger && trigger.getUniqueId ? trigger.getUniqueId() : 'CREATED',
    schedule: scheduleDesc,
    removedPreviousCount: removed.removedCount
  };
}

/**
 * Removes all time-driven triggers bound to `scheduledSyncFromSource`.
 */
function removeSyncTriggers() {
  var triggers = ScriptApp.getProjectTriggers();
  var removedCount = 0;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === SYNC_CONFIG.TRIGGER_HANDLER) {
      ScriptApp.deleteTrigger(triggers[i]);
      removedCount++;
    }
  }
  return {
    ok: true,
    handler: SYNC_CONFIG.TRIGGER_HANDLER,
    removedCount: removedCount
  };
}

/**
 * Lists all active project triggers for `scheduledSyncFromSource`.
 */
function listSyncTriggers() {
  var triggers = ScriptApp.getProjectTriggers();
  var active = [];
  for (var i = 0; i < triggers.length; i++) {
    var t = triggers[i];
    if (t.getHandlerFunction() === SYNC_CONFIG.TRIGGER_HANDLER) {
      active.push({
        id: t.getUniqueId ? t.getUniqueId() : '',
        handlerFunction: t.getHandlerFunction(),
        eventType: String(t.getEventType ? t.getEventType() : 'CLOCK'),
        triggerSource: String(t.getTriggerSource ? t.getTriggerSource() : 'CLOCK')
      });
    }
  }
  return {
    ok: true,
    count: active.length,
    triggers: active
  };
}

/* ==========================================================================
 * 6. FAIL-CLOSED WEB APP ENDPOINT (OPTIONAL)
 * ========================================================================== */

function verifyGatewayToken_(incomingToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('CRD_GATEWAY_TOKEN');
  if (!expected || !incomingToken) return false;
  return String(incomingToken).trim() === String(expected).trim();
}

function verifyFailClosedToken_(incomingToken) {
  var props = PropertiesService.getScriptProperties();
  var expected = String(props.getProperty('CRD_GATEWAY_TOKEN') || '').trim();
  var provided = String(incomingToken || '').trim();
  if (!expected || expected.length < 8) {
    throw new Error('UNAUTHORIZED_FAIL_CLOSED: CRD_GATEWAY_TOKEN ScriptProperty missing or too short.');
  }
  if (!provided || provided.length !== expected.length) {
    throw new Error('UNAUTHORIZED_FAIL_CLOSED: Invalid or missing CRD_GATEWAY_TOKEN.');
  }
  var diff = 0;
  for (var i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  if (diff !== 0) {
    throw new Error('UNAUTHORIZED_FAIL_CLOSED: Token mismatch (Fail-Closed).');
  }
  return true;
}

function executeWithScriptLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(SYNC_CONFIG.LOCK_WAIT_MS)) {
    throw new Error('LOCK_TIMEOUT: Could not acquire ScriptLock within ' + SYNC_CONFIG.LOCK_WAIT_MS + 'ms');
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function makeAckId_() {
  return 'ack_' + String(Utilities.getUuid() || '').replace(/-/g, '').slice(0, 16);
}

function getConfirmGateStatus_() {
  var props = PropertiesService.getScriptProperties();
  var raw = String(props.getProperty('CRD_OWNER_CONFIRM_GATE') || 'WAITING_OWNER_CONFIRM').trim().toUpperCase();
  return raw === 'APPROVED' ? 'APPROVED' : 'WAITING_OWNER_CONFIRM';
}

function setConfirmGateStatus_(requestedStatus) {
  return executeWithScriptLock_(function () {
    var nextGate = String(requestedStatus || '').trim().toUpperCase() === 'APPROVED'
      ? 'APPROVED'
      : 'WAITING_OWNER_CONFIRM';
    var props = PropertiesService.getScriptProperties();
    props.setProperty('CRD_OWNER_CONFIRM_GATE', nextGate);
    var ssId = props.getProperty('SYNC_SPREADSHEET_ID') || '';
    if (ssId) {
      try {
        var ss = SpreadsheetApp.openById(ssId);
        appendExecutionLog_(ss, 'WEB_APP', 'GATE_CONTROL', 200, 1, '', nextGate, 'SET_CONFIRM_GATE -> ' + nextGate);
      } catch (e) {
        // Non-fatal if spreadsheet logging unavailable
      }
    }
    return {
      ok: true,
      ackId: makeAckId_(),
      action: 'SET_CONFIRM_GATE',
      gateStatus: nextGate,
      serverTimeBangkok: formatBangkokNow_()
    };
  });
}

function ensureColumnRegistrySheet_(ss) {
  var sheetName = 'Column_Registry_Mapping';
  var headers = [
    'col_key',
    'source_sheet',
    'raw_header',
    'freq_rank',
    'status',
    'confirmed_meaning_th',
    'dict_hint_th',
    'updated_at_bangkok'
  ];
  ensureSheetHeaders_(ss, sheetName, headers, [1, 2, 3, 5]);
  return ss.getSheetByName(sheetName);
}

function readColumnRegistry_(params) {
  var props = PropertiesService.getScriptProperties();
  var ss = openOrCreateSyncSpreadsheet_(props);
  var sh = ensureColumnRegistrySheet_(ss);
  var lastRow = sh.getLastRow();
  var allRows = [];

  if (lastRow > 1) {
    var values = sh.getRange(2, 1, lastRow - 1, 8).getValues();
    for (var i = 0; i < values.length; i++) {
      var colKey = String(values[i][0] || '').trim();
      if (!colKey) continue;
      var statusVal = String(values[i][4] || '').trim() === 'ยืนยันแล้ว' ? 'ยืนยันแล้ว' : 'รอระบุ';
      allRows.push({
        colKey: colKey,
        sourceSheet: String(values[i][1] || ''),
        rawHeader: String(values[i][2] || ''),
        freqRank: Number(values[i][3] || i + 1),
        status: statusVal,
        confirmedMeaningTh: String(values[i][5] || ''),
        dictHintTh: String(values[i][6] || ''),
        updatedAt: String(values[i][7] || '') || null
      });
    }
  }

  var filterStatus = params && params.status ? String(params.status).trim() : '';
  var query = params && params.q ? String(params.q).trim().toLowerCase() : '';
  var filtered = [];
  for (var r = 0; r < allRows.length; r++) {
    var entry = allRows[r];
    if (filterStatus && filterStatus !== 'ALL' && entry.status !== filterStatus) continue;
    if (query) {
      var haystack = (entry.colKey + ' ' + entry.rawHeader + ' ' + entry.sourceSheet + ' ' + entry.confirmedMeaningTh).toLowerCase();
      if (haystack.indexOf(query) === -1) continue;
    }
    filtered.push(entry);
  }

  var offset = Math.max(0, Number(params && params.offset ? params.offset : 0) || 0);
  var limit = Math.min(250, Math.max(1, Number(params && params.limit ? params.limit : 100) || 100));

  return {
    ok: true,
    ackId: makeAckId_(),
    action: 'READ_COLUMN_REGISTRY',
    gateStatus: getConfirmGateStatus_(),
    totalCount: filtered.length,
    rows: filtered.slice(offset, offset + limit),
    serverTimeBangkok: formatBangkokNow_()
  };
}

function upsertColumnMapping_(payload) {
  if (getConfirmGateStatus_() !== 'APPROVED') {
    return {
      ok: false,
      error: 'FAIL_CLOSED_GATE: Owner Confirm Gate must be APPROVED before UPSERT_COLUMN_MAPPING.'
    };
  }
  validateZeroPiiPayload_(payload);

  var entries = Array.isArray(payload.entries)
    ? payload.entries
    : payload.entry
      ? [payload.entry]
      : [];

  if (entries.length === 0) {
    return { ok: false, error: 'UPSERT_COLUMN_MAPPING requires entries array.' };
  }

  return executeWithScriptLock_(function () {
    var props = PropertiesService.getScriptProperties();
    var ss = openOrCreateSyncSpreadsheet_(props);
    var sh = ensureColumnRegistrySheet_(ss);
    var nowBangkok = formatBangkokNow_();
    var sheetRows = [];

    for (var i = 0; i < entries.length; i++) {
      var item = entries[i] || {};
      var colKey = String(item.colKey || '').trim();
      if (!colKey) continue;
      var confirmedText = String(item.confirmedMeaningTh || '').trim();
      var nextStatus = (String(item.status || '').trim() === 'ยืนยันแล้ว' && confirmedText)
        ? 'ยืนยันแล้ว'
        : 'รอระบุ';
      sheetRows.push([
        colKey,
        String(item.sourceSheet || 'UNKNOWN'),
        String(item.rawHeader || colKey),
        Number(item.freqRank || 9999),
        nextStatus,
        confirmedText,
        String(item.dictHintTh || ''),
        nowBangkok
      ]);
    }

    var updatedCount = upsertRowsByKey_(sh, 0, sheetRows, [0, 1, 2, 4]);
    appendExecutionLog_(ss, 'WEB_APP', 'COLUMN_REGISTRY', 200, updatedCount, '', 'UPSERT_OK', 'UPSERT_COLUMN_MAPPING rows=' + updatedCount);

    return {
      ok: true,
      ackId: makeAckId_(),
      action: 'UPSERT_COLUMN_MAPPING',
      gateStatus: 'APPROVED',
      updatedCount: updatedCount,
      serverTimeBangkok: nowBangkok
    };
  });
}

function doGetSync(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    verifyFailClosedToken_(params.token || params.gatewayToken || params.CRD_GATEWAY_TOKEN);
    var action = String(params.action || 'GET_STATUS').toUpperCase();
    if (action === 'PING') {
      return jsonOut_({
        ok: true,
        ackId: makeAckId_(),
        action: 'PING',
        gateStatus: getConfirmGateStatus_(),
        serverTimeBangkok: formatBangkokNow_()
      });
    }
    if (action === 'GET_GATE_STATUS') {
      return jsonOut_({
        ok: true,
        ackId: makeAckId_(),
        action: 'GET_GATE_STATUS',
        gateStatus: getConfirmGateStatus_(),
        serverTimeBangkok: formatBangkokNow_()
      });
    }
    if (action === 'READ_COLUMN_REGISTRY') {
      return jsonOut_(readColumnRegistry_(params));
    }
    if (action === 'GET_TRIGGERS') {
      return jsonOut_(listSyncTriggers());
    }
    return jsonOut_(getSyncStatusSummary_());
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPostSync(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ ok: false, error: 'Empty POST body' });
    }
    var payload = JSON.parse(e.postData.contents);
    verifyFailClosedToken_(payload.token || payload.gatewayToken || payload.CRD_GATEWAY_TOKEN);
    var action = String(payload.action || '').toUpperCase();

    if (action === 'PING') {
      return jsonOut_({
        ok: true,
        ackId: makeAckId_(),
        action: 'PING',
        gateStatus: getConfirmGateStatus_(),
        serverTimeBangkok: formatBangkokNow_()
      });
    }
    if (action === 'GET_GATE_STATUS') {
      return jsonOut_({
        ok: true,
        ackId: makeAckId_(),
        action: 'GET_GATE_STATUS',
        gateStatus: getConfirmGateStatus_(),
        serverTimeBangkok: formatBangkokNow_()
      });
    }
    if (action === 'SET_CONFIRM_GATE') {
      return jsonOut_(setConfirmGateStatus_(payload.gateStatus));
    }
    if (action === 'READ_COLUMN_REGISTRY') {
      return jsonOut_(readColumnRegistry_(payload));
    }
    if (action === 'UPSERT_COLUMN_MAPPING') {
      return jsonOut_(upsertColumnMapping_(payload));
    }
    if (action === 'SYNC_NOW') {
      return jsonOut_(syncCms2OrOneDriveToDatabase({
        triggerType: 'WEB_APP',
        sourceType: payload.sourceType,
        force: Boolean(payload.force)
      }));
    }
    if (action === 'SETUP_TRIGGER') {
      return jsonOut_(setupTimeDrivenTrigger(payload.intervalUnit, payload.intervalValue, payload.atHour));
    }
    if (action === 'REMOVE_TRIGGERS') {
      return jsonOut_(removeSyncTriggers());
    }
    if (action === 'GET_TRIGGERS') {
      return jsonOut_(listSyncTriggers());
    }
    if (action === 'GET_STATUS') {
      return jsonOut_(getSyncStatusSummary_());
    }
    return jsonOut_({ ok: false, error: 'Unsupported action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function getSyncStatusSummary_() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SYNC_SPREADSHEET_ID') || '';
  var triggers = listSyncTriggers();
  var metadata = [];

  if (ssId) {
    try {
      var ss = SpreadsheetApp.openById(ssId);
      var metaSh = ss.getSheetByName(SYNC_CONFIG.SHEETS.META);
      if (metaSh && metaSh.getLastRow() > 1) {
        var rows = metaSh.getRange(2, 1, metaSh.getLastRow() - 1, 8).getValues();
        for (var i = 0; i < rows.length; i++) {
          metadata.push({
            syncKey: rows[i][0],
            sourceType: rows[i][1],
            schemaVersion: rows[i][2],
            host: rows[i][3],
            generatedAt: rows[i][4],
            payloadHash: rows[i][5],
            status: rows[i][6],
            syncedAtBangkok: rows[i][7]
          });
        }
      }
    } catch (err) {
      // Ignore if sheet inaccessible
    }
  }

  return {
    ok: true,
    ackId: makeAckId_(),
    spreadsheetId: ssId,
    configuredSourceType: props.getProperty('SYNC_SOURCE_TYPE') || 'AUTO',
    gateStatus: getConfirmGateStatus_(),
    triggers: triggers.triggers,
    metadata: metadata,
    serverTimeBangkok: formatBangkokNow_()
  };
}

/* ==========================================================================
 * 7. UTILITIES
 * ========================================================================== */

function computeSha256Hex_(input) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(input || ''), Utilities.Charset.UTF_8);
  var hex = [];
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes[i];
    if (b < 0) b += 256;
    var h = b.toString(16);
    hex.push(h.length === 1 ? '0' + h : h);
  }
  return hex.join('');
}

function formatBangkokNow_() {
  return Utilities.formatDate(new Date(), SYNC_CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
