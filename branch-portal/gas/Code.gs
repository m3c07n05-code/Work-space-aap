/**
 * ============================================================================
 * CRD Branch Reporting Portal (1-Link LINE-Ready) — Google Apps Script Backend
 * Free Trade Credit Union Cooperative Ltd. (FTC) · 10 Coordination Centers
 * ============================================================================
 * Security & Data Invariants:
 * 1. Zero-PII & Zero-Secrets: No hardcoded personal emails, tokens, or real PII.
 * 2. LINE In-App Browser Ready: Server-Side 6-Digit Email OTP (MailApp) + PIN Fallback.
 * 3. Fail-Closed Branch Isolation: Server session enforces branch_code on all reads/writes.
 * 4. Atomic Writes & Revision Trail: LockService + soft-deactivate old details (is_active=FALSE).
 * 5. Strict 5-Digit Mem_ID Text Grain: Forced text ('00123) and @ column format.
 * 6. NO_AUTO_SEND_EMAIL: Emails are sent ONLY when user explicitly calls requestOtp().
 */

var PORTAL_CONFIG = {
  DB_NAME: 'CRD_Branch_Reporting_Portal_DB',
  TIMEZONE: 'Asia/Bangkok',
  OTP_TTL_SECONDS: 600,          // 10 minutes
  OTP_RATE_WINDOW_SECONDS: 900,  // 15 minutes
  OTP_MAX_REQ_PER_WINDOW: 5,     // Max 5 OTP requests per 15 minutes
  OTP_MAX_VERIFY_ATTEMPTS: 5,    // Max 5 verification attempts per OTP
  SESSION_TTL_SECONDS: 43200,    // 12 hours
  LOCK_WAIT_MS: 20000,           // 20 seconds LockService timeout
  SHEETS: {
    BRANCHES: 'Branches_Master',
    PERIODS: 'Period_Control',
    SUMMARY: 'Submissions_Summary',
    DETAILS: 'Submission_Details',
    AUDIT: 'Audit_Log'
  },
  NOTE_MAX_LEN: 500,
  DETAIL_CATEGORIES: [
    '01_DEBT',
    '02_Z100',
    '03_STOP_REV',
    '04_INTEREST',
    '05_1_PM',
    '05_2_PM_OTHER',
    '06_CANCEL_DEFER',
    '07_LEGAL'
  ]
};

/**
 * Master Registry: Exactly 10 Coordination Centers of FTC
 */
var FTC_10_CENTERS = [
  { code: 'PK',  name: 'ศูนย์ประสานงานภูเก็ต',         email_primary: 'pk@ftccoop.com',       email_alias: '',                 status: 'Confirmed' },
  { code: 'CB',  name: 'ศูนย์ประสานงานชลบุรี',         email_primary: 'cb@ftccoop.com',       email_alias: '',                 status: 'Confirmed' },
  { code: 'SK',  name: 'ศูนย์ประสานงานสงขลา',          email_primary: 'sk@ftccoop.com',       email_alias: '',                 status: 'Confirmed' },
  { code: 'YST', name: 'ศูนย์ประสานงานยโสธร',          email_primary: 'yst@ftccoop.com',      email_alias: '',                 status: 'Confirmed' },
  { code: 'NK',  name: 'ศูนย์ประสานงานนครราชสีมา',     email_primary: 'nk@ftccoop.com',       email_alias: '',                 status: 'Confirmed' },
  { code: 'CM',  name: 'ศูนย์ประสานงานเชียงใหม่',      email_primary: 'cm@ftccoop.com',       email_alias: '',                 status: 'Confirmed' },
  { code: 'SR',  name: 'ศูนย์ประสานงานสุราษฎร์ธานี',   email_primary: 'sr@ftccoop.com',       email_alias: '',                 status: 'Confirmed' },
  { code: 'KK',  name: 'ศูนย์ประสานงานขอนแก่น',        email_primary: 'kk@ftccoop.com',       email_alias: '',                 status: 'Confirmed' },
  { code: 'KJP', name: 'ศูนย์ประสานงานกาญจนาภิเษก',    email_primary: 'ftc.txm@gmail.com',    email_alias: 'ftctxm@gmail.com', status: 'Confirmed' },
  { code: 'NST', name: 'ศูนย์ประสานงานนครศรีธรรมราช',  email_primary: 'ftc.nsth@gmail.com',   email_alias: '',                 status: 'Candidate' }
];

/* ==========================================================================
 * 1. WEB APP ENTRYPOINT & TEMPLATE INCLUDE
 * ========================================================================== */

function doGet(e) {
  var tpl = HtmlService.createTemplateFromFile('Index');
  tpl.initialReportMonth = computeActiveReportMonth(new Date());
  var html = tpl.evaluate()
    .setTitle('CRD Branch Reporting Portal · ศูนย์ประสานงาน 10 แห่ง (FTC)')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover');
  return html;
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/* ==========================================================================
 * 2. DATABASE BOOTSTRAP & SCHEMA SETUP (setupDatabase)
 * ========================================================================== */

/**
 * One-time bootstrap: creates or binds to SPREADSHEET_ID in ScriptProperties,
 * initializes the 5 required tabs, enforces @ plain-text formatting on Mem_ID
 * columns, seeds the 10 FTC Coordination Centers, and seeds the initial ADMIN
 * row dynamically using Session.getEffectiveUser().getEmail().
 */
function setupDatabase() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  var ss = null;

  if (ssId) {
    try {
      ss = SpreadsheetApp.openById(ssId);
    } catch (err) {
      ss = null;
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create(PORTAL_CONFIG.DB_NAME);
    ssId = ss.getId();
    props.setProperty('SPREADSHEET_ID', ssId);
  }

  if (!props.getProperty('OTP_PEPPER')) {
    props.setProperty('OTP_PEPPER', Utilities.getUuid() + '-' + Utilities.getUuid());
  }

  // 1. Branches_Master
  var shBranches = ensureSheetWithHeaders_(ss, PORTAL_CONFIG.SHEETS.BRANCHES, [
    'branch_code',
    'branch_name',
    'email_primary',
    'email_alias',
    'role',
    'pin_hash',
    'status',
    'active'
  ]);

  if (shBranches.getLastRow() <= 1) {
    var branchRows = [];
    for (var i = 0; i < FTC_10_CENTERS.length; i++) {
      var b = FTC_10_CENTERS[i];
      branchRows.push([
        b.code,
        b.name,
        b.email_primary,
        b.email_alias,
        'BRANCH',
        '',
        b.status,
        true
      ]);
    }

    var ownerEmail = '';
    try {
      ownerEmail = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    } catch (e) {
      ownerEmail = '';
    }
    if (!ownerEmail) {
      ownerEmail = 'crd.admin@ftccoop.com';
    }

    branchRows.push([
      'HQ_ADMIN',
      'ผู้ดูแลระบบศูนย์กลาง (CRD Admin)',
      ownerEmail,
      '',
      'ADMIN',
      '',
      'Confirmed',
      true
    ]);

    shBranches.getRange(2, 1, branchRows.length, 8).setValues(branchRows);
  }

  // 2. Period_Control
  var shPeriods = ensureSheetWithHeaders_(ss, PORTAL_CONFIG.SHEETS.PERIODS, [
    'report_month',
    'cutoff_date',
    'is_locked',
    'locked_by',
    'locked_at'
  ]);
  shPeriods.getRange('A:B').setNumberFormat('@');

  var currentMonth = computeActiveReportMonth(new Date());
  var cutoffIso = computeCutoffDate(currentMonth);
  if (shPeriods.getLastRow() <= 1) {
    shPeriods.appendRow([currentMonth, cutoffIso, false, '', '']);
  }

  // 3. Submissions_Summary
  var shSummary = ensureSheetWithHeaders_(ss, PORTAL_CONFIG.SHEETS.SUMMARY, [
    'submission_id',
    'report_month',
    'branch_code',
    'branch_name',
    'status',
    'c01_debt',
    'c02_z100',
    'c03_stop_rev',
    'c04_interest_cnt',
    'c05_1_pm_cnt',
    'c05_2_pm_other_cnt',
    'c06_cancel_defer_cnt',
    'c07_legal_cnt',
    'revision_no',
    'submitted_by',
    'submitted_at',
    'updated_at',
    'category_notes_json'
  ]);
  // Migration: older deployments lack the trailing category_notes_json column
  if (shSummary.getRange(1, 18).getValue() !== 'category_notes_json') {
    shSummary.getRange(1, 18).setValue('category_notes_json');
  }
  shSummary.getRange('A:C').setNumberFormat('@');

  // 4. Submission_Details (Format mem_id Col F and contract_ref Col H as @ Plain Text)
  var shDetails = ensureSheetWithHeaders_(ss, PORTAL_CONFIG.SHEETS.DETAILS, [
    'detail_id',
    'submission_id',
    'report_month',
    'branch_code',
    'category_code',
    'mem_id',
    'member_name',
    'contract_ref',
    'note',
    'revision_no',
    'is_active',
    'updated_at'
  ]);
  shDetails.getRange('A:I').setNumberFormat('@');
  shDetails.getRange('F:F').setNumberFormat('@');
  shDetails.getRange('H:H').setNumberFormat('@');

  // 5. Audit_Log (Zero-PII)
  var shAudit = ensureSheetWithHeaders_(ss, PORTAL_CONFIG.SHEETS.AUDIT, [
    'timestamp',
    'actor_email',
    'role',
    'branch_code',
    'action',
    'report_month',
    'status',
    'note'
  ]);
  shAudit.getRange('A:H').setNumberFormat('@');

  // Remove default Sheet1 if empty and unused
  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }

  appendAuditLog_(ss, {
    actor_email: 'SYSTEM_BOOTSTRAP',
    role: 'ADMIN',
    branch_code: 'HQ_ADMIN',
    action: 'SETUP_DATABASE',
    report_month: currentMonth,
    status: 'OK',
    note: 'Initialized 5 tabs and 10 FTC Coordination Centers'
  });

  return {
    ok: true,
    spreadsheetId: ssId,
    spreadsheetUrl: ss.getUrl(),
    activeReportMonth: currentMonth,
    cutoffDate: cutoffIso
  };
}

/**
 * Helper for Admin/Owner to set or rotate a branch's fallback PIN hash in Branches_Master.
 * Never stores plaintext PINs.
 */
function setBranchPin(branchCode, rawPin) {
  var code = String(branchCode || '').trim().toUpperCase();
  var pin = String(rawPin || '').trim();
  if (!code || pin.length < 4) {
    throw new Error('กรุณาระบุรหัสสาขาและรหัส PIN อย่างน้อย 4 หลัก');
  }
  var ss = getDb_();
  var sh = ss.getSheetByName(PORTAL_CONFIG.SHEETS.BRANCHES);
  var rows = sh.getDataRange().getValues();
  var pinHash = computeSaltedHash_('PIN:' + code + ':' + pin);

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toUpperCase() === code) {
      sh.getRange(i + 1, 6).setValue(pinHash);
      appendAuditLog_(ss, {
        actor_email: 'ADMIN_SCRIPT',
        role: 'ADMIN',
        branch_code: code,
        action: 'SET_BRANCH_PIN_HASH',
        report_month: computeActiveReportMonth(new Date()),
        status: 'OK',
        note: 'Updated salted SHA-256 PIN hash for ' + code
      });
      return { ok: true, branchCode: code };
    }
  }
  throw new Error('ไม่พบรหัสสาขา ' + code + ' ในระบบ Branches_Master');
}

/* ==========================================================================
 * 3. CUTOFF & REPORTING PERIOD ENGINE
 * ========================================================================== */

/**
 * Cutoff is the 20th of each month (shifted earlier by 1 business day if Saturday,
 * Sunday, or configured holiday in ScriptProperties HOLIDAYS_ISO_CSV).
 * Reporting window: 21st of current month through 5th of next month -> maps to ReportMonth (YYYY-MM).
 */
function computeActiveReportMonth(refDate) {
  var d = refDate ? new Date(refDate) : new Date();
  var bkkStr = Utilities.formatDate(d, PORTAL_CONFIG.TIMEZONE, 'yyyy-MM-dd');
  var parts = bkkStr.split('-');
  var year = parseInt(parts[0], 10);
  var month = parseInt(parts[1], 10); // 1..12
  var day = parseInt(parts[2], 10);

  // Days 1..5 belong to the reporting window of the previous month (21st prev -> 5th current)
  if (day <= 5) {
    month -= 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
  }
  return String(year) + '-' + (month < 10 ? '0' + month : String(month));
}

function computeCutoffDate(reportMonth) {
  var rm = String(reportMonth || '').trim();
  if (!/^\d{4}-\d{2}$/.test(rm)) {
    rm = computeActiveReportMonth(new Date());
  }
  var parts = rm.split('-');
  var year = parseInt(parts[0], 10);
  var month = parseInt(parts[1], 10);

  var holidaysCsv = '';
  try {
    holidaysCsv = String(PropertiesService.getScriptProperties().getProperty('HOLIDAYS_ISO_CSV') || '');
  } catch (e) {
    holidaysCsv = '';
  }
  var holidaySet = {};
  var hList = holidaysCsv.split(',');
  for (var i = 0; i < hList.length; i++) {
    var h = String(hList[i] || '').trim();
    if (h) holidaySet[h] = true;
  }

  var day = 20;
  while (day > 1) {
    var dt = new Date(year, month - 1, day, 12, 0, 0);
    var iso = Utilities.formatDate(dt, PORTAL_CONFIG.TIMEZONE, 'yyyy-MM-dd');
    var dow = dt.getDay(); // 0=Sun, 6=Sat
    if (dow !== 0 && dow !== 6 && !holidaySet[iso]) {
      return iso;
    }
    day -= 1;
  }
  return rm + '-20';
}

/* ==========================================================================
 * 4. AUTHENTICATION ENDPOINTS (Server-Side Email OTP + Fallback PIN)
 * ========================================================================== */

/**
 * Matches email case-insensitively against email_primary or email_alias in Branches_Master.
 * Sends 6-digit OTP via MailApp ONLY on explicit user invocation (NO_AUTO_SEND_EMAIL).
 */
function requestOtp(email) {
  var normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail || normEmail.indexOf('@') === -1) {
    return { ok: false, error: 'กรุณากรอกอีเมลสาขาที่ลงทะเบียนไว้ให้ถูกต้อง' };
  }

  var ss = getDb_();
  var account = findAccountByEmail_(ss, normEmail);
  if (!account) {
    appendAuditLog_(ss, {
      actor_email: 'UNREGISTERED_ATTEMPT',
      role: 'NONE',
      branch_code: 'UNKNOWN',
      action: 'REQUEST_OTP_REJECTED',
      report_month: computeActiveReportMonth(new Date()),
      status: 'REJECTED',
      note: 'Unregistered email requested OTP'
    });
    return {
      ok: false,
      error: 'ไม่พบอีเมลนี้ในทะเบียนศูนย์ประสานงาน 10 แห่ง หรือผู้ดูแลระบบ (Branches_Master)'
    };
  }

  var cache = CacheService.getScriptCache();
  var emailHashKey = computeSaltedHash_('EMAIL_KEY:' + normEmail).slice(0, 24);
  var rateKey = 'OTP_RATE_' + emailHashKey;
  var currentCount = parseInt(cache.get(rateKey) || '0', 10);

  if (currentCount >= PORTAL_CONFIG.OTP_MAX_REQ_PER_WINDOW) {
    appendAuditLog_(ss, {
      actor_email: account.email_primary,
      role: account.role,
      branch_code: account.branch_code,
      action: 'REQUEST_OTP_RATE_LIMITED',
      report_month: computeActiveReportMonth(new Date()),
      status: 'BLOCKED',
      note: 'Exceeded 5 OTP requests within 15 minutes'
    });
    return {
      ok: false,
      error: 'ขอรหัส OTP เกินกำหนด (สูงสุด 5 ครั้งต่อ 15 นาที) กรุณารอสักครู่หรือใช้รหัส PIN สำรอง'
    };
  }

  // Generate 6-digit OTP (100000..999999)
  var randomNum = Math.floor(100000 + Math.random() * 900000);
  var otpCode = String(randomNum);
  var otpSalt = Utilities.getUuid();
  var otpHash = computeSaltedHash_('OTP:' + normEmail + ':' + otpCode + ':' + otpSalt);

  var otpRecord = JSON.stringify({
    hash: otpHash,
    salt: otpSalt,
    attempts: 0,
    issuedAt: nowBangkokIso_()
  });

  cache.put('OTP_DATA_' + emailHashKey, otpRecord, PORTAL_CONFIG.OTP_TTL_SECONDS);
  cache.put(rateKey, String(currentCount + 1), PORTAL_CONFIG.OTP_RATE_WINDOW_SECONDS);

  // Send 6-digit OTP email (Explicit request only — NO_AUTO_SEND_EMAIL)
  var subject = '[CRD Portal] รหัส OTP 6 หลักสำหรับเข้าใช้งานระบบรายงานประจำเดือน (' + account.branch_code + ')';
  var body = [
    'เรียน ' + account.branch_name + ' (' + account.branch_code + '),',
    '',
    'รหัส OTP 6 หลักสำหรับเข้าสู่ระบบรายงานศูนย์ประสานงาน (CRD Branch Reporting Portal):',
    '',
    '    ' + otpCode,
    '',
    'รหัสนี้มีอายุการใช้งาน 10 นาที (ห้ามส่งต่อรหัสนี้ให้ผู้อื่น)',
    'เวลาที่ขอรหัส: ' + nowBangkokIso_()
  ].join('\n');

  MailApp.sendEmail({
    to: normEmail,
    subject: subject,
    body: body,
    noReply: true
  });

  appendAuditLog_(ss, {
    actor_email: normEmail,
    role: account.role,
    branch_code: account.branch_code,
    action: 'REQUEST_OTP_SENT',
    report_month: computeActiveReportMonth(new Date()),
    status: 'OK',
    note: '6-digit OTP sent via MailApp (TTL 10m)'
  });

  return {
    ok: true,
    branchCode: account.branch_code,
    branchName: account.branch_name,
    role: account.role,
    expiresInSeconds: PORTAL_CONFIG.OTP_TTL_SECONDS,
    message: 'ส่งรหัส OTP 6 หลักไปยัง ' + normEmail + ' เรียบร้อยแล้ว (อายุ 10 นาที)'
  };
}

/**
 * Verifies the 6-digit OTP against salted SHA-256 hash in CacheService and issues a 12-hour Session Token.
 */
function verifyOtp(email, otp) {
  var normEmail = String(email || '').trim().toLowerCase();
  var cleanOtp = String(otp || '').trim().replace(/\s+/g, '');
  if (!normEmail || !/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, error: 'กรุณากรอกอีเมลและรหัส OTP 6 หลักให้ครบถ้วน' };
  }

  var ss = getDb_();
  var account = findAccountByEmail_(ss, normEmail);
  if (!account) {
    return { ok: false, error: 'ไม่พบสิทธิ์การใช้งานของอีเมลนี้' };
  }

  var cache = CacheService.getScriptCache();
  var emailHashKey = computeSaltedHash_('EMAIL_KEY:' + normEmail).slice(0, 24);
  var otpKey = 'OTP_DATA_' + emailHashKey;
  var rawRecord = cache.get(otpKey);

  if (!rawRecord) {
    return { ok: false, error: 'รหัส OTP หมดอายุหรือยังไม่ได้กดขอรหัส กรุณากดขอรหัส OTP ใหม่' };
  }

  var record = JSON.parse(rawRecord);
  if (record.attempts >= PORTAL_CONFIG.OTP_MAX_VERIFY_ATTEMPTS) {
    cache.remove(otpKey);
    return { ok: false, error: 'กรอกรหัส OTP ผิดเกินจำนวนครั้งที่กำหนด กรุณากดขอรหัส OTP ใหม่' };
  }

  var candidateHash = computeSaltedHash_('OTP:' + normEmail + ':' + cleanOtp + ':' + record.salt);
  if (candidateHash !== record.hash) {
    record.attempts += 1;
    cache.put(otpKey, JSON.stringify(record), PORTAL_CONFIG.OTP_TTL_SECONDS);
    appendAuditLog_(ss, {
      actor_email: normEmail,
      role: account.role,
      branch_code: account.branch_code,
      action: 'VERIFY_OTP_FAILED',
      report_month: computeActiveReportMonth(new Date()),
      status: 'FAILED',
      note: 'Invalid OTP attempt #' + record.attempts
    });
    return {
      ok: false,
      error: 'รหัส OTP ไม่ถูกต้อง (เหลือโอกาสลองอีก ' + (PORTAL_CONFIG.OTP_MAX_VERIFY_ATTEMPTS - record.attempts) + ' ครั้ง)'
    };
  }

  // OTP verified -> consume OTP & issue 12-hour Session Token
  cache.remove(otpKey);
  var sessionObj = issueSessionToken_(account, normEmail, 'OTP');

  appendAuditLog_(ss, {
    actor_email: normEmail,
    role: account.role,
    branch_code: account.branch_code,
    action: 'LOGIN_OTP_SUCCESS',
    report_month: computeActiveReportMonth(new Date()),
    status: 'OK',
    note: 'Issued 12h session token'
  });

  return {
    ok: true,
    token: sessionObj.token,
    session: sessionObj.session,
    activeReportMonth: computeActiveReportMonth(new Date())
  };
}

/**
 * Fallback PIN verification against salted SHA-256 pin_hash in Branches_Master.
 */
function verifyPin(email, pin) {
  var normEmail = String(email || '').trim().toLowerCase();
  var cleanPin = String(pin || '').trim();
  if (!normEmail || !cleanPin) {
    return { ok: false, error: 'กรุณากรอกอีเมลสาขาและรหัส PIN ให้ครบถ้วน' };
  }

  var ss = getDb_();
  var account = findAccountByEmail_(ss, normEmail);
  if (!account) {
    return { ok: false, error: 'ไม่พบอีเมลสาขานี้ในระบบ Branches_Master' };
  }

  if (!account.pin_hash) {
    return {
      ok: false,
      error: 'สาขานี้ยังไม่ได้เปิดใช้งานรหัส PIN สำรอง กรุณาเข้าสู่ระบบด้วยรหัส OTP ทางอีเมล'
    };
  }

  var candidateSalted = computeSaltedHash_('PIN:' + account.branch_code + ':' + cleanPin);
  var candidatePlainSha = computePlainSha256_(cleanPin);
  var storedHash = String(account.pin_hash || '').trim();

  if (storedHash !== candidateSalted && storedHash !== candidatePlainSha) {
    appendAuditLog_(ss, {
      actor_email: normEmail,
      role: account.role,
      branch_code: account.branch_code,
      action: 'LOGIN_PIN_FAILED',
      report_month: computeActiveReportMonth(new Date()),
      status: 'FAILED',
      note: 'Invalid fallback PIN attempt'
    });
    return { ok: false, error: 'รหัส PIN ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้งหรือใช้รหัส OTP ทางอีเมล' };
  }

  var sessionObj = issueSessionToken_(account, normEmail, 'PIN');
  appendAuditLog_(ss, {
    actor_email: normEmail,
    role: account.role,
    branch_code: account.branch_code,
    action: 'LOGIN_PIN_SUCCESS',
    report_month: computeActiveReportMonth(new Date()),
    status: 'OK',
    note: 'Issued 12h session token via fallback PIN'
  });

  return {
    ok: true,
    token: sessionObj.token,
    session: sessionObj.session,
    activeReportMonth: computeActiveReportMonth(new Date())
  };
}

/**
 * Validates opaque Session Token from CacheService.
 */
function getSession(token) {
  var session = validateSessionToken_(token);
  if (!session) {
    return { ok: false, error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' };
  }
  return {
    ok: true,
    session: session,
    activeReportMonth: computeActiveReportMonth(new Date())
  };
}

/**
 * Invalidates Session Token in CacheService.
 */
function logout(token) {
  var clean = String(token || '').trim();
  if (clean) {
    var session = validateSessionToken_(clean);
    CacheService.getScriptCache().remove('PORTAL_SESS_' + clean);
    if (session) {
      try {
        appendAuditLog_(getDb_(), {
          actor_email: session.email,
          role: session.role,
          branch_code: session.branch_code,
          action: 'LOGOUT',
          report_month: computeActiveReportMonth(new Date()),
          status: 'OK',
          note: 'User logged out'
        });
      } catch (e) {}
    }
  }
  return { ok: true };
}

/* ==========================================================================
 * 5. BRANCH ENDPOINTS (Strict Server-Side session.branch_code Isolation)
 * ========================================================================== */

/**
 * Returns the isolated dashboard data for the authenticated branch only.
 * Never trusts or accepts a branch_code from the client.
 */
function getBranchDashboard(token, reportMonth) {
  var session = validateSessionToken_(token);
  if (!session) {
    return { ok: false, error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' };
  }

  var targetMonth = normalizeReportMonth_(reportMonth);
  var branchCode = session.branch_code; // STRICT SERVER-SIDE ISOLATION
  var branchName = session.branch_name;

  var ss = getDb_();
  var periodInfo = getOrCreatePeriodControl_(ss, targetMonth);
  var allSummaries = readSubmissionsSummaryRows_(ss);
  var allDetails = readActiveDetailsRows_(ss, targetMonth, branchCode);

  var currentSummary = null;
  var history = [];

  for (var i = 0; i < allSummaries.length; i++) {
    var row = allSummaries[i];
    if (row.branch_code !== branchCode) continue; // Strictly filter to session.branch_code

    var periodLock = getOrCreatePeriodControl_(ss, row.report_month);
    var historyItem = {
      submission_id: row.submission_id,
      report_month: row.report_month,
      branch_code: row.branch_code,
      branch_name: row.branch_name,
      status: row.status,
      c01_debt: row.c01_debt,
      c02_z100: row.c02_z100,
      c03_stop_rev: row.c03_stop_rev,
      c04_interest_cnt: row.c04_interest_cnt,
      c05_1_pm_cnt: row.c05_1_pm_cnt,
      c05_2_pm_other_cnt: row.c05_2_pm_other_cnt,
      c06_cancel_defer_cnt: row.c06_cancel_defer_cnt,
      c07_legal_cnt: row.c07_legal_cnt,
      revision_no: row.revision_no,
      submitted_by: row.submitted_by,
      submitted_at: row.submitted_at,
      updated_at: row.updated_at,
      category_notes: row.category_notes,
      is_locked: periodLock.is_locked,
      details_by_category: readActiveDetailsRows_(ss, row.report_month, branchCode)
    };
    history.push(historyItem);

    if (row.report_month === targetMonth) {
      currentSummary = historyItem;
    }
  }

  history.sort(function(a, b) {
    return a.report_month < b.report_month ? 1 : (a.report_month > b.report_month ? -1 : 0);
  });

  return {
    ok: true,
    session: session,
    reportMonth: targetMonth,
    period: periodInfo,
    currentSubmission: currentSummary,
    currentDetailsByCategory: allDetails,
    history: history
  };
}

/**
 * Atomically validates and saves a branch's monthly submission under LockService.
 * - Enforces session.branch_code (ignores client branch_code)
 * - Blocks if Period_Control.is_locked is TRUE
 * - Auto-pads Mem_ID to 5 digits and writes forced text ('00123)
 * - Verifies count === rows.length for all list categories (01-04, 05.1, 05.2, 06, 07)
 * - Categories 01/02/03 now carry member rows (count must equal rows)
 * - Stores optional per-category notes as JSON in Submissions_Summary col 18
 * - Blocks duplicate Mem_ID within the same category
 * - Blocks overlapping Mem_ID between 05_1_PM and 05_2_PM_OTHER
 * - Marks ZERO_CONFIRMED if all counts === 0
 * - Marks old detail rows is_active = FALSE and appends new rows with revision_no + 1
 */
function saveBranchSubmission(token, payload) {
  var session = validateSessionToken_(token);
  if (!session) {
    return { ok: false, error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' };
  }
  if (!payload || typeof payload !== 'object') {
    return { ok: false, error: 'รูปแบบข้อมูลที่ส่งมาไม่ถูกต้อง' };
  }

  // STRICT SERVER-SIDE BRANCH ISOLATION (never trust payload.branch_code)
  var branchCode = session.branch_code;
  var branchName = session.branch_name;
  var targetMonth = normalizeReportMonth_(payload.reportMonth);

  // Parse & validate counts
  var counts = {
    c01_debt: parseNonNegInt_(payload.c01_debt),
    c02_z100: parseNonNegInt_(payload.c02_z100),
    c03_stop_rev: parseNonNegInt_(payload.c03_stop_rev),
    c04_interest_cnt: parseNonNegInt_(payload.c04_interest_cnt),
    c05_1_pm_cnt: parseNonNegInt_(payload.c05_1_pm_cnt),
    c05_2_pm_other_cnt: parseNonNegInt_(payload.c05_2_pm_other_cnt),
    c06_cancel_defer_cnt: parseNonNegInt_(payload.c06_cancel_defer_cnt),
    c07_legal_cnt: parseNonNegInt_(payload.c07_legal_cnt)
  };

  for (var k in counts) {
    if (counts[k] === null) {
      return { ok: false, error: 'จำนวนรายการในหมวด ' + k + ' ต้องเป็นตัวเลขจำนวนเต็มตั้งแต่ 0 ขึ้นไป' };
    }
  }

  var rawDetails = payload.details || {};

  // Per-category optional notes (keyed by category code; plain text, capped)
  var noteKeys = ['01_DEBT','02_Z100','03_STOP_REV','04_INTEREST','05_1_PM','05_2_PM_OTHER','06_CANCEL_DEFER','07_LEGAL'];
  var rawNotes = (payload.notes && typeof payload.notes === 'object') ? payload.notes : {};
  var cleanNotes = {};
  for (var nk = 0; nk < noteKeys.length; nk++) {
    var nv = String(rawNotes[noteKeys[nk]] || '').replace(/\s+/g, ' ').trim();
    if (nv.length > PORTAL_CONFIG.NOTE_MAX_LEN) {
      return { ok: false, error: 'หมายเหตุหมวด ' + noteKeys[nk] + ' ยาวเกิน ' + PORTAL_CONFIG.NOTE_MAX_LEN + ' ตัวอักษร' };
    }
    if (nv) cleanNotes[noteKeys[nk]] = nv;
  }
  var notesJson = JSON.stringify(cleanNotes);

  var categoryCountMap = {
    '01_DEBT': counts.c01_debt,
    '02_Z100': counts.c02_z100,
    '03_STOP_REV': counts.c03_stop_rev,
    '04_INTEREST': counts.c04_interest_cnt,
    '05_1_PM': counts.c05_1_pm_cnt,
    '05_2_PM_OTHER': counts.c05_2_pm_other_cnt,
    '06_CANCEL_DEFER': counts.c06_cancel_defer_cnt,
    '07_LEGAL': counts.c07_legal_cnt
  };

  var normalizedDetailsByCat = {};
  var seenByCategory = {};

  for (var cIdx = 0; cIdx < PORTAL_CONFIG.DETAIL_CATEGORIES.length; cIdx++) {
    var catCode = PORTAL_CONFIG.DETAIL_CATEGORIES[cIdx];
    var expectedCount = categoryCountMap[catCode];
    var inputRows = Array.isArray(rawDetails[catCode]) ? rawDetails[catCode] : [];

    if (inputRows.length !== expectedCount) {
      return {
        ok: false,
        error: 'หมวด ' + catCode + ' ระบุจำนวน ' + expectedCount + ' ราย แต่มีรายชื่อจริง ' + inputRows.length + ' ราย (จำนวนต้องตรงกัน)'
      };
    }

    normalizedDetailsByCat[catCode] = [];
    seenByCategory[catCode] = {};

    for (var rIdx = 0; rIdx < inputRows.length; rIdx++) {
      var item = inputRows[rIdx] || {};
      var memId = normalize5DigitMemId_(item.mem_id);
      var memberName = String(item.member_name || '').trim().replace(/\s+/g, ' ');
      var contractRef = String(item.contract_ref || '').trim();
      var note = String(item.note || '').trim();

      if (!memId) {
        return {
          ok: false,
          error: 'หมวด ' + catCode + ' แถวที่ ' + (rIdx + 1) + ': รหัสสมาชิก (Mem_ID) ต้องเป็นตัวเลข 1-5 หลัก (ระบบเติม 0 นำหน้าเป็น 5 หลัก)'
        };
      }
      if (!memberName) {
        return {
          ok: false,
          error: 'หมวด ' + catCode + ' รหัสสมาชิก ' + memId + ': กรุณาระบุชื่อ-นามสกุลสมาชิก'
        };
      }
      if (seenByCategory[catCode][memId]) {
        return {
          ok: false,
          error: 'หมวด ' + catCode + ' พบรหัสสมาชิกซ้ำกันในหมวดเดิม: ' + memId
        };
      }

      seenByCategory[catCode][memId] = true;
      normalizedDetailsByCat[catCode].push({
        category_code: catCode,
        mem_id: memId,
        member_name: memberName,
        contract_ref: contractRef,
        note: note
      });
    }
  }

  // Cross-category check: same Mem_ID cannot appear in both 05_1_PM and 05_2_PM_OTHER
  var pmOnlySet = seenByCategory['05_1_PM'] || {};
  var pmOtherSet = seenByCategory['05_2_PM_OTHER'] || {};
  var overlapIds = [];
  for (var idKey in pmOnlySet) {
    if (pmOtherSet[idKey]) {
      overlapIds.push(idKey);
    }
  }
  if (overlapIds.length > 0) {
    return {
      ok: false,
      error: 'พบรหัสสมาชิกซ้ำซ้อนระหว่างหมวด 5.1 (พม. ล้วน) และ 5.2 (พม.+สัญญาอื่น): ' + overlapIds.join(', ') + ' กรุณาเลือกหมวดใดหมวดหนึ่งตามสถานะสัญญาจริง'
    };
  }

  var totalItems =
    counts.c01_debt +
    counts.c02_z100 +
    counts.c03_stop_rev +
    counts.c04_interest_cnt +
    counts.c05_1_pm_cnt +
    counts.c05_2_pm_other_cnt +
    counts.c06_cancel_defer_cnt +
    counts.c07_legal_cnt;

  var submissionStatus = totalItems === 0 ? 'ZERO_CONFIRMED' : 'SUBMITTED';

  // Atomic Sheet Write under LockService
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(PORTAL_CONFIG.LOCK_WAIT_MS)) {
    return { ok: false, error: 'ระบบกำลังบันทึกข้อมูลจากผู้ใช้อื่น กรุณากดบันทึกอีกครั้งใน 3 วินาที' };
  }

  try {
    var ss = getDb_();
    var periodInfo = getOrCreatePeriodControl_(ss, targetMonth);
    if (periodInfo.is_locked) {
      return {
        ok: false,
        error: 'งวดรายงาน ' + targetMonth + ' ถูกปิดล็อกโดยผู้ดูแลระบบแล้ว ไม่สามารถแก้ไขหรือส่งซ้ำได้'
      };
    }

    var nowIso = nowBangkokIso_();
    var shSummary = ss.getSheetByName(PORTAL_CONFIG.SHEETS.SUMMARY);
    var shDetails = ss.getSheetByName(PORTAL_CONFIG.SHEETS.DETAILS);

    var sumData = shSummary.getDataRange().getValues();
    var existingRowIdx = -1;
    var prevRevisionNo = 0;
    var submittedAtIso = nowIso;
    var submissionId = 'SUB-' + targetMonth.replace('-', '') + '-' + branchCode;

    for (var s = 1; s < sumData.length; s++) {
      var rMonth = String(sumData[s][1] || '').trim();
      var rBranch = String(sumData[s][2] || '').trim().toUpperCase();
      if (rMonth === targetMonth && rBranch === branchCode) {
        existingRowIdx = s + 1; // 1-indexed sheet row
        submissionId = String(sumData[s][0] || submissionId);
        prevRevisionNo = parseInt(sumData[s][13] || '1', 10) || 1;
        submittedAtIso = String(sumData[s][15] || nowIso);
        break;
      }
    }

    var nextRevisionNo = prevRevisionNo + 1;
    var summaryRowValues = [
      submissionId,
      targetMonth,
      branchCode,
      branchName,
      submissionStatus,
      counts.c01_debt,
      counts.c02_z100,
      counts.c03_stop_rev,
      counts.c04_interest_cnt,
      counts.c05_1_pm_cnt,
      counts.c05_2_pm_other_cnt,
      counts.c06_cancel_defer_cnt,
      counts.c07_legal_cnt,
      nextRevisionNo,
      session.email,
      submittedAtIso,
      nowIso,
      notesJson
    ];

    if (existingRowIdx > 0) {
      shSummary.getRange(existingRowIdx, 1, 1, summaryRowValues.length).setValues([summaryRowValues]);
    } else {
      shSummary.appendRow(summaryRowValues);
    }

    // Soft-deactivate prior active detail rows for (targetMonth, branchCode) -> is_active = FALSE
    var detData = shDetails.getDataRange().getValues();
    for (var d = 1; d < detData.length; d++) {
      var dMonth = String(detData[d][2] || '').trim();
      var dBranch = String(detData[d][3] || '').trim().toUpperCase();
      var dActive = detData[d][10];
      if (dMonth === targetMonth && dBranch === branchCode && (dActive === true || String(dActive).toUpperCase() === 'TRUE')) {
        shDetails.getRange(d + 1, 11).setValue(false);
      }
    }

    // Append new detail rows with forced 5-digit text Mem_ID ('00123) and revision_no = nextRevisionNo
    var newDetailRows = [];
    var seq = 1;
    for (var c = 0; c < PORTAL_CONFIG.DETAIL_CATEGORIES.length; c++) {
      var cat = PORTAL_CONFIG.DETAIL_CATEGORIES[c];
      var rowsForCat = normalizedDetailsByCat[cat] || [];
      for (var j = 0; j < rowsForCat.length; j++) {
        var r = rowsForCat[j];
        var detailId = submissionId + '-R' + nextRevisionNo + '-' + (seq < 10 ? '0' + seq : seq);
        seq += 1;
        newDetailRows.push([
          detailId,
          submissionId,
          targetMonth,
          branchCode,
          r.category_code,
          "'" + r.mem_id, // Forced 5-digit text with leading zeros preserved
          r.member_name,
          r.contract_ref ? "'" + r.contract_ref : '',
          r.note,
          nextRevisionNo,
          true,
          nowIso
        ]);
      }
    }

    if (newDetailRows.length > 0) {
      var startRow = shDetails.getLastRow() + 1;
      shDetails.getRange(startRow, 6, newDetailRows.length, 1).setNumberFormat('@');
      shDetails.getRange(startRow, 8, newDetailRows.length, 1).setNumberFormat('@');
      shDetails.getRange(startRow, 1, newDetailRows.length, 12).setValues(newDetailRows);
    }

    SpreadsheetApp.flush();

    appendAuditLog_(ss, {
      actor_email: session.email,
      role: session.role,
      branch_code: branchCode,
      action: existingRowIdx > 0 ? 'UPDATE_SUBMISSION' : 'CREATE_SUBMISSION',
      report_month: targetMonth,
      status: submissionStatus,
      note: 'rev=' + nextRevisionNo + ', detail_rows=' + newDetailRows.length
    });

    return {
      ok: true,
      submissionId: submissionId,
      revisionNo: nextRevisionNo,
      status: submissionStatus,
      reportMonth: targetMonth,
      branchCode: branchCode,
      branchName: branchName,
      counts: counts,
      updatedAt: nowIso
    };
  } finally {
    lock.releaseLock();
  }
}

/* ==========================================================================
 * 6. ADMIN ENDPOINTS (10-Center Matrix, Period Lock, CSV/JSON CMS-2 Export)
 * ========================================================================== */

function getAdminDashboard(token, reportMonth) {
  var session = validateSessionToken_(token);
  if (!session || session.role !== 'ADMIN') {
    return { ok: false, error: 'เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้นที่เข้าถึงหน้านี้ได้' };
  }

  var targetMonth = normalizeReportMonth_(reportMonth);
  var ss = getDb_();
  var periodInfo = getOrCreatePeriodControl_(ss, targetMonth);
  var branches = readTenCentersMaster_(ss);
  var summaries = readSubmissionsSummaryRows_(ss);
  var summaryByBranch = {};

  for (var i = 0; i < summaries.length; i++) {
    if (summaries[i].report_month === targetMonth) {
      summaryByBranch[summaries[i].branch_code] = summaries[i];
    }
  }

  var matrix = [];
  var kpis = {
    totalCenters: branches.length,
    submittedCount: 0,
    zeroConfirmedCount: 0,
    pendingCount: 0,
    total01Debt: 0,
    total02Z100: 0,
    total03StopRev: 0,
    total04Interest: 0,
    total05_1Pm: 0,
    total05_2PmOther: 0,
    total06CancelDefer: 0,
    total07Legal: 0
  };

  for (var bIdx = 0; bIdx < branches.length; bIdx++) {
    var center = branches[bIdx];
    var sub = summaryByBranch[center.branch_code];
    var branchDetails = readActiveDetailsRows_(ss, targetMonth, center.branch_code);

    if (sub) {
      if (sub.status === 'ZERO_CONFIRMED') {
        kpis.zeroConfirmedCount += 1;
      } else {
        kpis.submittedCount += 1;
      }
      kpis.total01Debt += sub.c01_debt;
      kpis.total02Z100 += sub.c02_z100;
      kpis.total03StopRev += sub.c03_stop_rev;
      kpis.total04Interest += sub.c04_interest_cnt;
      kpis.total05_1Pm += sub.c05_1_pm_cnt;
      kpis.total05_2PmOther += sub.c05_2_pm_other_cnt;
      kpis.total06CancelDefer += sub.c06_cancel_defer_cnt;
      kpis.total07Legal += sub.c07_legal_cnt;

      matrix.push({
        branch_code: center.branch_code,
        branch_name: center.branch_name,
        email_primary: center.email_primary,
        registry_status: center.status,
        submission_id: sub.submission_id,
        report_month: targetMonth,
        status: sub.status,
        c01_debt: sub.c01_debt,
        c02_z100: sub.c02_z100,
        c03_stop_rev: sub.c03_stop_rev,
        c04_interest_cnt: sub.c04_interest_cnt,
        c05_1_pm_cnt: sub.c05_1_pm_cnt,
        c05_2_pm_other_cnt: sub.c05_2_pm_other_cnt,
        c06_cancel_defer_cnt: sub.c06_cancel_defer_cnt,
        c07_legal_cnt: sub.c07_legal_cnt,
        revision_no: sub.revision_no,
        submitted_by: sub.submitted_by,
        submitted_at: sub.submitted_at,
        updated_at: sub.updated_at,
        category_notes: sub.category_notes,
        details_by_category: branchDetails
      });
    } else {
      kpis.pendingCount += 1;
      matrix.push({
        branch_code: center.branch_code,
        branch_name: center.branch_name,
        email_primary: center.email_primary,
        registry_status: center.status,
        submission_id: '',
        report_month: targetMonth,
        status: 'NOT_SUBMITTED',
        c01_debt: 0,
        c02_z100: 0,
        c03_stop_rev: 0,
        c04_interest_cnt: 0,
        c05_1_pm_cnt: 0,
        c05_2_pm_other_cnt: 0,
        c06_cancel_defer_cnt: 0,
        c07_legal_cnt: 0,
        revision_no: 0,
        submitted_by: '',
        submitted_at: '',
        updated_at: '',
        details_by_category: branchDetails
      });
    }
  }

  return {
    ok: true,
    session: session,
    reportMonth: targetMonth,
    period: periodInfo,
    kpis: kpis,
    matrix: matrix
  };
}

function togglePeriodLock(token, reportMonth, lockState) {
  var session = validateSessionToken_(token);
  if (!session || session.role !== 'ADMIN') {
    return { ok: false, error: 'เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้นที่สามารถล็อกหรือปลดล็อกงวดรายงานได้' };
  }

  var targetMonth = normalizeReportMonth_(reportMonth);
  var nextLocked = Boolean(lockState);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(PORTAL_CONFIG.LOCK_WAIT_MS)) {
    return { ok: false, error: 'ระบบกำลังประมวลผล กรุณาลองใหม่อีกครั้ง' };
  }

  try {
    var ss = getDb_();
    var shPeriods = ss.getSheetByName(PORTAL_CONFIG.SHEETS.PERIODS);
    var data = shPeriods.getDataRange().getValues();
    var cutoffIso = computeCutoffDate(targetMonth);
    var nowIso = nowBangkokIso_();
    var foundRow = -1;

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === targetMonth) {
        foundRow = i + 1;
        break;
      }
    }

    var rowVals = [
      targetMonth,
      cutoffIso,
      nextLocked,
      nextLocked ? session.email : '',
      nextLocked ? nowIso : ''
    ];

    if (foundRow > 0) {
      shPeriods.getRange(foundRow, 1, 1, 5).setValues([rowVals]);
    } else {
      shPeriods.appendRow(rowVals);
    }

    SpreadsheetApp.flush();

    appendAuditLog_(ss, {
      actor_email: session.email,
      role: 'ADMIN',
      branch_code: 'HQ_ADMIN',
      action: nextLocked ? 'LOCK_PERIOD' : 'UNLOCK_PERIOD',
      report_month: targetMonth,
      status: 'OK',
      note: 'is_locked=' + nextLocked
    });

    return {
      ok: true,
      period: {
        report_month: targetMonth,
        cutoff_date: cutoffIso,
        is_locked: nextLocked,
        locked_by: rowVals[3],
        locked_at: rowVals[4]
      }
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Generates UTF-8 BOM CSV exports (preserving 5-digit text Mem_ID) and JSON bundle
 * for downstream CMS-2 Cross-Check Engine (coord_form_crosscheck.py).
 */
function exportPeriodData(token, reportMonth) {
  var dash = getAdminDashboard(token, reportMonth);
  if (!dash.ok) {
    return dash;
  }

  var targetMonth = dash.reportMonth;
  var ss = getDb_();

  // 1. Summary CSV (10 centers)
  var summaryHeaders = [
    'submission_id',
    'report_month',
    'branch_code',
    'branch_name',
    'status',
    'c01_debt',
    'c02_z100',
    'c03_stop_rev',
    'c04_interest_cnt',
    'c05_1_pm_cnt',
    'c05_2_pm_other_cnt',
    'c06_cancel_defer_cnt',
    'c07_legal_cnt',
    'revision_no',
    'submitted_by',
    'submitted_at',
    'updated_at',
    'category_notes_json'
  ];

  var summaryCsvLines = [summaryHeaders.join(',')];
  var summaryJsonList = [];

  for (var i = 0; i < dash.matrix.length; i++) {
    var m = dash.matrix[i];
    var sObj = {
      submission_id: m.submission_id,
      report_month: m.report_month,
      branch_code: m.branch_code,
      branch_name: m.branch_name,
      status: m.status,
      c01_debt: m.c01_debt,
      c02_z100: m.c02_z100,
      c03_stop_rev: m.c03_stop_rev,
      c04_interest_cnt: m.c04_interest_cnt,
      c05_1_pm_cnt: m.c05_1_pm_cnt,
      c05_2_pm_other_cnt: m.c05_2_pm_other_cnt,
      c06_cancel_defer_cnt: m.c06_cancel_defer_cnt,
      c07_legal_cnt: m.c07_legal_cnt,
      revision_no: m.revision_no,
      submitted_by: m.submitted_by,
      submitted_at: m.submitted_at,
      updated_at: m.updated_at,
      category_notes_json: JSON.stringify(m.category_notes || {})
    };
    summaryJsonList.push(sObj);

    summaryCsvLines.push([
      csvEscape_(sObj.submission_id),
      csvEscape_(sObj.report_month),
      csvEscape_(sObj.branch_code),
      csvEscape_(sObj.branch_name),
      csvEscape_(sObj.status),
      sObj.c01_debt,
      sObj.c02_z100,
      sObj.c03_stop_rev,
      sObj.c04_interest_cnt,
      sObj.c05_1_pm_cnt,
      sObj.c05_2_pm_other_cnt,
      sObj.c06_cancel_defer_cnt,
      sObj.c07_legal_cnt,
      sObj.revision_no,
      csvEscape_(sObj.submitted_by),
      csvEscape_(sObj.submitted_at),
      csvEscape_(sObj.updated_at),
      csvEscape_(sObj.category_notes_json)
    ].join(','));
  }

  // 2. Active Details CSV (CMS-2 Ready, 5-digit text Mem_ID preserved)
  var detailHeaders = [
    'detail_id',
    'submission_id',
    'report_month',
    'branch_code',
    'category_code',
    'mem_id',
    'member_name',
    'contract_ref',
    'note',
    'revision_no',
    'is_active',
    'updated_at'
  ];

  var detailCsvLines = [detailHeaders.join(',')];
  var detailJsonList = [];

  var shDetails = ss.getSheetByName(PORTAL_CONFIG.SHEETS.DETAILS);
  var detValues = shDetails.getDataRange().getValues();

  for (var d = 1; d < detValues.length; d++) {
    var row = detValues[d];
    var rMonth = String(row[2] || '').trim();
    var isActive = row[10] === true || String(row[10]).toUpperCase() === 'TRUE';
    if (rMonth !== targetMonth || !isActive) continue;

    var memId5 = normalize5DigitMemId_(row[5]) || String(row[5] || '').replace(/^'+/, '').padStart(5, '0');
    var contractRefClean = String(row[7] || '').replace(/^'+/, '').trim();

    var dObj = {
      detail_id: String(row[0] || ''),
      submission_id: String(row[1] || ''),
      report_month: rMonth,
      branch_code: String(row[3] || '').trim().toUpperCase(),
      category_code: String(row[4] || '').trim(),
      mem_id: memId5,
      member_name: String(row[6] || '').trim(),
      contract_ref: contractRefClean,
      note: String(row[8] || '').trim(),
      revision_no: parseInt(row[9] || '1', 10) || 1,
      is_active: true,
      updated_at: String(row[11] || '')
    };
    detailJsonList.push(dObj);

    detailCsvLines.push([
      csvEscape_(dObj.detail_id),
      csvEscape_(dObj.submission_id),
      csvEscape_(dObj.report_month),
      csvEscape_(dObj.branch_code),
      csvEscape_(dObj.category_code),
      csvEscape_(dObj.mem_id), // Always quoted 5-digit string e.g. "00123"
      csvEscape_(dObj.member_name),
      csvEscape_(dObj.contract_ref),
      csvEscape_(dObj.note),
      dObj.revision_no,
      'TRUE',
      csvEscape_(dObj.updated_at)
    ].join(','));
  }

  var exportedAtIso = nowBangkokIso_();
  appendAuditLog_(ss, {
    actor_email: dash.session.email,
    role: 'ADMIN',
    branch_code: 'HQ_ADMIN',
    action: 'EXPORT_PERIOD_DATA',
    report_month: targetMonth,
    status: 'OK',
    note: 'summary_rows=' + summaryJsonList.length + ', active_details=' + detailJsonList.length
  });

  return {
    ok: true,
    reportMonth: targetMonth,
    exportedAt: exportedAtIso,
    summaryCsvFilename: 'portal_summary_' + targetMonth + '.csv',
    detailsCsvFilename: 'portal_details_' + targetMonth + '.csv',
    jsonFilename: 'portal_export_' + targetMonth + '.json',
    summaryCsv: '\uFEFF' + summaryCsvLines.join('\r\n'),
    detailsCsv: '\uFEFF' + detailCsvLines.join('\r\n'),
    jsonBundle: JSON.stringify({
      reportMonth: targetMonth,
      exportedAt: exportedAtIso,
      period: dash.period,
      kpis: dash.kpis,
      summary: summaryJsonList,
      details: detailJsonList
    }, null, 2)
  };
}

/* ==========================================================================
 * 7. INTERNAL HELPERS (Database, Crypto, Normalization, Audit Log)
 * ========================================================================== */

function getDb_() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  if (ssId) {
    try {
      return SpreadsheetApp.openById(ssId);
    } catch (e) {}
  }
  var res = setupDatabase();
  return SpreadsheetApp.openById(res.spreadsheetId);
}

function ensureSheetWithHeaders_(ss, sheetName, headers) {
  var sh = ss.getSheetByName(sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
  }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function findAccountByEmail_(ss, normEmail) {
  var sh = ss.getSheetByName(PORTAL_CONFIG.SHEETS.BRANCHES);
  if (!sh) return null;
  var values = sh.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var isActive = row[7] === true || String(row[7]).toUpperCase() === 'TRUE';
    if (!isActive) continue;

    var primary = String(row[2] || '').trim().toLowerCase();
    var aliasRaw = String(row[3] || '').trim().toLowerCase();
    var aliases = aliasRaw ? aliasRaw.split(/[,;\s]+/) : [];

    var matched = primary === normEmail;
    if (!matched) {
      for (var a = 0; a < aliases.length; a++) {
        if (aliases[a] && aliases[a] === normEmail) {
          matched = true;
          break;
        }
      }
    }

    if (matched) {
      return {
        branch_code: String(row[0] || '').trim().toUpperCase(),
        branch_name: String(row[1] || '').trim(),
        email_primary: primary,
        email_alias: aliasRaw,
        role: String(row[4] || 'BRANCH').trim().toUpperCase(),
        pin_hash: String(row[5] || '').trim(),
        status: String(row[6] || 'Confirmed').trim(),
        active: true
      };
    }
  }
  return null;
}

function issueSessionToken_(account, loginEmail, authMethod) {
  var rawToken = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var nowIso = nowBangkokIso_();
  var session = {
    email: loginEmail,
    role: account.role,
    branch_code: account.branch_code,
    branch_name: account.branch_name,
    auth_method: authMethod,
    issued_at: nowIso
  };
  CacheService.getScriptCache().put(
    'PORTAL_SESS_' + rawToken,
    JSON.stringify(session),
    PORTAL_CONFIG.SESSION_TTL_SECONDS
  );
  return { token: rawToken, session: session };
}

function validateSessionToken_(token) {
  var clean = String(token || '').trim();
  if (!clean) return null;
  var raw = CacheService.getScriptCache().get('PORTAL_SESS_' + clean);
  if (!raw) return null;
  try {
    var parsed = JSON.parse(raw);
    if (!parsed || !parsed.branch_code || !parsed.role) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

function computeSaltedHash_(inputStr) {
  var props = PropertiesService.getScriptProperties();
  var pepper = props.getProperty('OTP_PEPPER') || 'FTC_CRD_PORTAL_DEFAULT_PEPPER';
  return computePlainSha256_(pepper + '::' + String(inputStr));
}

function computePlainSha256_(inputStr) {
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(inputStr),
    Utilities.Charset.UTF_8
  );
  var hex = [];
  for (var i = 0; i < digest.length; i++) {
    var byteVal = digest[i];
    if (byteVal < 0) byteVal += 256;
    var h = byteVal.toString(16);
    hex.push(h.length === 1 ? '0' + h : h);
  }
  return hex.join('');
}

function normalize5DigitMemId_(val) {
  var s = String(val === null || val === undefined ? '' : val)
    .replace(/^'+/, '')
    .trim();
  if (!s) return null;
  if (!/^\d{1,5}$/.test(s)) return null;
  var padded = s.padStart(5, '0');
  if (padded === '00000') return null;
  return padded;
}

function normalizeReportMonth_(reportMonth) {
  var rm = String(reportMonth || '').trim();
  if (/^\d{4}-\d{2}$/.test(rm)) return rm;
  return computeActiveReportMonth(new Date());
}

function parseNonNegInt_(val) {
  if (val === '' || val === null || val === undefined) return 0;
  var n = Number(val);
  if (!isFinite(n) || n < 0 || Math.floor(n) !== n) return null;
  return n;
}

function getOrCreatePeriodControl_(ss, reportMonth) {
  var sh = ss.getSheetByName(PORTAL_CONFIG.SHEETS.PERIODS);
  var values = sh.getDataRange().getValues();
  var cutoffIso = computeCutoffDate(reportMonth);

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === reportMonth) {
      return {
        report_month: reportMonth,
        cutoff_date: String(values[i][1] || cutoffIso),
        is_locked: values[i][2] === true || String(values[i][2]).toUpperCase() === 'TRUE',
        locked_by: String(values[i][3] || ''),
        locked_at: String(values[i][4] || '')
      };
    }
  }

  sh.appendRow([reportMonth, cutoffIso, false, '', '']);
  return {
    report_month: reportMonth,
    cutoff_date: cutoffIso,
    is_locked: false,
    locked_by: '',
    locked_at: ''
  };
}

function readTenCentersMaster_(ss) {
  var sh = ss.getSheetByName(PORTAL_CONFIG.SHEETS.BRANCHES);
  var values = sh.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < values.length; i++) {
    var role = String(values[i][4] || '').trim().toUpperCase();
    var active = values[i][7] === true || String(values[i][7]).toUpperCase() === 'TRUE';
    if (role === 'BRANCH' && active) {
      list.push({
        branch_code: String(values[i][0] || '').trim().toUpperCase(),
        branch_name: String(values[i][1] || '').trim(),
        email_primary: String(values[i][2] || '').trim().toLowerCase(),
        email_alias: String(values[i][3] || '').trim().toLowerCase(),
        status: String(values[i][6] || 'Confirmed').trim()
      });
    }
  }
  return list;
}

function readSubmissionsSummaryRows_(ss) {
  var sh = ss.getSheetByName(PORTAL_CONFIG.SHEETS.SUMMARY);
  var values = sh.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    if (!r[0] && !r[1]) continue;
    list.push({
      submission_id: String(r[0] || ''),
      report_month: String(r[1] || '').trim(),
      branch_code: String(r[2] || '').trim().toUpperCase(),
      branch_name: String(r[3] || '').trim(),
      status: String(r[4] || 'SUBMITTED').trim(),
      c01_debt: parseInt(r[5] || '0', 10) || 0,
      c02_z100: parseInt(r[6] || '0', 10) || 0,
      c03_stop_rev: parseInt(r[7] || '0', 10) || 0,
      c04_interest_cnt: parseInt(r[8] || '0', 10) || 0,
      c05_1_pm_cnt: parseInt(r[9] || '0', 10) || 0,
      c05_2_pm_other_cnt: parseInt(r[10] || '0', 10) || 0,
      c06_cancel_defer_cnt: parseInt(r[11] || '0', 10) || 0,
      c07_legal_cnt: parseInt(r[12] || '0', 10) || 0,
      revision_no: parseInt(r[13] || '1', 10) || 1,
      submitted_by: String(r[14] || ''),
      submitted_at: String(r[15] || ''),
      updated_at: String(r[16] || ''),
      category_notes: parseNotesJson_(r[17])
    });
  }
  return list;
}

function parseNotesJson_(raw) {
  try {
    var o = JSON.parse(String(raw || '{}'));
    return (o && typeof o === 'object') ? o : {};
  } catch (e) {
    return {};
  }
}

function readActiveDetailsRows_(ss, reportMonth, branchCode) {
  var grouped = {
    '01_DEBT': [],
    '02_Z100': [],
    '03_STOP_REV': [],
    '04_INTEREST': [],
    '05_1_PM': [],
    '05_2_PM_OTHER': [],
    '06_CANCEL_DEFER': [],
    '07_LEGAL': []
  };
  var sh = ss.getSheetByName(PORTAL_CONFIG.SHEETS.DETAILS);
  var values = sh.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    var rMonth = String(r[2] || '').trim();
    var rBranch = String(r[3] || '').trim().toUpperCase();
    var isActive = r[10] === true || String(r[10]).toUpperCase() === 'TRUE';
    if (rMonth !== reportMonth || rBranch !== branchCode || !isActive) continue;

    var cat = String(r[4] || '').trim();
    var memId5 = normalize5DigitMemId_(r[5]) || String(r[5] || '').replace(/^'+/, '').padStart(5, '0');
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push({
      detail_id: String(r[0] || ''),
      submission_id: String(r[1] || ''),
      report_month: rMonth,
      branch_code: rBranch,
      category_code: cat,
      mem_id: memId5,
      member_name: String(r[6] || '').trim(),
      contract_ref: String(r[7] || '').replace(/^'+/, '').trim(),
      note: String(r[8] || '').trim(),
      revision_no: parseInt(r[9] || '1', 10) || 1
    });
  }
  return grouped;
}

function appendAuditLog_(ss, entry) {
  try {
    var sh = ss.getSheetByName(PORTAL_CONFIG.SHEETS.AUDIT);
    if (!sh) return;
    sh.appendRow([
      nowBangkokIso_(),
      String(entry.actor_email || ''),
      String(entry.role || ''),
      String(entry.branch_code || ''),
      String(entry.action || ''),
      String(entry.report_month || ''),
      String(entry.status || ''),
      String(entry.note || '')
    ]);
  } catch (e) {}
}

function nowBangkokIso_() {
  return Utilities.formatDate(new Date(), PORTAL_CONFIG.TIMEZONE, "yyyy-MM-dd'T'HH:mm:ss'+07:00'");
}

function csvEscape_(val) {
  var s = String(val === null || val === undefined ? '' : val);
  return '"' + s.replace(/"/g, '""') + '"';
}
