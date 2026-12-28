/**
 * Pure domain logic and Zero-PII [SAMPLE DATA] dataset for WORK 9
 * (Individual Letter Studio — Standalone PM-Only, 2026-12-17 locked rule).
 *
 * Hard Guardrails:
 * - Zero network calls (strictly client-side offline synthetic logic).
 * - Zero real member PII, real Thai national IDs, real THB amounts, or secrets.
 * - NO_AUTO_PRINT (Paper = 0), NO_AUTO_SEND_EMAIL, NO_AUTO_SEND_SMS.
 * - Strict contract separation: one NewLoanID per letter, never merge balances.
 * - Standalone PM-Only: no WORK 4 coupling; non-PM contracts remain locked.
 */

export const WORK9_STANDALONE_PM_ONLY = true;
export const WORK9_NO_WORK4_COUPLING = true;
export const WORK9_NO_AUTO_PRINT = true;
export const WORK9_ZERO_PII_CLOUD_MODE = true;
export const WORK9_LOCK_RULE_DATE = '2026-12-17';

export const WORK9_A6_LOCKED_OFFSETS = {
  widthMm: 148,
  heightMm: 105,
  offsetXmm: 2.0,
  offsetYmm: 1.0,
  zipOffsetYmm: 1.2,
  addressLine1MaxChars: 42,
  primaryFont: 'Angsana New 13 Bold',
  secondaryFont: 'Tahoma 10.5 Bold',
} as const;

export type Work9OutputKey = 'notice' | 'cover' | 'ems_a6';
export type Work9ContractCategory = 'PM' | 'NON_PM';

export interface Work9CommentSlot {
  slotId: string;
  commentTag: string;
  label: string;
  sampleValue: string;
  locked: boolean;
}

export interface Work9SampleContract {
  newLoanId: string;
  loanDetailId: string;
  memId: string;
  contractCategory: Work9ContractCategory;
  isPmOnlyEligible: boolean;
  blockedReason?: string;
  contractTypeLabel: string;
  letterReason: string;
  docRefNo: string;
  overdueInstallments: number;
  principalDisplay: string;
  accruedInterestDisplay: string;
  penaltyDisplay: string;
  totalDebtDisplay: string;
  thaiBahtTextDisplay: string;
  commentSlots: Work9CommentSlot[];
  appendixTableCount: 0;
  signaturePreserved: true;
}

export interface Work9SampleMember {
  memId: string;
  displayName: string;
  branchLabel: string;
  statusBadge: string;
  addressLine1: string;
  addressLine2: string;
  postalCode: string;
  contracts: Work9SampleContract[];
}

export interface Work9VerificationGateDef {
  id: string;
  title: string;
  detail: string;
  required: true;
}

export interface Work9OutputTabDef {
  key: Work9OutputKey;
  label: string;
  subtitle: string;
  paperSize: string;
}

export const WORK9_OUTPUT_TABS: Work9OutputTabDef[] = [
  {
    key: 'notice',
    label: 'หนังสือแจ้งชำระหนี้',
    subtitle: 'Notice Letter A4 · เติมเฉพาะจุด Comment',
    paperSize: 'A4 (210×297mm)',
  },
  {
    key: 'cover',
    label: 'ใบนำส่ง A4',
    subtitle: 'Dispatch Cover Sheet A4 · แยกเดี่ยวไม่ผูก WORK 4',
    paperSize: 'A4 (210×297mm)',
  },
  {
    key: 'ems_a6',
    label: 'ใบฟ้า EMS A6',
    subtitle: '148×105mm · X+2.0mm, Y+1.0mm, Zip Y+1.2mm (Bold)',
    paperSize: 'A6 (148×105mm)',
  },
];

export const WORK9_VERIFICATION_GATES: Work9VerificationGateDef[] = [
  {
    id: 'gate-single-contract',
    title: 'แยกสัญญาเดี่ยว (NewLoanID เดียว)',
    detail: 'ยืนยันว่าใช้เลขสัญญาเดียวต่อ 1 ฉบับ ห้ามรวมยอดข้ามสัญญา',
    required: true,
  },
  {
    id: 'gate-pm-standalone',
    title: 'กฎ Standalone PM-Only (2026-12-17)',
    detail: 'ตรวจว่าสัญญาอยู่ในกลุ่ม พม. และไม่ผูกคิวพิมพ์กับ WORK 4',
    required: true,
  },
  {
    id: 'gate-comment-template',
    title: 'ตรวจจุด Comment Mapping และแม่แบบ',
    detail: 'ตรวจหัวกระดาษ ลายเซ็น ตารางท้ายเอกสาร = 0 และปลอดคำผิด/ข้อความตัวอย่างเดิม',
    required: true,
  },
  {
    id: 'gate-interest-no-zero',
    title: 'ป้ายดอกเบี้ยค้างปลอดภัย (ห้ามออก 0.00 เงียบ)',
    detail: 'ช่องดอกเบี้ยค้างแสดงป้าย [รอเติมดอกเบี้ยจากระบบสหกรณ์] จนกว่าจะคำนวณจริงบน CMS-2',
    required: true,
  },
  {
    id: 'gate-a6-offsets',
    title: 'ระยะพิมพ์ใบฟ้า EMS A6 ที่ล็อกไว้',
    detail: 'ขนาด 148×105mm · X+2.0mm, Y+1.0mm, Zip Y+1.2mm · ฟอนต์ Bold และที่อยู่บรรทัด 1 ≤ 42 ตัวอักษร',
    required: true,
  },
];

function buildSampleCommentSlots(params: {
  docRefNo: string;
  memId: string;
  displayName: string;
  newLoanId: string;
  overdueInstallments: number;
  letterReason: string;
}): Work9CommentSlot[] {
  return [
    {
      slotId: 'c1',
      commentTag: '{{COMMENT_01_DOC_REF}}',
      label: 'เลขที่หนังสือ',
      sampleValue: params.docRefNo,
      locked: true,
    },
    {
      slotId: 'c2',
      commentTag: '{{COMMENT_02_MEM_ID}}',
      label: 'รหัสสมาชิก 5 หลัก',
      sampleValue: params.memId,
      locked: true,
    },
    {
      slotId: 'c3',
      commentTag: '{{COMMENT_03_RECIPIENT}}',
      label: 'ผู้รับหนังสือ',
      sampleValue: params.displayName,
      locked: true,
    },
    {
      slotId: 'c4',
      commentTag: '{{COMMENT_04_NEWLOANID}}',
      label: 'เลขสัญญาเดี่ยว',
      sampleValue: params.newLoanId,
      locked: true,
    },
    {
      slotId: 'c5',
      commentTag: '{{COMMENT_05_INTEREST}}',
      label: 'ดอกเบี้ยค้างรับ',
      sampleValue: '[รอเติมดอกเบี้ยจากระบบสหกรณ์]',
      locked: true,
    },
    {
      slotId: 'c6',
      commentTag: '{{COMMENT_06_REASON}}',
      label: `เหตุผล / งวดค้าง (${params.overdueInstallments} งวด)`,
      sampleValue: params.letterReason,
      locked: false,
    },
  ];
}

export const WORK9_SAMPLE_MEMBERS: Work9SampleMember[] = [
  {
    memId: '00001',
    displayName: 'สมาชิกตัวอย่าง 01 [SAMPLE DATA]',
    branchLabel: 'สาขาตัวอย่าง A (SAMPLE-A)',
    statusBadge: 'READ-ONLY SNAPSHOT',
    addressLine1: '99/1 ถ.ตัวอย่าง ต.ทดสอบ อ.เมือง',
    addressLine2: 'จ.กรุงเทพมหานคร [ที่อยู่ตัวอย่าง]',
    postalCode: '10100',
    contracts: [
      {
        newLoanId: 'PM-SAMPLE-2569-001',
        loanDetailId: 'DTL-PM-S001-A',
        memId: '00001',
        contractCategory: 'PM',
        isPmOnlyEligible: true,
        contractTypeLabel: 'เงินกู้ พม. (PM-Only)',
        letterReason: 'แจ้งให้ชำระหนี้เฉพาะราย (ลาออก/พ้นสภาพ — กรณีตัวอย่าง)',
        docRefNo: 'สอ.ตย. 0001/2569',
        overdueInstallments: 2,
        principalDisplay: '[ยอดเงินต้นตัวอย่าง — รอเชื่อม CMS-2]',
        accruedInterestDisplay: '[รอเติมดอกเบี้ยจากระบบสหกรณ์]',
        penaltyDisplay: '[รอตรวจค่าปรับจากระบบสหกรณ์]',
        totalDebtDisplay: '[คำนวณบน CMS-2 หลังเติมดอกเบี้ยจริง]',
        thaiBahtTextDisplay: '[รอแปลงตัวอักษรหลังยอดจริงยืนยันบน CMS-2]',
        commentSlots: buildSampleCommentSlots({
          docRefNo: 'สอ.ตย. 0001/2569',
          memId: '00001',
          displayName: 'สมาชิกตัวอย่าง 01 [SAMPLE DATA]',
          newLoanId: 'PM-SAMPLE-2569-001',
          overdueInstallments: 2,
          letterReason: 'แจ้งให้ชำระหนี้เฉพาะราย (ลาออก/พ้นสภาพ — กรณีตัวอย่าง)',
        }),
        appendixTableCount: 0,
        signaturePreserved: true,
      },
      {
        newLoanId: 'PM-SAMPLE-2569-002',
        loanDetailId: 'DTL-PM-S001-B',
        memId: '00001',
        contractCategory: 'PM',
        isPmOnlyEligible: true,
        contractTypeLabel: 'เงินกู้ พม. (PM-Only)',
        letterReason: 'แจ้งเตือนสัญญา พม. ฉบับที่ 2 (แยกจากสัญญาแรกเด็ดขาด)',
        docRefNo: 'สอ.ตย. 0002/2569',
        overdueInstallments: 4,
        principalDisplay: '[ยอดเงินต้นตัวอย่าง — รอเชื่อม CMS-2]',
        accruedInterestDisplay: '[รอเติมดอกเบี้ยจากระบบสหกรณ์]',
        penaltyDisplay: '[รอตรวจค่าปรับจากระบบสหกรณ์]',
        totalDebtDisplay: '[คำนวณบน CMS-2 หลังเติมดอกเบี้ยจริง]',
        thaiBahtTextDisplay: '[รอแปลงตัวอักษรหลังยอดจริงยืนยันบน CMS-2]',
        commentSlots: buildSampleCommentSlots({
          docRefNo: 'สอ.ตย. 0002/2569',
          memId: '00001',
          displayName: 'สมาชิกตัวอย่าง 01 [SAMPLE DATA]',
          newLoanId: 'PM-SAMPLE-2569-002',
          overdueInstallments: 4,
          letterReason: 'แจ้งเตือนสัญญา พม. ฉบับที่ 2 (แยกจากสัญญาแรกเด็ดขาด)',
        }),
        appendixTableCount: 0,
        signaturePreserved: true,
      },
      {
        newLoanId: 'ORD-SAMPLE-2569-003',
        loanDetailId: 'DTL-ORD-S001-C',
        memId: '00001',
        contractCategory: 'NON_PM',
        isPmOnlyEligible: false,
        blockedReason: 'ล็อกตามกฎ Standalone PM-Only (2026-12-17) — สัญญาสามัญไม่อยู่ในขอบเขต WORK 9',
        contractTypeLabel: 'สัญญาสามัญ (ไม่ใช่ พม.)',
        letterReason: 'ไม่สามารถออกผ่าน WORK 9 Standalone PM-Only',
        docRefNo: 'N/A',
        overdueInstallments: 1,
        principalDisplay: '[ล็อก — นอกขอบเขต PM-Only]',
        accruedInterestDisplay: '[รอเติมดอกเบี้ยจากระบบสหกรณ์]',
        penaltyDisplay: '[รอตรวจค่าปรับจากระบบสหกรณ์]',
        totalDebtDisplay: '[ล็อก — นอกขอบเขต PM-Only]',
        thaiBahtTextDisplay: '[ล็อก — นอกขอบเขต PM-Only]',
        commentSlots: [],
        appendixTableCount: 0,
        signaturePreserved: true,
      },
    ],
  },
  {
    memId: '00002',
    displayName: 'สมาชิกตัวอย่าง 02 [SAMPLE DATA]',
    branchLabel: 'สาขาตัวอย่าง B (SAMPLE-B)',
    statusBadge: 'READ-ONLY SNAPSHOT',
    addressLine1: '123/4 ถ.สาธิต ต.จำลอง อ.เมือง',
    addressLine2: 'จ.เชียงใหม่ [ที่อยู่ตัวอย่าง]',
    postalCode: '50000',
    contracts: [
      {
        newLoanId: 'PM-SAMPLE-2569-014',
        loanDetailId: 'DTL-PM-S002-A',
        memId: '00002',
        contractCategory: 'PM',
        isPmOnlyEligible: true,
        contractTypeLabel: 'เงินกู้ พม. (PM-Only)',
        letterReason: 'แจ้งให้ชำระหนี้เฉพาะราย (ติดต่อไม่ได้/เตรียมส่งพ้น — ตัวอย่าง)',
        docRefNo: 'สอ.ตย. 0014/2569',
        overdueInstallments: 3,
        principalDisplay: '[ยอดเงินต้นตัวอย่าง — รอเชื่อม CMS-2]',
        accruedInterestDisplay: '[รอเติมดอกเบี้ยจากระบบสหกรณ์]',
        penaltyDisplay: '[รอตรวจค่าปรับจากระบบสหกรณ์]',
        totalDebtDisplay: '[คำนวณบน CMS-2 หลังเติมดอกเบี้ยจริง]',
        thaiBahtTextDisplay: '[รอแปลงตัวอักษรหลังยอดจริงยืนยันบน CMS-2]',
        commentSlots: buildSampleCommentSlots({
          docRefNo: 'สอ.ตย. 0014/2569',
          memId: '00002',
          displayName: 'สมาชิกตัวอย่าง 02 [SAMPLE DATA]',
          newLoanId: 'PM-SAMPLE-2569-014',
          overdueInstallments: 3,
          letterReason: 'แจ้งให้ชำระหนี้เฉพาะราย (ติดต่อไม่ได้/เตรียมส่งพ้น — ตัวอย่าง)',
        }),
        appendixTableCount: 0,
        signaturePreserved: true,
      },
      {
        newLoanId: 'EMG-SAMPLE-2569-015',
        loanDetailId: 'DTL-EMG-S002-B',
        memId: '00002',
        contractCategory: 'NON_PM',
        isPmOnlyEligible: false,
        blockedReason: 'ล็อกตามกฎ Standalone PM-Only (2026-12-17) — สัญญาฉุกเฉินไม่อยู่ในขอบเขต WORK 9',
        contractTypeLabel: 'สัญญาฉุกเฉิน (ไม่ใช่ พม.)',
        letterReason: 'ไม่สามารถออกผ่าน WORK 9 Standalone PM-Only',
        docRefNo: 'N/A',
        overdueInstallments: 1,
        principalDisplay: '[ล็อก — นอกขอบเขต PM-Only]',
        accruedInterestDisplay: '[รอเติมดอกเบี้ยจากระบบสหกรณ์]',
        penaltyDisplay: '[รอตรวจค่าปรับจากระบบสหกรณ์]',
        totalDebtDisplay: '[ล็อก — นอกขอบเขต PM-Only]',
        thaiBahtTextDisplay: '[ล็อก — นอกขอบเขต PM-Only]',
        commentSlots: [],
        appendixTableCount: 0,
        signaturePreserved: true,
      },
    ],
  },
  {
    memId: '00003',
    displayName: 'สมาชิกตัวอย่าง 03 [SAMPLE DATA]',
    branchLabel: 'สาขาตัวอย่าง C (SAMPLE-C)',
    statusBadge: 'READ-ONLY SNAPSHOT',
    addressLine1: '55 ถ.ทดลอง ต.ตัวอย่าง อ.หาดใหญ่',
    addressLine2: 'จ.สงขลา [ที่อยู่ตัวอย่าง]',
    postalCode: '90110',
    contracts: [
      {
        newLoanId: 'PM-SAMPLE-2569-027',
        loanDetailId: 'DTL-PM-S003-A',
        memId: '00003',
        contractCategory: 'PM',
        isPmOnlyEligible: true,
        contractTypeLabel: 'เงินกู้ พม. (PM-Only)',
        letterReason: 'แจ้งให้ชำระหนี้เฉพาะราย (ทบทวนก่อนส่ง EMS — ตัวอย่าง)',
        docRefNo: 'สอ.ตย. 0027/2569',
        overdueInstallments: 5,
        principalDisplay: '[ยอดเงินต้นตัวอย่าง — รอเชื่อม CMS-2]',
        accruedInterestDisplay: '[รอเติมดอกเบี้ยจากระบบสหกรณ์]',
        penaltyDisplay: '[รอตรวจค่าปรับจากระบบสหกรณ์]',
        totalDebtDisplay: '[คำนวณบน CMS-2 หลังเติมดอกเบี้ยจริง]',
        thaiBahtTextDisplay: '[รอแปลงตัวอักษรหลังยอดจริงยืนยันบน CMS-2]',
        commentSlots: buildSampleCommentSlots({
          docRefNo: 'สอ.ตย. 0027/2569',
          memId: '00003',
          displayName: 'สมาชิกตัวอย่าง 03 [SAMPLE DATA]',
          newLoanId: 'PM-SAMPLE-2569-027',
          overdueInstallments: 5,
          letterReason: 'แจ้งให้ชำระหนี้เฉพาะราย (ทบทวนก่อนส่ง EMS — ตัวอย่าง)',
        }),
        appendixTableCount: 0,
        signaturePreserved: true,
      },
    ],
  },
];

export function normalizeWork9MemId(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 5);
  return digits.length > 0 ? digits.padStart(5, '0') : '';
}

export interface Work9LookupResult {
  matches: Work9SampleMember[];
  mode: 'exact_memid' | 'free_text' | 'all';
  exactMismatch: boolean;
}

export function lookupWork9Members(
  memId5: string,
  freeText: string,
  members: readonly Work9SampleMember[] = WORK9_SAMPLE_MEMBERS
): Work9LookupResult {
  const cleanDigits = memId5.replace(/\D/g, '').slice(0, 5);
  if (cleanDigits.length === 5) {
    const exact = members.filter((m) => m.memId === cleanDigits);
    return {
      matches: exact,
      mode: 'exact_memid',
      exactMismatch: exact.length === 0,
    };
  }

  const query = freeText.trim().toLowerCase();
  if (query.length > 0) {
    const filtered = members.filter((m) => {
      if (m.memId.toLowerCase().includes(query)) return true;
      if (m.displayName.toLowerCase().includes(query)) return true;
      if (m.branchLabel.toLowerCase().includes(query)) return true;
      return m.contracts.some(
        (c) =>
          c.newLoanId.toLowerCase().includes(query) ||
          c.letterReason.toLowerCase().includes(query)
      );
    });
    return {
      matches: filtered,
      mode: 'free_text',
      exactMismatch: false,
    };
  }

  return {
    matches: [...members],
    mode: 'all',
    exactMismatch: false,
  };
}

export function getVisibleWork9Contracts(
  contracts: readonly Work9SampleContract[],
  showNonPmLocked: boolean
): Work9SampleContract[] {
  if (showNonPmLocked) return [...contracts];
  return contracts.filter((c) => c.contractCategory === 'PM' && c.isPmOnlyEligible);
}

export function canSelectWork9Contract(
  contract: Work9SampleContract | null | undefined
): boolean {
  return Boolean(
    contract &&
      contract.contractCategory === 'PM' &&
      contract.isPmOnlyEligible
  );
}

export function validateWork9AddressLine1(line1: string): {
  length: number;
  maxChars: number;
  valid: boolean;
} {
  const trimmed = line1.trim();
  const maxChars = WORK9_A6_LOCKED_OFFSETS.addressLine1MaxChars;
  return {
    length: trimmed.length,
    maxChars,
    valid: trimmed.length > 0 && trimmed.length <= maxChars,
  };
}

export function isLocalCms2Hostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return normalized === 'localhost' || normalized === '127.0.0.1';
}

export type Work9HandoffStatus =
  | 'BLOCKED_NO_PM_CONTRACT'
  | 'BLOCKED_INCOMPLETE_CHECKLIST'
  | 'BLOCKED_CLOUD_FAIL_CLOSED'
  | 'READY_CMS2_LOCAL_DRYRUN';

export interface Work9PrePrintGateEvaluation {
  passedCount: number;
  totalCount: number;
  allChecklistPassed: boolean;
  canEnableLocalHandoff: boolean;
  handoffStatus: Work9HandoffStatus;
  statusMessage: string;
}

export function evaluateWork9PrePrintGate(
  checkedIds: Record<string, boolean>,
  contract: Work9SampleContract | null,
  isLocalCms2Runtime: boolean
): Work9PrePrintGateEvaluation {
  const totalCount = WORK9_VERIFICATION_GATES.length;
  const passedCount = WORK9_VERIFICATION_GATES.filter((g) => Boolean(checkedIds[g.id])).length;
  const allChecklistPassed = passedCount === totalCount;

  if (!contract || !canSelectWork9Contract(contract)) {
    return {
      passedCount,
      totalCount,
      allChecklistPassed,
      canEnableLocalHandoff: false,
      handoffStatus: 'BLOCKED_NO_PM_CONTRACT',
      statusMessage: 'กรุณาเลือกสัญญา พม. (PM-Only) ที่ใช้งานได้ 1 สัญญาก่อนตรวจสอบส่งต่อ',
    };
  }

  if (!allChecklistPassed) {
    return {
      passedCount,
      totalCount,
      allChecklistPassed: false,
      canEnableLocalHandoff: false,
      handoffStatus: 'BLOCKED_INCOMPLETE_CHECKLIST',
      statusMessage: `ยังตรวจไม่ครบ (${passedCount}/${totalCount} ข้อ) — ปิดกั้นการส่งต่อไว้แบบ Fail-Closed`,
    };
  }

  if (!isLocalCms2Runtime) {
    return {
      passedCount,
      totalCount,
      allChecklistPassed: true,
      canEnableLocalHandoff: false,
      handoffStatus: 'BLOCKED_CLOUD_FAIL_CLOSED',
      statusMessage:
        'Cloud Mode (Fail-Closed): ปิดปุ่มส่งต่อพิมพ์จริงอัตโนมัติ (Paper=0) — คัดลอก JSON Dry-Run ไปรันบน CMS-2 เท่านั้น',
    };
  }

  return {
    passedCount,
    totalCount,
    allChecklistPassed: true,
    canEnableLocalHandoff: true,
    handoffStatus: 'READY_CMS2_LOCAL_DRYRUN',
    statusMessage:
      'พร้อมส่งต่อโหมด Local Dry-Run บน CMS-2 (ยังคง NO_AUTO_PRINT · Paper=0 ไม่สั่งพิมพ์กระดาษอัตโนมัติ)',
  };
}

export interface Work9HandoffPayload {
  workstream: 'WORK9';
  standalonePmOnly: true;
  work4Coupling: false;
  lockRuleDate: string;
  noAutoPrint: true;
  noAutoSendEmail: true;
  noAutoSendSms: true;
  paper: 0;
  sampleDataMode: true;
  Mem_ID: string;
  NewLoanID: string;
  Loan_ID_Detial: string;
  activeOutput: Work9OutputKey;
  outputs: Work9OutputKey[];
  a6Offsets: typeof WORK9_A6_LOCKED_OFFSETS;
  verification: {
    passedCount: number;
    totalCount: number;
    allChecklistPassed: boolean;
  };
  handoffStatus: Work9HandoffStatus;
}

export function buildWork9HandoffPayload(
  member: Work9SampleMember | null,
  contract: Work9SampleContract | null,
  activeOutput: Work9OutputKey,
  checkedIds: Record<string, boolean>,
  isLocalCms2Runtime: boolean
): Work9HandoffPayload {
  const evalResult = evaluateWork9PrePrintGate(checkedIds, contract, isLocalCms2Runtime);
  return {
    workstream: 'WORK9',
    standalonePmOnly: true,
    work4Coupling: false,
    lockRuleDate: WORK9_LOCK_RULE_DATE,
    noAutoPrint: true,
    noAutoSendEmail: true,
    noAutoSendSms: true,
    paper: 0,
    sampleDataMode: true,
    Mem_ID: member?.memId ?? '00000',
    NewLoanID: contract?.newLoanId ?? 'UNSELECTED',
    Loan_ID_Detial: contract?.loanDetailId ?? 'UNSELECTED',
    activeOutput,
    outputs: ['notice', 'cover', 'ems_a6'],
    a6Offsets: WORK9_A6_LOCKED_OFFSETS,
    verification: {
      passedCount: evalResult.passedCount,
      totalCount: evalResult.totalCount,
      allChecklistPassed: evalResult.allChecklistPassed,
    },
    handoffStatus: evalResult.handoffStatus,
  };
}
