export const ZERO_PII_LOCAL_ONLY = true;
export const MAX_PDF_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
export const WORK6_OFFICIAL_FORM_TITLE =
  'มติผ่อนผัน คณะ ชุดที่ 23 — รายการตรวจสอบเอกสาร (CHECKLIST) ประกอบการขอขยายอายุสัญญาหรือผ่อนผัน';

export type Work6ChecklistSectionId = 'section1' | 'section2' | 'section3';
export type Work6ProfessionGroup = 'salaried' | 'self_employed' | 'amway';
export type Work6ItemStatus = 'found' | 'missing' | 'uncertain';
export type Work6RequestType = 'extend_term' | 'deferral';

export interface Work6ChecklistItemDef {
  id: string;
  section: Work6ChecklistSectionId;
  sectionOrder: number;
  title: string;
  subtitle: string;
  professionGroup?: Work6ProfessionGroup;
  requiresGuarantor?: boolean;
  keywords: string[];
  uncertainKeywords?: string[];
}

export interface Work6ChecklistItemState {
  status: Work6ItemStatus;
  pageNote: string;
  note: string;
  matchedByAuto: boolean;
}

export interface Work6PdfPageText {
  pageNumber: number;
  fileName: string;
  text: string;
}

export interface Work6ChecklistSummary {
  totalVisible: number;
  foundCount: number;
  missingCount: number;
  uncertainCount: number;
  isComplete: boolean;
  conclusionLabel: 'เอกสารครบถ้วน' | 'เอกสารไม่ครบ';
}

export interface Work6AutoMatchOutput {
  nextStates: Record<string, Work6ChecklistItemState>;
  scannedImagePages: number[];
  scannedPageCount: number;
}

export const WORK6_STEPS = [
  { step: 1, label: 'เลือกไฟล์เอกสาร' },
  { step: 2, label: 'ตรวจสอบเอกสาร' },
  { step: 3, label: 'ยืนยันผล' },
  { step: 4, label: 'พิมพ์ / บันทึก' },
] as const;

export const WORK6_PROFESSION_OPTIONS: Array<{
  id: Work6ProfessionGroup;
  label: string;
  shortLabel: string;
}> = [
  { id: 'salaried', label: 'พนักงานประจำ', shortLabel: 'พนักงานประจำ' },
  {
    id: 'self_employed',
    label: 'เจ้าของกิจการ / อาชีพอิสระ / เกษตรกร',
    shortLabel: 'กิจการ / อิสระ / เกษตรกร',
  },
  { id: 'amway', label: 'นักธุรกิจแอมเวย์', shortLabel: 'นักธุรกิจแอมเวย์' },
];

export const WORK6_SECTION_META: Record<
  Work6ChecklistSectionId,
  { number: number; title: string; subtitle: string }
> = {
  section1: {
    number: 1,
    title: 'หมวด 1: เอกสารจากผู้กู้ – คู่สมรส',
    subtitle: 'แบบคำขอ บันทึกข้อตกลง บัตรประชาชน ทะเบียนบ้าน และหลักฐานสมรส/หย่า',
  },
  section2: {
    number: 2,
    title: 'หมวด 2: เอกสารแสดงรายได้',
    subtitle: 'แสดงเฉพาะรายการตามกลุ่มอาชีพที่เลือกเพื่อลดการนับขาดผิดพลาด',
  },
  section3: {
    number: 3,
    title: 'หมวด 3: เอกสารประกอบอื่น ๆ',
    subtitle: 'เครดิตบูโรต้นฉบับ เอกสารหน้า 2 และหลักฐานผู้ค้ำประกัน (ถ้ามี)',
  },
};

export const WORK6_CHECKLIST_CATALOG: Work6ChecklistItemDef[] = [
  // หมวด 1: เอกสารจากผู้กู้ – คู่สมรส
  {
    id: 's1-request',
    section: 'section1',
    sectionOrder: 1,
    title: 'แบบคำขอขยายอายุสัญญาหรือผ่อนผัน',
    subtitle: 'แบบฟอร์มคำขอที่ลงนามเรียบร้อยแล้ว · ระบุเหตุผล ความจำเป็น และระยะเวลาผ่อนผัน',
    keywords: ['แบบคำขอ', 'ขอขยายอายุสัญญา', 'คำขอผ่อนผัน', 'เหตุผล', 'ความจำเป็น'],
    uncertainKeywords: ['ผ่อนผัน', 'ขยายอายุ'],
  },
  {
    id: 's1-agreement',
    section: 'section1',
    sectionOrder: 2,
    title: 'บันทึกข้อตกลงขอขยายหรือผ่อนผัน',
    subtitle: 'แบบฟอร์มบันทึกข้อตกลงที่ลงนามเรียบร้อยแล้ว',
    keywords: ['บันทึกข้อตกลง', 'ข้อตกลงขอขยาย', 'ลงนามผู้กู้'],
    uncertainKeywords: ['ข้อตกลง'],
  },
  {
    id: 's1-idcard',
    section: 'section1',
    sectionOrder: 3,
    title: 'สำเนาบัตรประชาชน (ยังไม่หมดอายุ, รับรองสำเนาถูกต้อง)',
    subtitle: 'บัตรประจำตัวประชาชนผู้กู้ และคู่สมรส (ถ้ามี)',
    keywords: ['บัตรประชาชน', 'บัตรประจำตัวประชาชน', 'รับรองสำเนาถูกต้อง'],
    uncertainKeywords: ['ประชาชน', 'บัตรประจำตัว'],
  },
  {
    id: 's1-house',
    section: 'section1',
    sectionOrder: 4,
    title: 'สำเนาทะเบียนบ้าน (รับรองสำเนาถูกต้อง)',
    subtitle: 'พร้อมสำเนาใบเปลี่ยนชื่อ–สกุล (ถ้ามี)',
    keywords: ['ทะเบียนบ้าน', 'รายการเกี่ยวกับที่อยู่', 'ใบเปลี่ยนชื่อ'],
    uncertainKeywords: ['บ้านเลขที่', 'เปลี่ยนสกุล'],
  },
  {
    id: 's1-marriage',
    section: 'section1',
    sectionOrder: 5,
    title: 'สำเนาทะเบียนสมรส / ใบหย่า (ถ้ามี)',
    subtitle: 'หลักฐานสถานภาพสมรสหรือใบสำคัญการหย่า',
    keywords: ['ทะเบียนสมรส', 'ใบสำคัญการสมรส', 'ใบสำคัญการหย่า', 'ใบหย่า'],
    uncertainKeywords: ['คู่สมรส', 'สมรส'],
  },

  // หมวด 2: เอกสารแสดงรายได้ — พนักงานประจำ
  {
    id: 's2-sal-cert',
    section: 'section2',
    sectionOrder: 1,
    professionGroup: 'salaried',
    title: 'หนังสือรับรองเงินเดือน',
    subtitle: 'เอกสารรับรองเงินเดือนและตำแหน่งจากหน่วยงานต้นสังกัด',
    keywords: ['หนังสือรับรองเงินเดือน', 'รับรองเงินเดือน', 'อัตราเงินเดือน'],
    uncertainKeywords: ['เงินเดือน'],
  },
  {
    id: 's2-sal-slip',
    section: 'section2',
    sectionOrder: 2,
    professionGroup: 'salaried',
    title: 'สลิปเงินเดือนล่าสุด 3 เดือน',
    subtitle: 'ใบแจ้งเงินเดือน / รายได้ประจำย้อนหลัง 3 เดือนล่าสุด',
    keywords: ['สลิปเงินเดือน', 'ใบแจ้งเงินเดือน', '3 เดือน'],
    uncertainKeywords: ['รายได้สุทธิ', 'รายรับ'],
  },
  {
    id: 's2-sal-stmt',
    section: 'section2',
    sectionOrder: 3,
    professionGroup: 'salaried',
    title: 'Statement บัญชีเงินเดือนย้อนหลัง 6 เดือน',
    subtitle: 'รายการเดินบัญชีธนาคารรับเงินเดือนย้อนหลัง 6 เดือน',
    keywords: ['รายการเดินบัญชี', 'บัญชีเงินเดือน', 'statement'],
    uncertainKeywords: ['6 เดือน', 'ยอดคงเหลือ'],
  },

  // หมวด 2: เอกสารแสดงรายได้ — เจ้าของกิจการ / อาชีพอิสระ / เกษตรกร
  {
    id: 's2-self-form',
    section: 'section2',
    sectionOrder: 1,
    professionGroup: 'self_employed',
    title: 'แบบฟอร์มแสดงรายได้ตนเอง และรายงานรายรับ–รายจ่าย',
    subtitle: 'แบบรับรองรายได้ตนเองพร้อมสรุปรายรับ–รายจ่ายของกิจการ/เกษตรกรรม',
    keywords: ['แสดงรายได้ตนเอง', 'รายรับ-รายจ่าย', 'รายรับ รายจ่าย'],
    uncertainKeywords: ['รายรับ', 'รายจ่าย'],
  },
  {
    id: 's2-self-stmt',
    section: 'section2',
    sectionOrder: 2,
    professionGroup: 'self_employed',
    title: 'Statement บัญชีเงินฝาก / บัญชีรายรับ',
    subtitle: 'รายการเดินบัญชีหมุนเวียนเงินฝากหรือบัญชีรายรับย้อนหลัง',
    keywords: ['บัญชีเงินฝาก', 'บัญชีรายรับ', 'รายการเดินบัญชี', 'statement'],
    uncertainKeywords: ['ฝาก', 'ถอน'],
  },
  {
    id: 's2-self-other',
    section: 'section2',
    sectionOrder: 3,
    professionGroup: 'self_employed',
    title: 'เอกสารประกอบอื่น (ภาพกิจการ, ใบเสร็จรับเงิน, บัญชีรายจ่ายครัวเรือน ฯลฯ)',
    subtitle: 'หลักฐานยืนยันการประกอบอาชีพและรายจ่ายครัวเรือน',
    keywords: ['ภาพกิจการ', 'ใบเสร็จรับเงิน', 'รายจ่ายครัวเรือน'],
    uncertainKeywords: ['กิจการ', 'ใบเสร็จ'],
  },

  // หมวด 2: เอกสารแสดงรายได้ — นักธุรกิจแอมเวย์
  {
    id: 's2-amway-cert',
    section: 'section2',
    sectionOrder: 1,
    professionGroup: 'amway',
    title: 'หนังสือรับรองรายได้ Amway (ต้นฉบับ) ไม่เกิน 1 เดือน',
    subtitle: 'หนังสือรับรองรายได้จาก Amway ต้นฉบับอายุไม่เกิน 1 เดือน',
    keywords: ['รับรองรายได้ amway', 'amway', 'แอมเวย์'],
    uncertainKeywords: ['ไม่เกิน 1 เดือน'],
  },
  {
    id: 's2-amway-bonus',
    section: 'section2',
    sectionOrder: 2,
    professionGroup: 'amway',
    title: 'สำเนารายงานการจ่ายส่วนลดพิเศษ 6 เดือน',
    subtitle: 'รายงานการจ่ายส่วนลดพิเศษย้อนหลัง 6 เดือน',
    keywords: ['ส่วนลดพิเศษ', 'จ่ายส่วนลดพิเศษ', '6 เดือน'],
    uncertainKeywords: ['ส่วนลด'],
  },
  {
    id: 's2-amway-dream',
    section: 'section2',
    sectionOrder: 3,
    professionGroup: 'amway',
    title: 'สำเนา Dream Sheet (ดรีมชีท) ประจำปี 3 ปี ย้อนหลัง',
    subtitle: 'สรุป Dream Sheet ย้อนหลัง 3 ปี',
    keywords: ['dream sheet', 'ดรีมชีท', '3 ปี'],
    uncertainKeywords: ['ดรีม'],
  },
  {
    id: 's2-amway-accum',
    section: 'section2',
    sectionOrder: 4,
    professionGroup: 'amway',
    title: 'สำเนารายงานเงินสะสมประจำปี 2 ปี ย้อนหลัง + ปัจจุบัน',
    subtitle: 'รายงานเงินสะสมประจำปี 2 ปีย้อนหลังรวมปีปัจจุบัน',
    keywords: ['เงินสะสมประจำปี', 'รายงานเงินสะสม', '2 ปี'],
    uncertainKeywords: ['เงินสะสม'],
  },
  {
    id: 's2-amway-company',
    section: 'section2',
    sectionOrder: 5,
    professionGroup: 'amway',
    title: 'หนังสือรับรอง หจก. + Statement ธนาคาร',
    subtitle: 'หนังสือรับรองห้างหุ้นส่วนจำกัดและรายการเดินบัญชีธนาคาร',
    keywords: ['หจก', 'ห้างหุ้นส่วน', 'statement'],
    uncertainKeywords: ['หนังสือรับรอง'],
  },

  // หมวด 3: เอกสารประกอบอื่น ๆ
  {
    id: 's3-ncb',
    section: 'section3',
    sectionOrder: 1,
    title: 'รายงานเครดิตบูโร (ต้นฉบับ) ไม่เกิน 1 เดือน',
    subtitle: 'ข้อมูลเครดิตแห่งชาติ (NCB) ต้นฉบับอายุไม่เกิน 1 เดือน',
    keywords: ['เครดิตบูโร', 'ข้อมูลเครดิตแห่งชาติ', 'ncb'],
    uncertainKeywords: ['เครดิต', 'บูโร'],
  },
  {
    id: 's3-other2',
    section: 'section3',
    sectionOrder: 2,
    title: 'เอกสารประกอบอื่น ๆ (หน้า 2)',
    subtitle: 'ตารางสรุปภาระหนี้และรายละเอียดคำขอหน้าที่ 2',
    keywords: ['เอกสารประกอบอื่น', 'หน้า 2', 'หน้า2', 'เพิ่มเติม'],
    uncertainKeywords: ['เพิ่มเติม', 'แนบ'],
  },
  {
    id: 's3-guar-id-house',
    section: 'section3',
    sectionOrder: 3,
    requiresGuarantor: true,
    title: 'สำเนาบัตรประชาชน 1 ใบ และสำเนาทะเบียนบ้าน ผู้ค้ำประกัน – คู่สมรส',
    subtitle: 'บัตรประชาชน + ทะเบียนบ้านของผู้ค้ำประกันและคู่สมรสผู้ค้ำ',
    keywords: ['ผู้ค้ำประกัน', 'บัตรประชาชนผู้ค้ำ', 'ทะเบียนบ้านผู้ค้ำ'],
    uncertainKeywords: ['ผู้ค้ำ'],
  },
  {
    id: 's3-guar-marriage-name',
    section: 'section3',
    sectionOrder: 4,
    requiresGuarantor: true,
    title: 'สำเนาทะเบียนสมรส / ใบหย่า และใบเปลี่ยนชื่อ–สกุล ผู้ค้ำประกัน',
    subtitle: 'แนบทั้งหมดที่มีสำหรับผู้ค้ำประกันและคู่สมรส',
    keywords: ['ทะเบียนสมรสผู้ค้ำ', 'ใบหย่าผู้ค้ำ', 'เปลี่ยนชื่อผู้ค้ำ', 'ผู้ค้ำประกัน'],
    uncertainKeywords: ['คู่สมรสผู้ค้ำ', 'ผู้ค้ำ'],
  },
];

export function getVisibleWork6ChecklistItems(
  profession: Work6ProfessionGroup,
  hasGuarantor: boolean
): Work6ChecklistItemDef[] {
  return WORK6_CHECKLIST_CATALOG.filter((item) => {
    if (item.section === 'section2' && item.professionGroup !== profession) {
      return false;
    }
    if (item.requiresGuarantor && !hasGuarantor) {
      return false;
    }
    return true;
  });
}

export function createInitialWork6ItemStates(
  items: Work6ChecklistItemDef[] = WORK6_CHECKLIST_CATALOG
): Record<string, Work6ChecklistItemState> {
  const states: Record<string, Work6ChecklistItemState> = {};
  for (const item of items) {
    states[item.id] = {
      status: 'missing',
      pageNote: '',
      note: '',
      matchedByAuto: false,
    };
  }
  return states;
}

export function cycleWork6ItemStatus(status: Work6ItemStatus): Work6ItemStatus {
  if (status === 'missing') return 'found';
  if (status === 'found') return 'uncertain';
  return 'missing';
}

export function formatPageRanges(pages: number[]): string {
  const unique = Array.from(new Set(pages.filter((p) => Number.isInteger(p) && p > 0))).sort(
    (a, b) => a - b
  );
  if (unique.length === 0) return '';
  const ranges: string[] = [];
  let start = unique[0];
  let end = unique[0];
  for (let i = 1; i < unique.length; i += 1) {
    if (unique[i] === end + 1) {
      end = unique[i];
    } else {
      ranges.push(start === end ? String(start) : `${start}-${end}`);
      start = unique[i];
      end = unique[i];
    }
  }
  ranges.push(start === end ? String(start) : `${start}-${end}`);
  return ranges.join(', ');
}

export function parseFirstPageNumber(pageInput: string, maxPages: number): number | null {
  const match = pageInput.match(/\d+/);
  if (!match) return null;
  const parsed = Number.parseInt(match[0], 10);
  if (!Number.isFinite(parsed) || parsed < 1) return null;
  if (maxPages > 0 && parsed > maxPages) return maxPages;
  return parsed;
}

export function normalizeSearchText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function runLocalKeywordAutoMatch(
  visibleItems: Work6ChecklistItemDef[],
  pagesText: Work6PdfPageText[],
  existingStates?: Record<string, Work6ChecklistItemState>
): Work6AutoMatchOutput {
  const scannedImagePages = pagesText
    .filter((p) => normalizeSearchText(p.text).length < 25)
    .map((p) => p.pageNumber);

  const nextStates: Record<string, Work6ChecklistItemState> = {
    ...(existingStates || {}),
  };

  for (const item of visibleItems) {
    const exactMatchedPages: number[] = [];
    const uncertainMatchedPages: number[] = [];

    for (const page of pagesText) {
      const normalized = normalizeSearchText(page.text);
      if (!normalized) continue;
      if (item.keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
        exactMatchedPages.push(page.pageNumber);
      } else if (
        item.uncertainKeywords?.some((kw) => normalized.includes(kw.toLowerCase()))
      ) {
        uncertainMatchedPages.push(page.pageNumber);
      }
    }

    const prev = nextStates[item.id] ?? {
      status: 'missing' as Work6ItemStatus,
      pageNote: '',
      note: '',
      matchedByAuto: false,
    };

    if (exactMatchedPages.length > 0) {
      const pageRange = formatPageRanges(exactMatchedPages);
      nextStates[item.id] = {
        status: 'found',
        pageNote: pageRange,
        note: prev.note || `พบคำสำคัญในหน้า ${pageRange}`,
        matchedByAuto: true,
      };
    } else if (uncertainMatchedPages.length > 0) {
      const pageRange = formatPageRanges(uncertainMatchedPages);
      nextStates[item.id] = {
        status: 'uncertain',
        pageNote: pageRange,
        note: prev.note || `พบคำใกล้เคียงในหน้า ${pageRange} (โปรดตรวจยืนยัน)`,
        matchedByAuto: true,
      };
    } else {
      nextStates[item.id] = {
        status: scannedImagePages.length === pagesText.length && pagesText.length > 0 ? 'uncertain' : 'missing',
        pageNote: prev.pageNote,
        note:
          scannedImagePages.length === pagesText.length && pagesText.length > 0
            ? prev.note || 'เอกสารสแกนไม่มีชั้นข้อความ — โปรดตรวจสายตาและระบุหน้า'
            : prev.note,
        matchedByAuto: false,
      };
    }
  }

  return {
    nextStates,
    scannedImagePages,
    scannedPageCount: scannedImagePages.length,
  };
}

export function computeWork6ChecklistSummary(
  visibleItems: Work6ChecklistItemDef[],
  itemStates: Record<string, Work6ChecklistItemState>
): Work6ChecklistSummary {
  let foundCount = 0;
  let missingCount = 0;
  let uncertainCount = 0;

  for (const item of visibleItems) {
    const st = itemStates[item.id]?.status ?? 'missing';
    if (st === 'found') foundCount += 1;
    else if (st === 'uncertain') uncertainCount += 1;
    else missingCount += 1;
  }

  const totalVisible = visibleItems.length;
  const isComplete = totalVisible > 0 && missingCount === 0 && uncertainCount === 0;
  return {
    totalVisible,
    foundCount,
    missingCount,
    uncertainCount,
    isComplete,
    conclusionLabel: isComplete ? 'เอกสารครบถ้วน' : 'เอกสารไม่ครบ',
  };
}

export function formatPdfBytesSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Generates clean synthetic Zero-PII 2-page sample extracted text + minimal valid
 * binary PDF bytes so users can test PDF preview, Zoom, Rotate, View-Page, and
 * Auto-Check entirely in browser memory with zero network calls or real PII.
 */
export function createSyntheticDemoPdfPages(): Work6PdfPageText[] {
  return [
    {
      pageNumber: 1,
      fileName: 'SYNTHETIC_WORK6_SAMPLE_2PAGES.pdf',
      text: [
        '[SAMPLE DATA] CRD WORK 6 — Packet REQ-SAMPLE-2569-001',
        'แบบคำขอขยายอายุสัญญาหรือผ่อนผัน เหตุผล ความจำเป็น',
        'บันทึกข้อตกลงขอขยายหรือผ่อนผัน ลงนามผู้กู้เรียบร้อยแล้ว',
        'สำเนาบัตรประชาชน รับรองสำเนาถูกต้อง สำเนาทะเบียนบ้าน',
        'หนังสือรับรองเงินเดือน สลิปเงินเดือนล่าสุด 3 เดือน',
      ].join(' '),
    },
    {
      pageNumber: 2,
      fileName: 'SYNTHETIC_WORK6_SAMPLE_2PAGES.pdf',
      text: [
        '[SAMPLE DATA] CRD WORK 6 — Page 2 Supporting Documents',
        'Statement บัญชีเงินเดือนย้อนหลัง 6 เดือน รายการเดินบัญชี',
        'รายงานเครดิตบูโร (NCB) ต้นฉบับ ไม่เกิน 1 เดือน',
        'เอกสารประกอบอื่น (หน้า 2) สรุปภาระหนี้แยกตามสัญญา',
      ].join(' '),
    },
  ];
}

export function buildMinimalSyntheticPdfBytes(): Uint8Array {
  const makeStream = (lines: string[]) => {
    const escaped = lines
      .map((line, idx) => `(${line.replace(/[()\\]/g, '')}) Tj 0 ${idx === 0 ? -24 : -18} Td`)
      .join(' ');
    return `BT /F1 13 Tf 54 740 Td ${escaped} ET`;
  };

  const s1 = makeStream([
    '[SAMPLE DATA] CRD WORK 6 - DOCUMENT CHECKLIST PACKET',
    'Request Ref: REQ-SAMPLE-2569-001 (Zero-PII Demo)',
    'Page 1: Deferral Request Form & Signed Agreement',
    'Borrower Citizen ID Copy + House Registration Copy',
    'Salary Certificate + 3-Month Payslip Summary',
    'Local Browser Memory Preview Only - Zero Cloud Upload',
  ]);
  const s2 = makeStream([
    '[SAMPLE DATA] CRD WORK 6 - SUPPORTING EVIDENCE PAGE 2',
    'Page 2: 6-Month Bank Salary Statement Summary',
    'Credit Bureau Original Report (Within 1 Month)',
    'Additional Contract Breakdown Sheet (Page 2)',
    'Status: Ready for Officer Checklist Verification',
  ]);

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n',
    '4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n',
    `5 0 obj\n<< /Length ${s1.length} >>\nstream\n${s1}\nendstream\nendobj\n`,
    `6 0 obj\n<< /Length ${s2.length} >>\nstream\n${s2}\nendstream\nendobj\n`,
    '7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}
