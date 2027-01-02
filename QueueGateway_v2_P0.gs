/**
 * CRD Branch Queue Gateway v2 (Add as a NEW tab "QueueGateway_v2.gs" inside CRD_Branch_Mail_LINE_Alert)
 * Does NOT modify or delete existing Code.gs or the 15-min email watcher trigger.
 *
 * Updated Topic Order (per user spec):
 *   1. ส่งพ้นสมาชิกภาพ (1 = พม.อย่างเดียว / 2 = พม.+สัญญาอื่น — unified single file OR structured rows)
 *   2. ปรับอัตราดอกเบี้ยผิดนัด
 *   3. ขอส่งจดหมายเฉพาะราย (NEW)
 *   4. ติดตามหนี้ (with optional checkbox: รวม Z100 ในไฟล์นี้)
 *   5. งดหมุนเวียน
 *   6. ขอยกเลิกการผ่อนผัน
 *   7. ส่งดำเนินคดี
 *
 * Features:
 *   - Immutable _RAW snapshot per submission (never silently overwritten)
 *   - Closed-loop CMS-2 live DB verification (_RAW vs Live DB -> Branch Ack)
 *   - Real-time LINE Flex Card push (matching IMG_9105.png Zero-PII style) using existing Script Properties:
 *       LINE_CHANNEL_ACCESS_TOKEN  (or CHANNEL_ACCESS_TOKEN)
 *       LINE_ADMIN_USER_ID         (or ADMIN_USER_ID)
 *   - Optional Zero-PII email receipt tagged [Portal-Logged]
 */

const V2_CONFIG = {
  ROOT_FOLDER_NAME: 'CRD_Queue_v2_Test', // Isolated folder; does NOT touch old 01_รับเข้า_ศปง_10สาขา
  HQ_RECEIPT_EMAIL: 'njnatee.99@gmail.com',
  SEND_OPTIONAL_EMAIL: true,
  SEND_LINE_ALERT: true,
  PORTAL_TAG: '[Portal-Logged]',
  TRACKER_OPEN_URL: 'https://docs.google.com/spreadsheets/', // Replace with actual v2 sheet URL after setup_v2_project()
  SHEETS: {
    LOG: 'Submissions_Log',
    RAW_01: 'Work01_Exit_RawRows',
    CHECK_01: 'Work01_Exit_CheckRows',
  },
  CATEGORIES: {
    '01_ส่งพ้นสมาชิกภาพ': { slot: 'T01', label: 'ส่งพ้นสมาชิกภาพ (รวม 1 พม. / 2 พม.+สัญญาอื่น)', mode: 'exit_unified' },
    '02_ปรับอัตราดอกเบี้ยผิดนัด': { slot: 'T02', label: 'ปรับอัตราดอกเบี้ยผิดนัด', mode: 'file' },
    '03_ขอส่งจดหมายเฉพาะราย': { slot: 'T03', label: 'ขอส่งจดหมายเฉพาะราย', mode: 'file' },
    '04_ติดตามหนี้': { slot: 'T04', label: 'ติดตามหนี้', mode: 'file_z100' },
    '05_งดหมุนเวียน': { slot: 'T05', label: 'งดหมุนเวียน', mode: 'file' },
    '06_ขอยกเลิกการผ่อนผัน': { slot: 'T06', label: 'ขอยกเลิกการผ่อนผัน', mode: 'file' },
    '07_ส่งดำเนินคดี': { slot: 'T07', label: 'ส่งดำเนินคดี', mode: 'file' },
  },
  BRANCHES: {
    '1011': { name: 'กาญจนาภิเษก', shortCode: '11', email: 'ftc.txm@gmail.com' },
    '1021': { name: 'ภูเก็ต', shortCode: '21', email: 'pk@ftccoop.com' },
    '1031': { name: 'สงขลา', shortCode: '31', email: 'sk@ftccoop.com' },
    '1041': { name: 'สุราษฎร์ธานี', shortCode: '41', email: 'sr@ftccoop.com' },
    '1042': { name: 'นครศรีธรรมราช', shortCode: '42', email: 'sk@ftccoop.com' },
    'TEST': { name: 'ทดสอบระบบ', shortCode: 'TEST', email: 'm3c07n05@gmail.com', is_test: true },
    '1051': { name: 'ชลบุรี', shortCode: '51', email: 'cb@ftccoop.com' },
    '1061': { name: 'เชียงใหม่', shortCode: '61', email: 'cm@ftccoop.com' },
    '1071': { name: 'ขอนแก่น', shortCode: '71', email: 'kk@ftccoop.com' },
    '1081': { name: 'นครราชสีมา', shortCode: '81', email: 'nk@ftccoop.com' },
    '1082': { name: 'ยโสธร', shortCode: '82', email: 'yst@ftccoop.com' },
  },
  EXIT_HEADERS_A_TO_M: [
    'ลำดับ',
    'เลขที่สมาชิก',
    'ชื่อสมาชิก',
    'สถานะ',
    'สัญญาเลขที่',
    'จำนวนเงินกู้',
    'เงินต้นคงเหลือ',
    'ค่าปรับ',
    'ผิดนัดรวมทั้งสัญญา',
    'หุ้นรวม',
    'เงินฝาก',
    'สังกัด',
    'ชำระล่าสุด',
  ],
};

// -------------------- ONE-TIME SETUP --------------------

function setup_v2_project() {
  const ss = v2GetDb_();
  v2EnsureSheet_(ss, V2_CONFIG.SHEETS.LOG, [
    'ref_id', 'version', 'period', 'branch_code', 'branch_name', 'category',
    'exit_subtypes', 'has_z100', 'row_count', 'status', 'match_count', 'mismatch_count', 'missing_count',
    'raw_file_id', 'raw_file_url', 'checked_file_url', 'final_file_url',
    'submitted_at', 'submitted_by', 'checked_at', 'ack_status', 'ack_at', 'ack_by', 'ack_note',
    'line_alert_sent', 'email_receipt_sent', 'note',
  ]);
  // P0 Zero-PII Cloud Schema: member_name, mem_id, contract_no stay strictly on CMS-2
  v2EnsureSheet_(ss, V2_CONFIG.SHEETS.RAW_01, [
    'ref_id', 'seq', 'group_code', 'role', 'row_hash',
    'branch_short', 'has_branch_note', 'created_at',
  ]);
  v2EnsureSheet_(ss, V2_CONFIG.SHEETS.CHECK_01, [
    'ref_id', 'seq', 'group_code', 'role_raw', 'role_live',
    'check_status', 'diff_fields', 'checked_at',
  ]);

  const root = v2GetOrCreateRootFolder_();
  return {
    ok: true,
    spreadsheet_url: ss.getUrl(),
    root_folder_id: root.getId(),
    root_folder_url: root.getUrl(),
    note: 'Created isolated v2 sheets/folder. Existing Code.gs & email watcher untouched.',
  };
}

// -------------------- HTTP ENTRYPOINTS (Rename if Code.gs already has doGet/doPost) --------------------

function v2_doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = String(params.action || 'health');

    if (action === 'health') {
      return v2JsonOut_({ ok: true, service: 'CRD_QueueGateway_v2', ts: new Date().toISOString() });
    }
    if (action === 'get_branch_dashboard') {
      const branchCode = String(params.branch_code || '').trim();
      const period = String(params.period || v2CurrentPeriod_()).trim();
      return v2JsonOut_(v2HandleGetBranchDashboard_(branchCode, period));
    }
    if (action === 'get_pending_cms2') {
      v2AssertCms2Token_(params.token);
      return v2JsonOut_(v2HandleGetPendingCms2_(params.period || ''));
    }
    return v2JsonOut_({ ok: false, error: 'UNKNOWN_GET_ACTION' });
  } catch (err) {
    return v2JsonOut_({ ok: false, error: String((err && err.message) || err) });
  }
}

function v2_doPost(e) {
  try {
    const rawBody = (e && e.postData && e.postData.contents) || '{}';
    const payload = JSON.parse(rawBody);
    const action = String(payload.action || '').trim();

    if (action === 'submit_exit_unified') {
      return v2JsonOut_(v2HandleSubmitExitUnified_(payload));
    }
    if (action === 'submit_file') {
      return v2JsonOut_(v2HandleSubmitFile_(payload));
    }
    if (action === 'acknowledge_check') {
      return v2JsonOut_(v2HandleAcknowledgeCheck_(payload));
    }
    if (action === 'post_cms2_check_result') {
      v2AssertCms2Token_(payload.token);
      return v2JsonOut_(v2HandlePostCms2CheckResult_(payload));
    }
    return v2JsonOut_({ ok: false, error: 'UNKNOWN_POST_ACTION' });
  } catch (err) {
    return v2JsonOut_({ ok: false, error: String((err && err.message) || err) });
  }
}

// If CRD_Branch_Mail_LINE_Alert has NO existing doGet/doPost, uncomment these 2 wrappers:
// function doGet(e) { return v2_doGet(e); }
// function doPost(e) { return v2_doPost(e); }

// -------------------- CORE HANDLERS --------------------

/**
 * Topic 1: 01_ส่งพ้นสมาชิกภาพ (Unified single topic for 1=พม.อย่างเดียว & 2=พม.+สัญญาอื่น)
 * Supports EITHER:
 *   (A) Unified single Excel file upload (file_base64 + exit_subtypes: ['1','2'])
 *   (B) Structured rows entry (rows: [{ group_code: '4.4.1'|'4.4.2', mem_id, member_name, role, contract_no }])
 *   (C) Both at once (file stored as _RAW + rows stored for CMS-2 live check!)
 */
function v2HandleSubmitExitUnified_(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const branchCode = String(payload.branch_code || '').trim();
    const branch = V2_CONFIG.BRANCHES[branchCode];
    if (!branch) throw new Error('INVALID_BRANCH_CODE');

    const period = v2ValidatePeriod_(payload.period);
    const submittedBy = String(payload.submitted_by || branch.email).trim();
    const note = String(payload.note || '').trim();
    const category = '01_ส่งพ้นสมาชิกภาพ';
    const exitSubtypes = Array.isArray(payload.exit_subtypes) && payload.exit_subtypes.length
      ? payload.exit_subtypes.join(',')
      : '1,2';
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    const fileBase64 = String(payload.file_base64 || '');

    if (!rows.length && !fileBase64) {
      throw new Error('PROVIDE_FILE_OR_ROWS');
    }

    const ss = v2GetDb_();
    const version = v2NextVersion_(ss, period, branchCode, category);
    const refId = v2GenerateRefId_(branchCode, period, '01', version);
    const nowIso = new Date().toISOString();
    const folder = v2GetCategoryFolder_(period, category, branchCode + '_' + branch.name);

    let cleanRows = [];
    if (rows.length) {
      cleanRows = rows.map(function (r, idx) {
        const groupCode = String(r.group_code || '4.4.1').trim();
        if (groupCode !== '4.4.1' && groupCode !== '4.4.2') {
          throw new Error('ROW_' + (idx + 1) + '_INVALID_GROUP');
        }
        const memId = String(r.mem_id || '').replace(/\D/g, '');
        if (memId.length !== 5) throw new Error('ROW_' + (idx + 1) + '_MEM_ID_MUST_BE_5_DIGITS');
        const memberName = String(r.member_name || '').trim();
        if (!memberName) throw new Error('ROW_' + (idx + 1) + '_MISSING_NAME');
        const role = String(r.role || '').trim();
        if (['ผู้กู้', 'ผู้กู้ร่วม', 'ผู้ค้ำ'].indexOf(role) === -1) {
          throw new Error('ROW_' + (idx + 1) + '_INVALID_ROLE');
        }
        const contractNo = String(r.contract_no || '').trim();
        if (!contractNo) throw new Error('ROW_' + (idx + 1) + '_MISSING_CONTRACT_NO');

        return {
          seq: idx + 1,
          group_code: groupCode,
          mem_id: memId,
          member_name: memberName,
          role: role,
          contract_no: contractNo,
          branch_short: branch.shortCode,
          branch_note: String(r.branch_note || '').trim(),
        };
      });

      // P0 Zero-PII Cloud Guard: write only hashed/aggregate metadata (no mem_id, member_name, contract_no)
      const rawSheet = ss.getSheetByName(V2_CONFIG.SHEETS.RAW_01);
      const rawValues = cleanRows.map(function (r) {
        const digestBytes = Utilities.computeDigest(
          Utilities.DigestAlgorithm.SHA_256,
          String(r.mem_id) + '|' + String(r.contract_no),
          Utilities.Charset.UTF_8
        );
        const rowHash = digestBytes.map(function (b) {
          const v = (b < 0 ? b + 256 : b).toString(16);
          return v.length === 1 ? '0' + v : v;
        }).join('').substring(0, 16);
        return [
          refId, r.seq, r.group_code, r.role, rowHash,
          "'" + r.branch_short, r.branch_note ? 'YES' : 'NO', nowIso,
        ];
      });
      rawSheet.getRange(rawSheet.getLastRow() + 1, 1, rawValues.length, rawValues[0].length).setValues(rawValues);
    }

    // Save uploaded unified file OR auto-generate canonical _RAW.xlsx from rows
    let rawFile;
    let fileName;
    if (fileBase64) {
      const orig = String(payload.file_name || 'exit_unified.xlsx');
      const ext = orig.indexOf('.') >= 0 ? orig.substring(orig.lastIndexOf('.')) : '.xlsx';
      const mimeType = String(payload.mime_type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      fileName = branchCode + '_' + branch.name + '_' + period + '_01_ส่งพ้นสมาชิกภาพ_รวม_RAW_V' + version + ext;
      rawFile = folder.createFile(Utilities.newBlob(Utilities.base64Decode(fileBase64), mimeType, fileName));
    } else {
      fileName = branchCode + '_' + branch.name + '_' + period + '_01_ส่งพ้นสมาชิกภาพ_รวม_RAW_V' + version + '.xlsx';
      rawFile = v2CreateExitTemplateXlsx_(folder, fileName, cleanRows);
    }

    const rowCount = cleanRows.length || 1;
    const status = 'PENDING_CMS2';
    const lineSent = v2SendLinePortalAlert_(branch, period, category, refId, version, rowCount, 'แนบไฟล์รวม/คีย์', status, ss.getUrl());
    const emailSent = v2SendZeroPiiReceiptEmail_(branch, period, category, refId, version, rowCount, false, status);

    ss.getSheetByName(V2_CONFIG.SHEETS.LOG).appendRow([
      refId, version, period, branchCode, branch.name, category,
      exitSubtypes, false, rowCount, status, 0, 0, 0,
      rawFile.getId(), rawFile.getUrl(), '', '',
      nowIso, submittedBy, '', 'NOT_REQUIRED', '', '', '',
      lineSent, emailSent, note,
    ]);

    const count441 = cleanRows.filter(function (r) { return r.group_code === '4.4.1'; }).length;
    const count442 = cleanRows.filter(function (r) { return r.group_code === '4.4.2'; }).length;
    const shareSingle = v2BuildBranchShareText_(branchCode, period, {
      mode: 'single',
      category: category,
      version: version,
      row_count: cleanRows.length,
      count_441: count441,
      count_442: count442,
      has_file: Boolean(fileBase64),
    });
    const shareFull = v2BuildBranchShareText_(branchCode, period, { mode: 'full' });

    return {
      ok: true,
      ref_id: refId,
      version: version,
      status: status,
      exit_subtypes: exitSubtypes,
      row_count: rowCount,
      raw_file_name: fileName,
      raw_file_url: rawFile.getUrl(),
      line_alert_sent: lineSent,
      email_receipt_sent: emailSent,
      line_share_text: shareSingle,
      line_share_full_text: shareFull,
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Topics 2–7: Single-file uploads
 *   02_ปรับอัตราดอกเบี้ยผิดนัด
 *   03_ขอส่งจดหมายเฉพาะราย
 *   04_ติดตามหนี้ (has_z100 checkbox supported)
 *   05_งดหมุนเวียน
 *   06_ขอยกเลิกการผ่อนผัน
 *   07_ส่งดำเนินคดี
 */
function v2HandleSubmitFile_(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const branchCode = String(payload.branch_code || '').trim();
    const branch = V2_CONFIG.BRANCHES[branchCode];
    if (!branch) throw new Error('INVALID_BRANCH_CODE');

    const period = v2ValidatePeriod_(payload.period);
    const category = String(payload.category || '').trim();
    if (!V2_CONFIG.CATEGORIES[category] || category === '01_ส่งพ้นสมาชิกภาพ') {
      throw new Error('INVALID_FILE_CATEGORY');
    }

    const fileBase64 = String(payload.file_base64 || '');
    const originalName = String(payload.file_name || 'upload.xlsx');
    const mimeType = String(payload.mime_type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    if (!fileBase64) throw new Error('MISSING_FILE_DATA');

    const hasZ100 = category === '04_ติดตามหนี้' && Boolean(payload.has_z100);
    const submittedBy = String(payload.submitted_by || branch.email).trim();
    const note = String(payload.note || '').trim();

    const ss = v2GetDb_();
    const version = v2NextVersion_(ss, period, branchCode, category);
    const catCode = category.substring(0, 2);
    const refId = v2GenerateRefId_(branchCode, period, catCode, version);
    const nowIso = new Date().toISOString();

    const ext = originalName.indexOf('.') >= 0 ? originalName.substring(originalName.lastIndexOf('.')) : '.xlsx';
    const stdName = branchCode + '_' + branch.name + '_' + period + '_' + category + '_V' + version + ext;
    const folder = v2GetCategoryFolder_(period, category, branchCode + '_' + branch.name);
    const savedFile = folder.createFile(Utilities.newBlob(Utilities.base64Decode(fileBase64), mimeType, stdName));

    const badge = hasZ100 ? 'แนบไฟล์ (+Z100)' : 'แนบไฟล์ 1';
    const lineSent = v2SendLinePortalAlert_(branch, period, category, refId, version, 1, badge, 'RECEIVED', ss.getUrl());
    const emailSent = v2SendZeroPiiReceiptEmail_(branch, period, category, refId, version, 1, hasZ100, 'RECEIVED');

    ss.getSheetByName(V2_CONFIG.SHEETS.LOG).appendRow([
      refId, version, period, branchCode, branch.name, category,
      '', hasZ100, 1, 'RECEIVED', 0, 0, 0,
      savedFile.getId(), savedFile.getUrl(), '', '',
      nowIso, submittedBy, '', 'NOT_REQUIRED', '', '', '',
      lineSent, emailSent, note,
    ]);

    const shareSingle = v2BuildBranchShareText_(branchCode, period, {
      mode: 'single',
      category: category,
      version: version,
      row_count: 1,
      has_z100: hasZ100,
      has_file: true,
    });
    const shareFull = v2BuildBranchShareText_(branchCode, period, { mode: 'full' });

    return {
      ok: true,
      ref_id: refId,
      version: version,
      status: 'RECEIVED',
      has_z100: hasZ100,
      file_name: stdName,
      file_url: savedFile.getUrl(),
      line_alert_sent: lineSent,
      email_receipt_sent: emailSent,
      line_share_text: shareSingle,
      line_share_full_text: shareFull,
    };
  } finally {
    lock.releaseLock();
  }
}

function v2HandleGetBranchDashboard_(branchCode, period) {
  const branch = V2_CONFIG.BRANCHES[branchCode];
  if (!branch) throw new Error('INVALID_BRANCH_CODE');

  const ss = v2GetDb_();
  const logs = v2SheetToObjects_(ss.getSheetByName(V2_CONFIG.SHEETS.LOG))
    .filter(function (row) { return String(row.branch_code) === branchCode; });

  const periodLogs = logs.filter(function (row) { return String(row.period) === period; });
  const slots = Object.keys(V2_CONFIG.CATEGORIES).map(function (cat) {
    const meta = V2_CONFIG.CATEGORIES[cat];
    const matched = periodLogs.filter(function (r) { return r.category === cat; });
    const latest = matched.length ? matched[matched.length - 1] : null;
    return {
      slot_id: meta.slot,
      category: cat,
      label: meta.label,
      mode: meta.mode,
      submitted: Boolean(latest),
      latest_status: latest ? latest.status : 'NOT_SUBMITTED',
      latest_ref_id: latest ? latest.ref_id : '',
      latest_version: latest ? latest.version : 0,
      has_z100: latest ? Boolean(latest.has_z100) : false,
      needs_ack: latest ? latest.status === 'NEEDS_BRANCH_ACK' : false,
    };
  });

  const branchRefSet = {};
  logs.forEach(function (r) { branchRefSet[r.ref_id] = true; });
  const checkRows = v2SheetToObjects_(ss.getSheetByName(V2_CONFIG.SHEETS.CHECK_01))
    .filter(function (r) { return Boolean(branchRefSet[r.ref_id]); });

  const history = logs.slice().reverse().map(function (r) {
    return {
      ref_id: r.ref_id,
      version: r.version,
      period: r.period,
      category: r.category,
      exit_subtypes: r.exit_subtypes || '',
      has_z100: Boolean(r.has_z100),
      row_count: r.row_count,
      status: r.status,
      match_count: r.match_count,
      mismatch_count: r.mismatch_count,
      missing_count: r.missing_count,
      submitted_at: r.submitted_at,
      checked_at: r.checked_at,
      ack_status: r.ack_status,
      ack_at: r.ack_at,
      raw_file_url: r.raw_file_url,
      checked_file_url: r.checked_file_url,
      final_file_url: r.final_file_url,
      diffs: checkRows.filter(function (c) { return c.ref_id === r.ref_id && c.check_status !== 'MATCH'; }),
    };
  });

  return {
    ok: true,
    branch: { code: branchCode, name: branch.name, short_code: branch.shortCode },
    period: period,
    slots: slots,
    history: history,
    line_share_full_text: v2BuildBranchShareText_(branchCode, period, { mode: 'full' }),
  };
}

function v2HandleGetPendingCms2_(periodFilter) {
  const ss = v2GetDb_();
  const logs = v2SheetToObjects_(ss.getSheetByName(V2_CONFIG.SHEETS.LOG))
    .filter(function (r) {
      const isPending = r.category === '01_ส่งพ้นสมาชิกภาพ' && r.status === 'PENDING_CMS2';
      const matchPeriod = !periodFilter || String(r.period) === String(periodFilter);
      return isPending && matchPeriod;
    });

  const rawRows = v2SheetToObjects_(ss.getSheetByName(V2_CONFIG.SHEETS.RAW_01));
  const items = logs.map(function (log) {
    return {
      ref_id: log.ref_id,
      version: log.version,
      period: log.period,
      branch_code: String(log.branch_code),
      branch_name: log.branch_name,
      exit_subtypes: log.exit_subtypes || '',
      submitted_at: log.submitted_at,
      raw_file_url: log.raw_file_url,
      rows: rawRows.filter(function (r) { return r.ref_id === log.ref_id; }),
    };
  });

  return { ok: true, count: items.length, items: items };
}

function v2HandlePostCms2CheckResult_(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const refId = String(payload.ref_id || '').trim();
    if (!refId) throw new Error('MISSING_REF_ID');

    const results = Array.isArray(payload.results) ? payload.results : [];
    const ss = v2GetDb_();
    const logSheet = ss.getSheetByName(V2_CONFIG.SHEETS.LOG);
    const logRowIdx = v2FindRowIndexByRefId_(logSheet, refId);
    if (logRowIdx < 2) throw new Error('REF_ID_NOT_FOUND');

    const headers = logSheet.getRange(1, 1, 1, logSheet.getLastColumn()).getValues()[0];
    const logObj = v2RowToObject_(headers, logSheet.getRange(logRowIdx, 1, 1, headers.length).getValues()[0]);

    let matchCount = 0;
    let mismatchCount = 0;
    let missingCount = 0;
    const nowIso = new Date().toISOString();

    // P0 Revision Guard
    if (payload.expected_version !== undefined && payload.expected_version !== null && payload.expected_version !== '') {
      if (Number(payload.expected_version) !== Number(logObj.version)) {
        throw new Error('VERSION_MISMATCH');
      }
    }

    // P0 Zero-PII Cloud Guard: write only status & field-level diff flags (no mem_id, member_name, contract_no)
    const checkSheet = ss.getSheetByName(V2_CONFIG.SHEETS.CHECK_01);
    const checkRows = results.map(function (res) {
      const st = String(res.check_status || 'MISSING').toUpperCase();
      if (st === 'MATCH') matchCount++;
      else if (st === 'MISMATCH') mismatchCount++;
      else missingCount++;

      return [
        refId, res.seq || '', res.group_code || '',
        res.role_raw || '', res.role_live || '',
        st, res.diff_fields || '', nowIso,
      ];
    });
    if (checkRows.length) {
      checkSheet.getRange(checkSheet.getLastRow() + 1, 1, checkRows.length, checkRows[0].length).setValues(checkRows);
    }

    const folder = v2GetCategoryFolder_(String(logObj.period), '01_ส่งพ้นสมาชิกภาพ', logObj.branch_code + '_' + logObj.branch_name);
    let checkedUrl = String(logObj.checked_file_url || '');
    let finalUrl = String(logObj.final_file_url || '');

    if (payload.checked_file_base64) {
      const cName = logObj.branch_code + '_' + logObj.branch_name + '_' + logObj.period + '_01_ส่งพ้นสมาชิกภาพ_CHECKED_V' + logObj.version + '.xlsx';
      checkedUrl = folder.createFile(Utilities.newBlob(
        Utilities.base64Decode(payload.checked_file_base64),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        cName
      )).getUrl();
    }
    if (payload.final_file_base64) {
      const fName = logObj.branch_code + '_' + logObj.branch_name + '_' + logObj.period + '_01_ส่งพ้นสมาชิกภาพ_V' + logObj.version + '.xlsx';
      finalUrl = folder.createFile(Utilities.newBlob(
        Utilities.base64Decode(payload.final_file_base64),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        fName
      )).getUrl();
    }

    // P0 Empty-Result Guard: never mark empty check results as MATCHED_READY unless explicitly ZERO_CONFIRMED
    const totalChecked = matchCount + mismatchCount + missingCount;
    const isZeroConfirmed = Boolean(payload.zero_confirmed === true || String(payload.zero_confirmed || '').toUpperCase() === 'ZERO_CONFIRMED');
    let newStatus;
    let ackStatus;
    if (totalChecked === 0 && !isZeroConfirmed) {
      newStatus = 'NEEDS_REVIEW';
      ackStatus = 'BLOCKED_EMPTY_RESULT';
    } else if (mismatchCount === 0 && missingCount === 0) {
      newStatus = 'MATCHED_READY';
      ackStatus = 'AUTO_VERIFIED';
    } else {
      newStatus = 'NEEDS_BRANCH_ACK';
      ackStatus = 'PENDING_ACK';
    }

    v2UpdateLogFields_(logSheet, logRowIdx, headers, {
      status: newStatus,
      match_count: matchCount,
      mismatch_count: mismatchCount,
      missing_count: missingCount,
      checked_file_url: checkedUrl,
      final_file_url: finalUrl,
      checked_at: nowIso,
      ack_status: ackStatus,
    });

    const branch = V2_CONFIG.BRANCHES[String(logObj.branch_code)];
    if (branch) {
      const badge = newStatus === 'MATCHED_READY' ? 'ตรงฐานครบ' : ('ไม่ตรง ' + mismatchCount + ' / ไม่พบ ' + missingCount);
      v2SendLinePortalAlert_(branch, String(logObj.period), 'ผลตรวจฐานสด (ส่งพ้น)', refId, logObj.version, results.length, badge, newStatus, ss.getUrl());
      v2SendZeroPiiCheckResultEmail_(branch, String(logObj.period), refId, matchCount, mismatchCount, missingCount, newStatus);
    }

    return { ok: true, ref_id: refId, status: newStatus, match_count: matchCount, mismatch_count: mismatchCount, missing_count: missingCount };
  } finally {
    lock.releaseLock();
  }
}

function v2HandleAcknowledgeCheck_(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const branchCode = String(payload.branch_code || '').trim();
    const refId = String(payload.ref_id || '').trim();
    const ackBy = String(payload.ack_by || '').trim();
    const ackNote = String(payload.ack_note || '').trim();
    if (!branchCode || !refId) throw new Error('MISSING_BRANCH_OR_REF_ID');

    const ss = v2GetDb_();
    const logSheet = ss.getSheetByName(V2_CONFIG.SHEETS.LOG);
    const logRowIdx = v2FindRowIndexByRefId_(logSheet, refId);
    if (logRowIdx < 2) throw new Error('REF_ID_NOT_FOUND');

    const headers = logSheet.getRange(1, 1, 1, logSheet.getLastColumn()).getValues()[0];
    const logObj = v2RowToObject_(headers, logSheet.getRange(logRowIdx, 1, 1, headers.length).getValues()[0]);
    if (String(logObj.branch_code) !== branchCode) throw new Error('BRANCH_ACCESS_DENIED');
    if (payload.expected_version !== undefined && payload.expected_version !== null && payload.expected_version !== '') {
      if (Number(payload.expected_version) !== Number(logObj.version)) {
        throw new Error('VERSION_MISMATCH');
      }
    }
    if (String(logObj.status) === 'CLOSED_ACK') {
      return { ok: true, already_closed: true, ref_id: refId, status: 'CLOSED_ACK', ack_at: logObj.ack_at || '' };
    }

    const nowIso = new Date().toISOString();
    v2UpdateLogFields_(logSheet, logRowIdx, headers, {
      status: 'CLOSED_ACK',
      ack_status: 'ACKNOWLEDGED_USE_LIVE_DB',
      ack_at: nowIso,
      ack_by: ackBy || (V2_CONFIG.BRANCHES[branchCode] ? V2_CONFIG.BRANCHES[branchCode].email : branchCode),
      ack_note: ackNote,
    });

    return { ok: true, ref_id: refId, status: 'CLOSED_ACK', ack_at: nowIso };
  } finally {
    lock.releaseLock();
  }
}

// -------------------- LINE FLEX ALERT (GLOSSY COPPER-AMBER & PEACH GLASS — NATIVE FLEX GRADIENTS) --------------------

function v2SendLinePortalAlert_(branch, period, categoryLabel, refId, version, count, badgeText, status, openUrl) {
  if (!V2_CONFIG.SEND_LINE_ALERT) return false;
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('LINE_TOKEN') || props.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || props.getProperty('CHANNEL_ACCESS_TOKEN');
  const toUserId = props.getProperty('LINE_TO') || props.getProperty('LINE_ADMIN_USER_ID') || props.getProperty('ADMIN_USER_ID');
  if (!token || !toUserId) return false;

  const thaiTime = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'HH:mm น. · dd/MM/yyyy');
  const isWarn = status === 'NEEDS_BRANCH_ACK';
  const badgeStart = isWarn ? '#ffd8cb' : '#fff0df';
  const badgeEnd = isWarn ? '#f9b7a2' : '#ffd2a3';
  const badgeInk = isWarn ? '#9f2318' : '#8f3908';

  const flex = {
    type: 'flex',
    altText: 'CRD รายงานสาขาเข้า · ' + branch.shortCode + ' ' + branch.name + ' · ' + categoryLabel,
    contents: {
      type: 'bubble',
      size: 'giga',
      header: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '0px',
        background: {
          type: 'linearGradient',
          angle: '132deg',
          startColor: '#5c1f08',
          centerColor: '#b94e16',
          endColor: '#ea862f',
        },
        contents: [
          // Top 3-segment copper/amber ribbon
          {
            type: 'box',
            layout: 'horizontal',
            height: '6px',
            contents: [
              { type: 'box', layout: 'vertical', flex: 4, backgroundColor: '#f7c59c', contents: [] },
              { type: 'box', layout: 'vertical', flex: 3, backgroundColor: '#ff962e', contents: [] },
              { type: 'box', layout: 'vertical', flex: 3, backgroundColor: '#431707', contents: [] },
            ],
          },
          {
            type: 'box',
            layout: 'vertical',
            paddingStart: '18px',
            paddingEnd: '18px',
            paddingTop: '16px',
            paddingBottom: '18px',
            contents: [
              {
                type: 'box',
                layout: 'horizontal',
                alignItems: 'center',
                contents: [
                  { type: 'text', text: 'CRD · WORK INTAKE', color: '#ffecd6', size: 'xs', weight: 'bold', flex: 1 },
                  {
                    type: 'box',
                    layout: 'vertical',
                    flex: 0,
                    backgroundColor: '#ffffff2e',
                    borderColor: '#ffffff66',
                    borderWidth: '1px',
                    cornerRadius: '20px',
                    paddingStart: '10px',
                    paddingEnd: '10px',
                    paddingTop: '2px',
                    paddingBottom: '2px',
                    contents: [
                      { type: 'text', text: 'PORTAL v2', color: '#fff9f2', size: 'xxs', weight: 'bold', align: 'center' },
                    ],
                  },
                ],
              },
              {
                type: 'box',
                layout: 'horizontal',
                alignItems: 'center',
                spacing: 'sm',
                margin: 'sm',
                contents: [
                  {
                    type: 'image',
                    url: 'https://lh3.googleusercontent.com/d/1_WKu8u-zmfO4Cqza-a3sNlXxPyCxHQF6',
                    size: 'xxs',
                    aspectMode: 'cover',
                    aspectRatio: '1:1',
                    flex: 0,
                  },
                  { type: 'text', text: 'รายงานสาขาเข้า', color: '#ffffff', size: 'xl', weight: 'bold', flex: 1 },
                ],
              },
              { type: 'text', text: 'รอบ ' + thaiTime, color: '#ffebd6', size: 'xs', margin: 'xs' },
            ],
          },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'md',
        paddingAll: '16px',
        backgroundColor: '#fdf8f3',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            spacing: 'sm',
            contents: [
              v2KpiBox_(String(count), 'รายการ'),
              v2KpiBox_('V' + version, 'เวอร์ชัน'),
              v2KpiBox_(period.slice(5), 'เดือน'),
            ],
          },
          {
            type: 'box',
            layout: 'vertical',
            background: {
              type: 'linearGradient',
              angle: '180deg',
              startColor: '#ffffff',
              endColor: '#fbf4ec',
            },
            borderColor: '#ead6c0',
            borderWidth: '1px',
            cornerRadius: '14px',
            paddingAll: '13px',
            contents: [
              {
                type: 'box',
                layout: 'horizontal',
                alignItems: 'center',
                contents: [
                  { type: 'text', text: branch.shortCode + ' ' + branch.name, weight: 'bold', size: 'md', color: '#24150c', flex: 3 },
                  {
                    type: 'box',
                    layout: 'vertical',
                    background: {
                      type: 'linearGradient',
                      angle: '180deg',
                      startColor: badgeStart,
                      endColor: badgeEnd,
                    },
                    borderColor: '#f3c396',
                    borderWidth: '1px',
                    cornerRadius: '20px',
                    paddingStart: '10px',
                    paddingEnd: '10px',
                    paddingTop: '3px',
                    paddingBottom: '3px',
                    contents: [
                      { type: 'text', text: badgeText, size: 'xxs', color: badgeInk, weight: 'bold', align: 'center' },
                    ],
                  },
                ],
              },
              { type: 'separator', color: '#efe2d3', margin: 'sm' },
              { type: 'text', text: categoryLabel, size: 'sm', color: '#3f2c1f', weight: 'bold', margin: 'sm', wrap: true },
              { type: 'text', text: 'สถานะ: ' + status + ' · Ref: ' + refId, size: 'xxs', color: '#7c6552', margin: 'xs', wrap: true },
            ],
          },
          // Glossy Espresso Gradient CTA Button (native Flex box with URI action)
          {
            type: 'box',
            layout: 'vertical',
            cornerRadius: '12px',
            paddingTop: '11px',
            paddingBottom: '11px',
            background: {
              type: 'linearGradient',
              angle: '180deg',
              startColor: '#472212',
              centerColor: '#2d1409',
              endColor: '#1a0a04',
            },
            action: {
              type: 'uri',
              label: 'เปิดทะเบียน / คิวตรวจ',
              uri: openUrl || V2_CONFIG.TRACKER_OPEN_URL,
            },
            contents: [
              { type: 'text', text: 'เปิดทะเบียน / คิวตรวจ', color: '#fff8f0', size: 'sm', weight: 'bold', align: 'center' },
            ],
          },
          { type: 'text', text: 'ระบบ CRD · ไม่แสดงข้อมูลส่วนบุคคล', size: 'xxs', color: '#967f6b', align: 'center' },
        ],
      },
    },
  };

  try {
    const resp = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + token },
      payload: JSON.stringify({ to: toUserId, messages: [flex] }),
      muteHttpExceptions: true,
    });
    return resp.getResponseCode() >= 200 && resp.getResponseCode() < 300;
  } catch (err) {
    return false;
  }
}

function v2KpiBox_(value, label) {
  return {
    type: 'box',
    layout: 'vertical',
    flex: 1,
    background: {
      type: 'linearGradient',
      angle: '180deg',
      startColor: '#fffaf4',
      endColor: '#f7d8ba',
    },
    borderColor: '#eccaa6',
    borderWidth: '1px',
    cornerRadius: '12px',
    paddingAll: '10px',
    contents: [
      { type: 'text', text: value, size: 'lg', weight: 'bold', color: '#9a3b08', align: 'center' },
      { type: 'text', text: label, size: 'xxs', color: '#6b5340', align: 'center', margin: 'xs' },
    ],
  };
}

// -------------------- 1-CLICK PERSONAL TEST (SEND TO CRD System · NATE ADMIN CHAT) --------------------

/**
 * Run directly inside Apps Script Editor of CRD_Branch_Mail_LINE_Alert (uses existing token & admin user ID).
 * Fires (1) sample Glossy Copper-Amber Admin Flex card + (2) sample clean per-branch LINE group share message.
 * Does NOT send to any LINE group and does NOT write to Sheets/Drive.
 */
function v2TestPushToMyLine() {
  const sampleBranch = V2_CONFIG.BRANCHES['1061']; // เชียงใหม่ (sample only)
  const period = v2CurrentPeriod_();
  const flexOk = v2SendLinePortalAlert_(
    sampleBranch,
    period,
    '01_ส่งพ้นสมาชิกภาพ (ทดสอบ)',
    'Q2-TEST-' + Utilities.getUuid().substring(0, 4).toUpperCase(),
    1,
    3,
    'รอตรวจ',
    'PENDING_CMS2',
    V2_CONFIG.TRACKER_OPEN_URL
  );

  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('LINE_TOKEN') || props.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || props.getProperty('CHANNEL_ACCESS_TOKEN');
  const toUserId = props.getProperty('LINE_TO') || props.getProperty('LINE_ADMIN_USER_ID') || props.getProperty('ADMIN_USER_ID');
  let textOk = false;

  if (token && toUserId) {
    const thaiMonth = v2FormatThaiMonth_(period);
    const sampleText = [
      'แจ้งส่งรายงานประจำเดือน ' + thaiMonth,
      'ศปง.เชียงใหม่ (1061)',
      '',
      '1. ส่งพ้นสมาชิกภาพ : 3 ราย (พม. 2 / พม.+สัญญาอื่น 1)',
      '2. ปรับอัตราดอกเบี้ยผิดนัด : 2 ราย',
      '3. ขอส่งจดหมายเฉพาะราย : 1 ราย',
      '4. ติดตามหนี้ : ส่งไฟล์แล้ว (รวม Z100)',
      '5. งดหมุนเวียน : 1 ราย',
      '6. ขอยกเลิกการผ่อนผัน : ไม่มี',
      '7. ส่งดำเนินคดี : 1 ราย',
      '',
      'ส่งไฟล์เข้าระบบเรียบร้อยแล้วครับ',
    ].join('\n');

    const resp = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + token },
      payload: JSON.stringify({ to: toUserId, messages: [{ type: 'text', text: sampleText }] }),
      muteHttpExceptions: true,
    });
    textOk = resp.getResponseCode() >= 200 && resp.getResponseCode() < 300;
  }

  return { ok: flexOk && textOk, flex_sent: flexOk, text_sent: textOk, target: 'CRD System · NATE (personal admin)' };
}

// -------------------- PER-BRANCH CLEAN LINE SHARE MESSAGE (NO REF ID, NO TECHNICAL JARGON) --------------------

function v2FormatThaiMonth_(period) {
  const thaiMonths = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const ym = String(period || v2CurrentPeriod_()).split('-');
  const mIdx = Math.max(0, Math.min(11, (Number(ym[1]) || 1) - 1));
  const beYear = (Number(ym[0]) || new Date().getFullYear()) + 543;
  return thaiMonths[mIdx] + ' ' + beYear;
}

/**
 * Builds a clean, ready-to-share message for branch staff to post under their own LINE account
 * into group ศปง@CRD (via LIFF shareTargetPicker, line.me/R/share, or Copy button).
 * No Ref ID and no technical jargon in branch group text.
 */
function v2BuildBranchShareText_(branchCode, period, opts) {
  const o = opts || {};
  const b = V2_CONFIG.BRANCHES[branchCode];
  if (!b) return '';

  const p = v2ValidatePeriod_(period || v2CurrentPeriod_());
  const thaiMonth = v2FormatThaiMonth_(p);
  const branchLine = 'ศปง.' + b.name + ' (' + branchCode + ')';

  const topicOrder = [
    { key: '01_ส่งพ้นสมาชิกภาพ', num: 1, label: 'ส่งพ้นสมาชิกภาพ' },
    { key: '02_ปรับอัตราดอกเบี้ยผิดนัด', num: 2, label: 'ปรับอัตราดอกเบี้ยผิดนัด' },
    { key: '03_ขอส่งจดหมายเฉพาะราย', num: 3, label: 'ขอส่งจดหมายเฉพาะราย' },
    { key: '04_ติดตามหนี้', num: 4, label: 'ติดตามหนี้' },
    { key: '05_งดหมุนเวียน', num: 5, label: 'งดหมุนเวียน' },
    { key: '06_ขอยกเลิกการผ่อนผัน', num: 6, label: 'ขอยกเลิกการผ่อนผัน' },
    { key: '07_ส่งดำเนินคดี', num: 7, label: 'ส่งดำเนินคดี' },
  ];

  // Single-topic incremental or amended submission
  if (o.mode === 'single' && o.category) {
    const tInfo = topicOrder.filter(function (t) { return t.key === o.category; })[0];
    const tLabel = tInfo ? tInfo.label : o.category;
    const ver = Number(o.version) || 1;
    const isAmend = ver > 1;
    const header = isAmend
      ? 'แจ้งส่งรายงานเพิ่มเติม/แก้ไข · ' + thaiMonth
      : 'แจ้งส่งรายงานประจำเดือน ' + thaiMonth;

    let valueText = 'ส่งไฟล์แล้ว';
    if (o.category === '01_ส่งพ้นสมาชิกภาพ') {
      const total = Number(o.row_count) || 0;
      const c1 = Number(o.count_441) || 0;
      const c2 = Number(o.count_442) || 0;
      if (total > 0) {
        const subParts = [];
        if (c1 > 0) subParts.push('พม. ' + c1);
        if (c2 > 0) subParts.push('พม.+สัญญาอื่น ' + c2);
        valueText = total + ' ราย' + (subParts.length ? ' (' + subParts.join(' / ') + ')' : '');
      } else {
        valueText = 'ส่งไฟล์แล้ว';
      }
    } else if (o.category === '04_ติดตามหนี้') {
      valueText = o.has_z100 ? 'ส่งไฟล์แล้ว (รวม Z100)' : 'ส่งไฟล์แล้ว';
    } else if (Number(o.row_count) > 1) {
      valueText = Number(o.row_count) + ' ราย';
    }

    const verSuffix = isAmend ? ' (ส่งแก้ครั้งที่ ' + ver + ')' : '';
    return [
      header,
      branchLine,
      '',
      '• ' + tLabel + verSuffix + ' : ' + valueText,
      '',
      'ส่งไฟล์เข้าระบบเรียบร้อยแล้วครับ',
    ].join('\n');
  }

  // Full 1–7 monthly checklist for this branch
  const ss = v2GetDb_();
  const logs = v2SheetToObjects_(ss.getSheetByName(V2_CONFIG.SHEETS.LOG))
    .filter(function (r) { return String(r.branch_code) === branchCode && String(r.period) === p; });
  const latestByCat = {};
  logs.forEach(function (r) { latestByCat[r.category] = r; });

  // Count 4.4.1 / 4.4.2 breakdown for latest topic 01 submission if rows exist
  let latest01C1 = 0;
  let latest01C2 = 0;
  if (latestByCat['01_ส่งพ้นสมาชิกภาพ']) {
    const ref01 = latestByCat['01_ส่งพ้นสมาชิกภาพ'].ref_id;
    const rawRows = v2SheetToObjects_(ss.getSheetByName(V2_CONFIG.SHEETS.RAW_01))
      .filter(function (r) { return String(r.ref_id) === String(ref01); });
    rawRows.forEach(function (r) {
      if (String(r.group_code) === '4.4.1') latest01C1++;
      else if (String(r.group_code) === '4.4.2') latest01C2++;
    });
  }

  const lines = topicOrder.map(function (t) {
    const rec = latestByCat[t.key];
    if (!rec) {
      return t.num + '. ' + t.label + ' : ไม่มี';
    }
    if (t.key === '01_ส่งพ้นสมาชิกภาพ') {
      const total = latest01C1 + latest01C2;
      if (total > 0) {
        const sub = [];
        if (latest01C1 > 0) sub.push('พม. ' + latest01C1);
        if (latest01C2 > 0) sub.push('พม.+สัญญาอื่น ' + latest01C2);
        return t.num + '. ' + t.label + ' : ' + total + ' ราย (' + sub.join(' / ') + ')';
      }
      return t.num + '. ' + t.label + ' : ส่งไฟล์แล้ว';
    }
    if (t.key === '04_ติดตามหนี้') {
      return t.num + '. ' + t.label + ' : ส่งไฟล์แล้ว' + (rec.has_z100 ? ' (รวม Z100)' : '');
    }
    const cnt = Number(rec.row_count) || 0;
    return t.num + '. ' + t.label + ' : ' + (cnt > 1 ? cnt + ' ราย' : 'ส่งไฟล์แล้ว');
  });

  return [
    'แจ้งส่งรายงานประจำเดือน ' + thaiMonth,
    branchLine,
    '',
    lines.join('\n'),
    '',
    'ส่งไฟล์เข้าระบบเรียบร้อยแล้วครับ',
  ].join('\n');
}

// -------------------- TEMPLATE XLSX GENERATOR --------------------

function v2CreateExitTemplateXlsx_(folder, fileName, cleanRows) {
  const tmpSs = SpreadsheetApp.create('_TMP_' + fileName.replace('.xlsx', ''));
  try {
    const s1 = tmpSs.getSheets()[0];
    s1.setName('1_พม.อย่างเดียว');
    const s2 = tmpSs.insertSheet('2_พม.+สัญญาอื่น');
    v2WriteExitSheet_(s1, cleanRows.filter(function (r) { return r.group_code === '4.4.1'; }));
    v2WriteExitSheet_(s2, cleanRows.filter(function (r) { return r.group_code === '4.4.2'; }));
    SpreadsheetApp.flush();

    const exportUrl = 'https://docs.google.com/spreadsheets/d/' + tmpSs.getId() + '/export?format=xlsx';
    const resp = UrlFetchApp.fetch(exportUrl, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() !== 200) throw new Error('XLSX_EXPORT_FAILED_' + resp.getResponseCode());
    return folder.createFile(resp.getBlob().setName(fileName));
  } finally {
    DriveApp.getFileById(tmpSs.getId()).setTrashed(true);
  }
}

function v2WriteExitSheet_(sheet, rows) {
  sheet.getRange(1, 1, 1, V2_CONFIG.EXIT_HEADERS_A_TO_M.length).setValues([V2_CONFIG.EXIT_HEADERS_A_TO_M]);
  sheet.getRange(1, 1, 1, 13).setFontWeight('bold').setBackground('#e6ece4');
  sheet.getRange('B:B').setNumberFormat('@');
  sheet.getRange('E:E').setNumberFormat('@');
  sheet.getRange('L:L').setNumberFormat('@');
  if (!rows.length) return;
  const values = rows.map(function (r, idx) {
    return [idx + 1, r.mem_id, r.member_name, r.role, r.contract_no, '', '', '', '', '', '', r.branch_short, ''];
  });
  sheet.getRange(2, 1, values.length, 13).setValues(values);
}

// -------------------- OPTIONAL ZERO-PII EMAILS --------------------

function v2SendZeroPiiReceiptEmail_(branch, period, category, refId, version, count, hasZ100, status) {
  if (!V2_CONFIG.SEND_OPTIONAL_EMAIL) return false;
  try {
    const subject = '[CRD-ศปง.]' + V2_CONFIG.PORTAL_TAG + '[' + branch.shortCode + ' ' + branch.name + '][รอบ ' + period + '] (' + category + ') V' + version + ' [Ref: ' + refId + ']';
    const body = [
      'ใบยืนยันการส่งรายงานประจำเดือน',
      'Ref ID: ' + refId,
      'สาขา: ' + branch.shortCode + ' ' + branch.name,
      'รอบรายงาน: ' + period,
      'หมวดงาน: ' + category + (hasZ100 ? ' (+Z100)' : ''),
      'เวอร์ชัน: V' + version,
      'จำนวนรายการ/ไฟล์: ' + count,
      'สถานะ: ' + status,
      'หมายเหตุ: บันทึกเข้าคิวระบบแล้ว (อีเมลนี้ใช้เป็นหลักฐานเท่านั้น ไม่ต้องดึงซ้ำ)',
    ].join('\n');
    MailApp.sendEmail({ to: branch.email, cc: V2_CONFIG.HQ_RECEIPT_EMAIL, subject: subject, body: body });
    return true;
  } catch (err) {
    return false;
  }
}

function v2SendZeroPiiCheckResultEmail_(branch, period, refId, matchCount, mismatchCount, missingCount, newStatus) {
  if (!V2_CONFIG.SEND_OPTIONAL_EMAIL) return false;
  try {
    const subject = '[CRD-ศปง.]' + V2_CONFIG.PORTAL_TAG + '[ผลตรวจฐานสด][' + branch.shortCode + ' ' + branch.name + '][รอบ ' + period + '] [Ref: ' + refId + ']';
    const body = [
      'แจ้งผลตรวจสอบข้อมูลเทียบฐานสด CMS-2',
      'Ref ID: ' + refId,
      'รอบรายงาน: ' + period,
      'ตรงฐานสด: ' + matchCount + ' รายการ',
      'ไม่ตรงฐาน (กรุณารับทราบ/ส่งแก้): ' + mismatchCount + ' รายการ',
      'ไม่พบในฐาน/ผิดกติกา: ' + missingCount + ' รายการ',
      'สถานะล่าสุด: ' + newStatus,
    ].join('\n');
    MailApp.sendEmail({ to: branch.email, cc: V2_CONFIG.HQ_RECEIPT_EMAIL, subject: subject, body: body });
    return true;
  } catch (err) {
    return false;
  }
}

// -------------------- HELPERS --------------------

function v2GetDb_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('QUEUE_V2_SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const created = SpreadsheetApp.create('CRD_Queue_v2_DB_Test');
  props.setProperty('QUEUE_V2_SPREADSHEET_ID', created.getId());
  return created;
}

function v2GetOrCreateRootFolder_() {
  const props = PropertiesService.getScriptProperties();
  const fid = props.getProperty('QUEUE_V2_ROOT_FOLDER_ID');
  if (fid) {
    try { return DriveApp.getFolderById(fid); } catch (e) {}
  }
  const it = DriveApp.getFoldersByName(V2_CONFIG.ROOT_FOLDER_NAME);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(V2_CONFIG.ROOT_FOLDER_NAME);
  props.setProperty('QUEUE_V2_ROOT_FOLDER_ID', folder.getId());
  return folder;
}

function v2GetCategoryFolder_(period, category, branchFolderName) {
  const root = v2GetOrCreateRootFolder_();
  return v2GetOrCreateChild_(v2GetOrCreateChild_(v2GetOrCreateChild_(root, period), category), branchFolderName);
}

function v2GetOrCreateChild_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function v2EnsureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  return sh;
}

function v2NextVersion_(ss, period, branchCode, category) {
  return v2SheetToObjects_(ss.getSheetByName(V2_CONFIG.SHEETS.LOG)).filter(function (r) {
    return String(r.period) === period && String(r.branch_code) === branchCode && r.category === category;
  }).length + 1;
}

function v2GenerateRefId_(branchCode, period, catCode, version) {
  return 'Q2-' + branchCode + '-' + period.replace('-', '') + '-' + catCode + '-V' + version + '-' + Utilities.getUuid().substring(0, 4).toUpperCase();
}

function v2ValidatePeriod_(period) {
  const p = String(period || '').trim();
  if (!/^\d{4}-\d{2}$/.test(p)) throw new Error('INVALID_PERIOD_FORMAT_EXPECTED_YYYY-MM');
  return p;
}

function v2CurrentPeriod_() {
  const d = new Date();
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
}

function v2AssertCms2Token_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('CMS2_SYNC_TOKEN');
  if (!expected) throw new Error('CMS2_SYNC_TOKEN_NOT_CONFIGURED');
  if (String(token || '') !== expected) throw new Error('UNAUTHORIZED_CMS2_TOKEN');
}

function v2SheetToObjects_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  return data.slice(1).map(function (row) { return v2RowToObject_(headers, row); });
}

function v2RowToObject_(headers, row) {
  const obj = {};
  headers.forEach(function (h, i) { obj[h] = row[i]; });
  return obj;
}

function v2FindRowIndexByRefId_(sheet, refId) {
  if (!sheet || sheet.getLastRow() < 2) return -1;
  const col = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < col.length; i++) {
    if (String(col[i][0]) === refId) return i + 2;
  }
  return -1;
}

function v2UpdateLogFields_(sheet, rowIdx, headers, updates) {
  Object.keys(updates).forEach(function (key) {
    const colIdx = headers.indexOf(key);
    if (colIdx >= 0) sheet.getRange(rowIdx, colIdx + 1).setValue(updates[key]);
  });
}

function v2JsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}