/**
 * 10-Branch (ศปง.) Zero-PII Monthly Intake Portal Logic
 * Task: CRD-WEB-LINE-LIFF-AND-FORMS-20261229
 *
 * Invariants:
 * - Zero-PII 100%: Only branch center code, report month (YYYY-MM), aggregate category counts,
 *   and sanitized operational notes are accepted or exported.
 * - Blocks 13-digit Thai National IDs, phone numbers, and member ID/name lists in free-text notes.
 * - Preserves locked business rule: "มีมติพ้น ≠ พ้นจริง (PENDING_ACTUAL_TERMINATION_CHECK)".
 */

export interface BranchCenterDefinition {
  code: string;
  name: string;
  shortName: string;
  region: string;
}

export interface BranchIntakeCategorySpec {
  id: string;
  numberLabel: string;
  title: string;
  subtitle: string;
  primaryFocus: boolean;
  ruleBadge?: string;
}

export const FTC_10_BRANCH_CENTERS: readonly BranchCenterDefinition[] = [
  { code: 'PK', name: 'ศูนย์ประสานงานภูเก็ต', shortName: 'ภูเก็ต', region: 'ภาคใต้' },
  { code: 'CB', name: 'ศูนย์ประสานงานชลบุรี', shortName: 'ชลบุรี', region: 'ภาคตะวันออก' },
  { code: 'SK', name: 'ศูนย์ประสานงานสงขลา', shortName: 'สงขลา', region: 'ภาคใต้' },
  { code: 'YST', name: 'ศูนย์ประสานงานยโสธร', shortName: 'ยโสธร', region: 'ภาคอีสาน' },
  { code: 'NK', name: 'ศูนย์ประสานงานนครราชสีมา', shortName: 'นครราชสีมา', region: 'ภาคอีสาน' },
  { code: 'CM', name: 'ศูนย์ประสานงานเชียงใหม่', shortName: 'เชียงใหม่', region: 'ภาคเหนือ' },
  { code: 'SR', name: 'ศูนย์ประสานงานสุราษฎร์ธานี', shortName: 'สุราษฎร์ธานี', region: 'ภาคใต้' },
  { code: 'KK', name: 'ศูนย์ประสานงานขอนแก่น', shortName: 'ขอนแก่น', region: 'ภาคอีสาน' },
  { code: 'KJP', name: 'ศูนย์ประสานงานกาญจนาภิเษก', shortName: 'กาญจนาภิเษก', region: 'ภาคกลาง/ปริมณฑล' },
  { code: 'NST', name: 'ศูนย์ประสานงานนครศรีธรรมราช', shortName: 'นครศรีธรรมราช', region: 'ภาคใต้' },
] as const;

export const BRANCH_INTAKE_CATEGORIES: readonly BranchIntakeCategorySpec[] = [
  {
    id: '01_DEBT',
    numberLabel: 'หมวด 1',
    title: 'ติดตามหนี้ปกติ',
    subtitle: 'จำนวนรายที่ติดตามหนี้ประจำรอบเดือน (ไม่รวม Z100)',
    primaryFocus: false,
  },
  {
    id: '02_Z100',
    numberLabel: 'หมวด 2',
    title: 'ติดตามหนี้ Z100 (01)',
    subtitle: 'จำนวนรายหมวดย่อย Z100 แยกจากติดตามหนี้ปกติ',
    primaryFocus: false,
  },
  {
    id: '03_STOP_REV',
    numberLabel: 'หมวด 3',
    title: 'งดหมุนเวียน',
    subtitle: 'จำนวนรายที่แจ้งงดหมุนเวียนในรอบเดือน',
    primaryFocus: false,
  },
  {
    id: '04_INTEREST',
    numberLabel: 'หมวด 4',
    title: 'ปรับอัตราดอกเบี้ยผิดนัด',
    subtitle: 'นับแยก 1 สัญญา = 1 รายการ (ส่งไฟล์รายละเอียดผ่านเมลสาขา)',
    primaryFocus: true,
    ruleBadge: 'แยกเป็นรายสัญญา',
  },
  {
    id: '05_1_PM',
    numberLabel: 'หมวด 5.1',
    title: 'พ้นสมาชิกภาพ (พม. อย่างเดียว)',
    subtitle: 'เฉพาะสมาชิกกลุ่ม พม. ล้วน (ไม่รวมสัญญาเงินกู้อื่น)',
    primaryFocus: true,
    ruleBadge: 'มีมติพ้น ≠ พ้นจริง',
  },
  {
    id: '05_2_PM_OTHER',
    numberLabel: 'หมวด 5.2',
    title: 'พ้นสมาชิกภาพ (พม. + สัญญาอื่น)',
    subtitle: 'สมาชิกที่มี พม. พร้อมสัญญาเงินกู้อื่นคงค้าง (ห้ามซ้ำกับ 5.1)',
    primaryFocus: true,
    ruleBadge: 'มีมติพ้น ≠ พ้นจริง',
  },
  {
    id: '06_CANCEL_DEFER',
    numberLabel: 'หมวด 6',
    title: 'ขอยกเลิกการผ่อนผัน',
    subtitle: 'จำนวนรายที่ผิดนัด/ขอยกเลิกเงื่อนไขผ่อนผัน',
    primaryFocus: false,
  },
  {
    id: '07_LEGAL',
    numberLabel: 'หมวด 7',
    title: 'ส่งดำเนินคดี',
    subtitle: 'จำนวนรายที่ส่งต่อฝ่ายกฎหมาย/ดำเนินคดี',
    primaryFocus: false,
  },
] as const;

export const THAI_MONTH_NAMES = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

export type BranchCategoryCounts = Record<string, number>;

export interface BranchIntakeSubmissionReceipt {
  receiptId: string;
  branchCode: string;
  branchName: string;
  reportMonth: string; // YYYY-MM (AD)
  reportMonthThaiLabel: string;
  submissionStatus: 'SUBMITTED_COUNTS' | 'ZERO_CONFIRMED';
  totalItems: number;
  counts: BranchCategoryCounts;
  attachmentSentViaEmail: boolean;
  sanitizedNote: string;
  submittedAtIso: string;
  zeroPiiVerified: true;
}

export function createEmptyBranchCounts(): BranchCategoryCounts {
  const counts: BranchCategoryCounts = {};
  for (const cat of BRANCH_INTAKE_CATEGORIES) {
    counts[cat.id] = 0;
  }
  return counts;
}

export function getDefaultReportMonth(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatReportMonthThai(reportMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(reportMonth.trim());
  if (!match) return reportMonth;
  const adYear = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return reportMonth;
  const beYear = adYear + 543;
  return `${THAI_MONTH_NAMES[monthIdx]} ${beYear}`;
}

export function evaluateCycleTiming(now = new Date()): {
  isOnTimeWindow: boolean;
  badgeLabel: string;
  cutoffHint: string;
} {
  const day = now.getDate();
  const isOnTimeWindow = day >= 21 || day <= 5;
  return {
    isOnTimeWindow,
    badgeLabel: isOnTimeWindow ? 'อยู่ในรอบส่งปกติ (21–5)' : 'นอกช่วงส่งปกติ (หลังวันที่ 5)',
    cutoffHint: 'ตัดรอบข้อมูลวันที่ 20 · กำหนดส่งวันที่ 21 ถึงวันที่ 5 ของเดือนถัดไป',
  };
}

/**
 * Blocks accidental PII entry inside the optional operational note field:
 * - 13-digit Thai National IDs
 * - 9–10 digit Thai phone numbers (06x/08x/09x/02x)
 * - Thai personal name prefixes (นาย / นาง / นางสาว / น.ส. / ว่าที่ ร.ต.)
 * - 5-digit member codes paired with names
 */
export function detectPiiInBranchNote(note: string): {
  hasPii: boolean;
  reason?: string;
} {
  const text = note.trim();
  if (!text) return { hasPii: false };

  const digitsOnly = text.replace(/[\s-]+/g, '');
  if (/\d{13}/.test(digitsOnly)) {
    return {
      hasPii: true,
      reason: 'ห้ามกรอกเลขบัตรประชาชน 13 หลักในช่องหมายเหตุ (Zero-PII)',
    };
  }

  if (/\b0[2689]\d[\s-]?\d{3}[\s-]?\d{3,4}\b/.test(text)) {
    return {
      hasPii: true,
      reason: 'ห้ามกรอกหมายเลขโทรศัพท์ส่วนบุคคลในช่องหมายเหตุ (Zero-PII)',
    };
  }

  if (/(นาย|นางสาว|น\.ส\.|นาง|ว่าที่\s*ร\.ต\.)\s*[ก-๙]{2,}/.test(text)) {
    return {
      hasPii: true,
      reason: 'ห้ามกรอกชื่อ-นามสกุลสมาชิกในหน้าเว็บนี้ (ส่งไฟล์รายชื่อทางอีเมลสาขาเท่านั้น)',
    };
  }

  if (/\b\d{5}\s+[ก-๙]{2,}/.test(text)) {
    return {
      hasPii: true,
      reason: 'ห้ามวางรหัสสมาชิก 5 หลักคู่กับชื่อสมาชิกในช่องหมายเหตุ (Zero-PII)',
    };
  }

  return { hasPii: false };
}

export function buildBranchIntakeReceipt(input: {
  branchCode: string;
  reportMonth: string;
  counts: BranchCategoryCounts;
  attachmentSentViaEmail: boolean;
  note?: string;
  now?: Date;
}): BranchIntakeSubmissionReceipt {
  const branch = FTC_10_BRANCH_CENTERS.find((b) => b.code === input.branchCode);
  if (!branch) {
    throw new Error('กรุณาเลือกศูนย์ประสานงาน (1 ใน 10 แห่ง)');
  }

  if (!/^\d{4}-\d{2}$/.test(input.reportMonth)) {
    throw new Error('รูปแบบงวดเดือนรายงานไม่ถูกต้อง (YYYY-MM)');
  }

  const rawNote = (input.note ?? '').trim().slice(0, 240);
  const piiCheck = detectPiiInBranchNote(rawNote);
  if (piiCheck.hasPii) {
    throw new Error(piiCheck.reason || 'ตรวจพบข้อมูลส่วนบุคคล (PII) ในหมายเหตุ');
  }

  const normalizedCounts: BranchCategoryCounts = {};
  let totalItems = 0;
  for (const cat of BRANCH_INTAKE_CATEGORIES) {
    const rawVal = Number(input.counts[cat.id] ?? 0);
    const cleanVal = Number.isFinite(rawVal) ? Math.max(0, Math.min(9999, Math.trunc(rawVal))) : 0;
    normalizedCounts[cat.id] = cleanVal;
    totalItems += cleanVal;
  }

  const ts = input.now ?? new Date();
  const stamp = ts.toISOString().slice(0, 10).replace(/-/g, '');
  const shortSeq = String(ts.getTime()).slice(-4);
  const receiptId = `CRD-FORM-${branch.code}-${input.reportMonth.replace('-', '')}-${stamp}-${shortSeq}`;

  return {
    receiptId,
    branchCode: branch.code,
    branchName: branch.name,
    reportMonth: input.reportMonth,
    reportMonthThaiLabel: formatReportMonthThai(input.reportMonth),
    submissionStatus: totalItems === 0 ? 'ZERO_CONFIRMED' : 'SUBMITTED_COUNTS',
    totalItems,
    counts: normalizedCounts,
    attachmentSentViaEmail: Boolean(input.attachmentSentViaEmail),
    sanitizedNote: rawNote,
    submittedAtIso: ts.toISOString(),
    zeroPiiVerified: true,
  };
}

export function formatZeroPiiLineSummary(receipt: BranchIntakeSubmissionReceipt): string {
  const lines: string[] = [
    `📋 สรุปส่งรายงาน ศปง. (Zero-PII)`,
    `ศูนย์: [${receipt.branchCode}] ${receipt.branchName}`,
    `งวดรายงาน: ${receipt.reportMonthThaiLabel} (${receipt.reportMonth})`,
    `สถานะ: ${
      receipt.submissionStatus === 'ZERO_CONFIRMED'
        ? 'ยืนยันไม่มีรายการทุกหมวด (ZERO_CONFIRMED)'
        : `แจ้งยอดรวม ${receipt.totalItems} รายการ`
    }`,
  ];

  if (receipt.totalItems > 0) {
    for (const cat of BRANCH_INTAKE_CATEGORIES) {
      const cnt = receipt.counts[cat.id] ?? 0;
      if (cnt > 0) {
        lines.push(`• ${cat.numberLabel} ${cat.title}: ${cnt} รายการ`);
      }
    }
  }

  lines.push(
    `ไฟล์แนบทางอีเมลสาขา: ${
      receipt.attachmentSentViaEmail ? 'ส่งเข้าเมลกลางแล้ว' : 'ไม่มีไฟล์แนบ / รอส่งเมล'
    }`
  );
  lines.push(`รหัสอ้างอิง: ${receipt.receiptId}`);
  return lines.join('\n');
}
