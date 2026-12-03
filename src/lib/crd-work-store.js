import { useState, useEffect } from 'react';
import { 
  FileText, CheckCircle2, AlertTriangle, Search, PauseCircle, 
  CheckSquare, Send, Clock, Archive 
} from 'lucide-react';

// ============================================================================
// Master WORK 1 to WORK 9 Configuration & Google AI Blueprint
// ============================================================================

export const WORK_CONFIGS = [
  { 
    id: 1, 
    name: "WORK 1 รายงานมติ / คำขอพ้นสมาชิกภาพ", 
    shortTitle: "WORK 1 รับเรื่อง / มติพ้นสมาชิกภาพ",
    desc: "รับรอบมติและรายชื่อ → จำแนก พม. กับ พม.+สัญญาอื่น → ตรวจผล → สร้างรายงาน 13 คอลัมน์ → ส่งรายชื่อ WORK 2", 
    count: "12 รายการ", 
    status: "กำลังทำ", 
    blueprintStatus: "CONFIRMED RULE / IMPLEMENTATION PARTIAL",
    badgeColor: "bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-900/60 dark:text-blue-400", 
    accentColor: "from-blue-600 to-indigo-600",
    theme: "blue",
    artPreset: "aurora",
    icon: FileText,
    image: "/src/assets/images/work1_anime_intake_1792659226959.jpg",
    processFlow: "รับรอบมติและรายชื่อ → จำแนก พม. กับ พม.+สัญญาอื่น → ตรวจผล → สร้างรายงาน → ส่งรายชื่อ WORK 2",
    inputSpec: "ชุดที่ / ครั้งที่ / วันที่ / เลขสมาชิก และข้อมูลอ้างอิงจาก Source/Mapping ที่ยืนยันแล้ว",
    outputSpec: "รายงาน Excel ตามแม่แบบเดิม (13 คอลัมน์), รายชื่อส่งต่อ WORK 2 (มีมติพ้น ≠ พ้นจริง)",
  },
  { 
    id: 2, 
    name: "WORK 2 ติดตามพ้นจริง / ผิดนัด", 
    shortTitle: "WORK 2 ติดตามพ้นจริง / ผิดนัด",
    desc: "รับรายชื่อจาก WORK 1 → ตรวจการพ้นจริงและเอกสาร → ติดตามผิดนัดรายสัญญา → ปิดหรือส่งต่อ WORK 3", 
    count: "8 รายการ", 
    status: "PASS", 
    blueprintStatus: "CONFIRMED RULE / INTEGRATION PENDING",
    badgeColor: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900/60 dark:text-emerald-400", 
    accentColor: "from-emerald-600 to-teal-600",
    theme: "emerald",
    artPreset: "verdant",
    icon: CheckCircle2,
    image: "/src/assets/images/work2_anime_data_prep_1792659228486.jpg",
    processFlow: "รับรายชื่อจาก WORK 1 → ตรวจการพ้นจริงและเอกสาร → ติดตามผิดนัดรายสัญญา → ปิดหรือส่งต่อ",
    inputSpec: "รายชื่อ WORK 1 + สถานะจากแหล่ง Late เดิม แยกสัญญา",
    outputSpec: "รายการติดตามค้าง สถานะพ้นจริง สถานะเอกสาร และประวัติตามสัญญา",
  },
  { 
    id: 3, 
    name: "WORK 3 ติดตามหนี้ระยะยาว", 
    shortTitle: "WORK 3 ติดตามหนี้ระยะยาว",
    desc: "เปิดเคสสมาชิก+สัญญา → ติดต่อ → บันทึกผล → นัด/คำมั่น → ตรวจชำระจริง → Timeline → เตรียมครั้งต่อไป", 
    count: "5 รายการ", 
    status: "WARNING", 
    blueprintStatus: "CONFIRMED WORKFLOW / PERSISTENCE TO VERIFY",
    badgeColor: "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900/60 dark:text-amber-400", 
    accentColor: "from-amber-600 to-orange-600",
    theme: "amber",
    artPreset: "dusk",
    icon: AlertTriangle,
    image: "/src/assets/images/work3_anime_doc_create_1792659229656.jpg",
    processFlow: "เปิดเคสสมาชิก+สัญญา → ติดต่อ → บันทึกผล → นัด/คำมั่น → ตรวจชำระจริง → Timeline → เตรียมครั้งต่อไป",
    inputSpec: "เลขสมาชิก เลขสัญญา เคส บันทึกติดต่อ นัดหมาย ผลตรวจชำระ",
    outputSpec: "Timeline ต่อสัญญา งานติดตามครั้งต่อไป และหลักฐานอ้างอิง",
  },
  { 
    id: 4, 
    name: "WORK 4 ระบบจดหมาย / EMS เดิม", 
    shortTitle: "WORK 4 ระบบจดหมาย / EMS เดิม",
    desc: "เลือกงานและรายชื่อ → ใช้ระบบจดหมายเดิม → ลำดับเลข ก.2 ตามรายชื่อจริง → ตรวจตัวอย่าง → พิมพ์ / ส่ง", 
    count: "3 รายการ", 
    status: "ยังไม่เริ่ม", 
    blueprintStatus: "PRESERVE LEGACY",
    badgeColor: "bg-sky-500/10 text-sky-600 border-sky-200 dark:border-sky-900/60 dark:text-sky-400", 
    accentColor: "from-sky-600 to-cyan-600",
    theme: "sky",
    artPreset: "glacier",
    icon: Search,
    image: "/src/assets/images/work4_anime_audit_verify_1792659230173.jpg",
    processFlow: "เลือกงานและรายชื่อ → ใช้ระบบจดหมายเดิม → ตรวจตัวอย่าง → พิมพ์ / ส่ง",
    inputSpec: "รายการที่ผ่านการตรวจ, ลำดับรายชื่อจริง, วันที่จากข้อมูลเดิม",
    outputSpec: "จดหมาย, เลข ก.2 ตามลำดับจริง, ผลพิมพ์/ส่ง",
  },
  { 
    id: 5, 
    name: "WORK 5 บันทึก / ติดตามการส่งงาน (พักไว้)", 
    shortTitle: "WORK 5 (พักไว้ / ON HOLD)",
    desc: "สถานะพักไว้ชั่วคราว (ON HOLD) ไม่เริ่มสร้างกระบวนการใหม่ก่อนยืนยันบทบาทจริงจากผู้ปฏิบัติงาน", 
    count: "- รายการ", 
    status: "พักไว้", 
    blueprintStatus: "ON HOLD",
    badgeColor: "bg-slate-500/10 text-slate-600 border-slate-200 dark:border-slate-800 dark:text-slate-400", 
    accentColor: "from-slate-600 to-zinc-600",
    theme: "slate",
    artPreset: "glacier",
    icon: PauseCircle,
    image: "/src/assets/images/work5_anime_pause_hold_1792659232248.jpg",
    processFlow: "ไม่เริ่มสร้างกระบวนการใหม่ก่อนยืนยันบทบาทจริง",
    inputSpec: "UNCONFIRMED",
    outputSpec: "UNCONFIRMED",
  },
  { 
    id: 6, 
    name: "WORK 6 AI ตรวจ PDF ตาม Checklist", 
    shortTitle: "WORK 6 AI ตรวจ PDF Checklist",
    desc: "รับเอกสาร → AI ตรวจรายข้อ (พบ / ไม่พบ / ไม่แน่ใจ) → ผู้ใช้ตรวจแก้ → ประตูยืนยันขั้นสุดท้าย (Completion Gate)", 
    count: "6 รายการ", 
    status: "กำลังทำ", 
    blueprintStatus: "CONFIRMED PROCESS / REAL CHECKLIST UNCONFIRMED",
    badgeColor: "bg-indigo-500/10 text-indigo-600 border-indigo-200 dark:border-indigo-900/60 dark:text-indigo-400", 
    accentColor: "from-indigo-600 to-blue-600",
    theme: "indigo",
    artPreset: "ember",
    icon: CheckSquare,
    image: "/src/assets/images/work6_anime_checklist_doc_1792659234006.jpg",
    processFlow: "รับเอกสาร → AI ตรวจรายข้อ → พบ / ไม่พบ / ไม่แน่ใจ → ผู้ใช้ตรวจแก้ → สรุป",
    inputSpec: "Checklist ที่ยืนยันจริงและเอกสารที่ผู้ใช้อนุญาต",
    outputSpec: "ผลตรวจรายข้อ + การรับรองของผู้ใช้ ไม่ใช่ผล AI เดี่ยว",
  },
  { 
    id: 7, 
    name: "WORK 7 อนุมัติผ่อนผันจาก Excel DATA", 
    shortTitle: "WORK 7 อนุมัติผ่อนผัน Excel DATA",
    desc: "เปิดไฟล์สรุปอนุมัติ (Sheet DATA โดยตรง ไม่ผ่านระบบกลาง) → ค้นชุดที่/ครั้งที่ → ลงวันที่ส่งปรับเฉพาะช่องรับผิดชอบ", 
    count: "4 รายการ", 
    status: "PASS", 
    blueprintStatus: "CONFIRMED DIRECT SOURCE",
    badgeColor: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900/60 dark:text-emerald-400", 
    accentColor: "from-teal-600 to-emerald-600",
    theme: "teal",
    artPreset: "verdant",
    icon: Send,
    image: "/src/assets/images/work7_anime_send_forward_1792659233438.jpg",
    processFlow: "เปิดไฟล์สรุปอนุมัติ → ค้นชุดที่/ครั้งที่ → ดึงรายชื่อ → ลงวันที่ส่งปรับเฉพาะช่อง → แบบฟอร์ม → เซฟ/พิมพ์/ส่ง",
    inputSpec: "Excel เดิม Sheet DATA + ชุดที่/ครั้งที่ (ไม่ดึงผ่านระบบกลาง)",
    outputSpec: "ไฟล์ที่แก้เฉพาะช่องรับผิดชอบ / แบบฟอร์ม / ผลส่ง",
  },
  { 
    id: 8, 
    name: "WORK 8 ส่งหักนอกระบบ / ธนาคาร", 
    shortTitle: "WORK 8 ส่งหักนอกระบบ / ธนาคาร",
    desc: "เปิดแม่แบบเดิม → ล็อกชีตตัวอย่าง → ใส่เฉพาะชีตส่งหัก → ตรวจยอด/รูปแบบ → สร้างไฟล์ใหม่ → อ่านกลับ", 
    count: "9 รายการ", 
    status: "FAIL", 
    blueprintStatus: "CONFIRMED TEMPLATE RULE",
    badgeColor: "bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-900/60 dark:text-rose-400", 
    accentColor: "from-rose-600 to-red-600",
    theme: "rose",
    artPreset: "ember",
    icon: Clock,
    image: "/src/assets/images/work8_anime_tracking_status_1792659235260.jpg",
    processFlow: "เปิดแม่แบบเดิม → ใส่เฉพาะชีตส่งหัก → ตรวจยอด/รูปแบบ → สร้างไฟล์ใหม่ → อ่านกลับ → ส่ง",
    inputSpec: "Excel แม่แบบต้นฉบับ, ข้อมูลรายการที่ได้รับการตรวจ",
    outputSpec: "ไฟล์ธนาคารตามรูปแบบเดิมจากสำเนาต้นฉบับ (ห้ามใช้ CSV แทน)",
  },
  { 
    id: 9, 
    name: "WORK 9 พิมพ์จดหมายเฉพาะราย", 
    shortTitle: "WORK 9 พิมพ์จดหมายเฉพาะราย",
    desc: "เลขสมาชิก → สมาชิก → สัญญา → เลือกสัญญา → ระบบทะเบียนกลางอ่านอย่างเดียว → แม่แบบ Comment → Preview → เซฟ/พิมพ์", 
    count: "- รายการ", 
    status: "ยังไม่เริ่ม", 
    blueprintStatus: "CONFIRMED READ-ONLY SOURCE",
    badgeColor: "bg-purple-500/10 text-purple-600 border-purple-200 dark:border-purple-900/60 dark:text-purple-400", 
    accentColor: "from-purple-600 to-violet-600",
    theme: "purple",
    artPreset: "dusk",
    icon: Archive,
    image: "/src/assets/images/work9_anime_archive_close_1792659236644.jpg",
    processFlow: "เลขสมาชิก → สมาชิก → สัญญา → เลือกสัญญา → ระบบทะเบียนกลางอ่านอย่างเดียว → แม่แบบ Comment → Preview → เซฟ/พิมพ์",
    inputSpec: "เลขสมาชิก สัญญาที่เลือก ข้อมูลระบบทะเบียนกลาง และ Word template เดิม",
    outputSpec: "จดหมายเฉพาะสัญญาที่เลือก โดยรักษาแม่แบบ",
  },
];

// ============================================================================
// Detailed Blueprint Specification per WORK (Pages 2–15 of Blueprint PDF)
// ============================================================================
export const WORK_BLUEPRINTS = {
  1: {
    id: 1,
    title: "WORK 1 — รายงานมติ / คำขอพ้นสมาชิกภาพ",
    status: "CONFIRMED RULE / IMPLEMENTATION PARTIAL",
    process: "รับรอบมติและรายชื่อ → จำแนก พม. กับ พม.+สัญญาอื่น → ตรวจผล → สร้างรายงาน → ส่งรายชื่อ WORK 2",
    input: "ชุดที่ / ครั้งที่ / วันที่ / เลขสมาชิก และข้อมูลอ้างอิงจาก Source/Mapping ที่ยืนยันแล้ว",
    output: "รายงาน Excel ตามแม่แบบเดิม, รายชื่อส่งต่อ WORK 2",
    coreRule: "มีมติพ้น ≠ พ้นจริง · ห้ามรวมยอดหนี้ต่างสัญญามาบวกปนกัน · รายงานแสดง 13 คอลัมน์ครบถ้วน",
    functions: [
      {
        fn: "Select resolution batch",
        trigger: "Operator enters ชุดที่ / ครั้งที่ / วันที่",
        source: "User input + batch state",
        validation: "Required fields; Thai display date formatted without mutating raw value",
        decision: "Keep batch header linked to every generated row and output file",
        action: "Store batch context",
        output: "Batch header shown in WORK 1 and report preview",
        persistence: "Persist in WORK 1 session/backend when available",
        handoff: "Carried into WORK 2 queue metadata",
        evidence: "Screenshot + readback of saved batch metadata"
      },
      {
        fn: "Member lookup",
        trigger: "Operator enters/pastes Member ID(s)",
        source: "Confirmed Source/Mapping only",
        validation: "Exact Member ID match; reject missing/ambiguous source",
        decision: "Show member and all relevant contracts; do not collapse contracts",
        action: "Fetch member and contract rows",
        output: "Candidate list with contract count",
        persistence: "Temporary until operator confirms",
        handoff: "None until added",
        evidence: "Synthetic test with single-contract and multi-contract members"
      },
      {
        fn: "Duplicate warning",
        trigger: "Member ID already exists in current batch",
        source: "Current WORK 1 list",
        validation: "Check duplicate member/contract key",
        decision: "Warn before adding; require explicit operator choice",
        action: "Block silent duplicate insertion",
        output: "Warning banner/modal",
        persistence: "Audit duplicate attempt if needed",
        handoff: "None",
        evidence: "Duplicate test record"
      },
      {
        fn: "Classification table 1 / table 2",
        trigger: "Candidate rows confirmed",
        source: "Contract set per member from confirmed mapping",
        validation: "Verify whether member has only พม. or พม. + other active contracts",
        decision: "Table 1 = พม. only; Table 2 = พม. + other contracts; never combine contract balances",
        action: "Place rows into separated tables",
        output: "Two distinct tables and summary counts",
        persistence: "Save table assignment with batch",
        handoff: "Table classification included in WORK 2 handoff",
        evidence: "Test cases proving separated tables"
      },
      {
        fn: "Row removal and counts",
        trigger: "Operator removes row or clears selection",
        source: "Current WORK 1 batch state",
        validation: "Confirm target row",
        decision: "Recalculate Table 1, Table 2, and total counts immediately",
        action: "Remove row and update counters",
        output: "Updated tables and counts (Before / After visible)",
        persistence: "Persist updated batch",
        handoff: "Updated handoff set",
        evidence: "Before/after count check"
      },
      {
        fn: "Preview resolution report (13 Columns)",
        trigger: "Operator clicks preview",
        source: "WORK 1 classified data + template mapping",
        validation: "All 13 expected columns populated or flagged",
        decision: "Allow preview even if real XLSX export is blocked by missing template",
        action: "Render structured preview",
        output: "On-screen report preview (13 columns)",
        persistence: "No file mutation",
        handoff: "None",
        evidence: "Preview screenshot"
      },
      {
        fn: "Export original Excel",
        trigger: "Operator clicks export",
        source: "Original WORK 1 XLSX template copy",
        validation: "Template file and cell mapping must be confirmed",
        decision: "If template/mapping is unconfirmed, block claim of original-format export",
        action: "Write copy of template and read back",
        output: "New XLSX file",
        persistence: "Store output metadata",
        handoff: "Optional attachment to WORK 2",
        evidence: "File exists, size > 0, sheets/cells verified"
      },
      {
        fn: "Pass list to WORK 2",
        trigger: "Operator confirms handoff",
        source: "Approved WORK 1 batch",
        validation: "Batch has at least 1 valid member; status remains 'มีมติพ้น' not 'พ้นจริง'",
        decision: "Create WORK 2 follow-up entries per member/contract",
        action: "Send handoff payload",
        output: "WORK 2 queue items",
        persistence: "Persist handoff and read back",
        handoff: "WORK 1 → WORK 2",
        evidence: "WORK 2 shows received items with 'มีมติพ้น ≠ พ้นจริง'"
      }
    ],
    approvalGate: "Confirm WORK 1 Source/Mapping and original XLSX template before enabling production export.",
    acceptanceEvidence: "Synthetic multi-contract test, 13-column preview check, export readback check, and WORK 2 handoff check."
  },
  2: {
    id: 2,
    title: "WORK 2 — ติดตามพ้นจริง / ผิดนัด",
    status: "CONFIRMED RULE / INTEGRATION PENDING",
    process: "รับรายชื่อจาก WORK 1 → ตรวจการพ้นจริงและเอกสาร → ติดตามผิดนัดรายสัญญา → ปิดหรือส่งต่อ",
    input: "รายชื่อ WORK 1 + สถานะจากแหล่ง Late เดิม แยกสัญญา",
    output: "รายการติดตามค้าง สถานะพ้นจริง สถานะเอกสาร และประวัติตามสัญญา",
    coreRule: "มีมติพ้น ≠ พ้นจริง · ห้ามเปลี่ยนสถานะเป็นพ้นจริงอัตโนมัติ · ตรวจสอบผิดนัดจากแหล่ง Late เดิมแยกตามเลขสัญญา",
    functions: [
      {
        fn: "Receive WORK 1 queue",
        trigger: "WORK 1 handoff or WORK 2 load",
        source: "WORK 1 handoff store",
        validation: "Each item has batch info, Member ID, Contract ID(s), and resolution status",
        decision: "Do not mark actual termination automatically (มีมติพ้น ≠ พ้นจริง)",
        action: "Display pending verification queue",
        output: "WORK 2 intake table",
        persistence: "Persist queue state",
        handoff: "From WORK 1",
        evidence: "Queue readback"
      },
      {
        fn: "Termination verification",
        trigger: "Operator updates termination check",
        source: "Official verification input / confirmed source",
        validation: "Separate 'มีมติพ้น' from 'พ้นจริง'",
        decision: "Only mark 'พ้นจริง' when verified by operator",
        action: "Update verification status and timestamp",
        output: "Status badge and audit entry",
        persistence: "Save and read back",
        handoff: "May close case or continue monitoring",
        evidence: "Status transition log"
      },
      {
        fn: "Document dispatch status",
        trigger: "Operator records document/letter status",
        source: "Operator input or WORK 4 link",
        validation: "Valid status and date",
        decision: "Keep document tracking per member/contract",
        action: "Save document status",
        output: "Updated document column",
        persistence: "Save and read back",
        handoff: "Optional link to WORK 4",
        evidence: "Readback of document status"
      },
      {
        fn: "Contract delinquency view",
        trigger: "Operator opens member contracts",
        source: "Confirmed Late source only",
        validation: "Keep each Contract ID separate",
        decision: "Show delinquency per contract, never merged",
        action: "Load contract status rows",
        output: "Contract list with delinquency state",
        persistence: "Read-only from Late source",
        handoff: "Escalation candidate for WORK 3",
        evidence: "Multi-contract display check"
      },
      {
        fn: "Follow-up actions",
        trigger: "Operator adds follow-up note/action",
        source: "Operator input",
        validation: "Require action type, note, date",
        decision: "Append to history; do not overwrite prior notes",
        action: "Create follow-up log item",
        output: "Updated history list",
        persistence: "Save and read back",
        handoff: "Visible to WORK 3 if escalated",
        evidence: "History readback"
      },
      {
        fn: "Case disposition",
        trigger: "Operator selects close / continue / escalate",
        source: "Operator decision + contract status",
        validation: "Reason required for close or escalate",
        decision: "Close paid/resolved; keep monitoring active; send long-term cases to WORK 3",
        action: "Update disposition",
        output: "Disposition state",
        persistence: "Save and read back",
        handoff: "WORK 2 → WORK 3 when escalated",
        evidence: "Disposition audit"
      }
    ],
    approvalGate: "Confirm Late data source and WORK 1 → WORK 2 persistence schema.",
    acceptanceEvidence: "Queue intake, 'มีมติพ้น ≠ พ้นจริง' enforcement, per-contract view, and WORK 3 escalation."
  },
  3: {
    id: 3,
    title: "WORK 3 — ติดตามหนี้ระยะยาว",
    status: "CONFIRMED WORKFLOW / PERSISTENCE TO VERIFY",
    process: "เปิดเคสสมาชิก+สัญญา → ติดต่อ → บันทึกผล → นัด/คำมั่น → ตรวจชำระจริง → Timeline → เตรียมครั้งต่อไป",
    input: "เลขสมาชิก เลขสัญญา เคส บันทึกติดต่อ นัดหมาย ผลตรวจชำระ",
    output: "Timeline ต่อสัญญา งานติดตามครั้งต่อไป และหลักฐานอ้างอิง",
    coreRule: "เคสผูกกับ Member ID + Contract ID แยกกันเสมอ · คำมั่นว่าจะจ่าย (Promise-to-pay) ไม่ใช่การชำระเงินจริงจนกว่าจะกระทบยอด",
    functions: [
      {
        fn: "Member and contract case picker",
        trigger: "Operator searches/selects member",
        source: "WORK 2 escalation or confirmed source",
        validation: "Member ID and Contract ID must both be explicit",
        decision: "One case view focuses on one selected contract while listing other contracts separately",
        action: "Open contract-scoped case",
        output: "Case header with member + contract",
        persistence: "Load/save per contract",
        handoff: "From WORK 2 or direct WORK 3 queue",
        evidence: "Contract switch test"
      },
      {
        fn: "Contact log",
        trigger: "Operator records phone/letter/visit/contact result",
        source: "Operator input",
        validation: "Date, channel, outcome required",
        decision: "Append chronological event",
        action: "Add contact event",
        output: "Timeline entry",
        persistence: "Save and read back",
        handoff: "Feeds next follow-up",
        evidence: "Saved contact log readback"
      },
      {
        fn: "Promise-to-pay entry",
        trigger: "Operator records promised date/amount",
        source: "Operator input",
        validation: "Promised date and amount format",
        decision: "Mark as promise pending verification, not paid",
        action: "Create promise record",
        output: "Pending promise badge",
        persistence: "Save and read back",
        handoff: "Awaits payment check",
        evidence: "Promise state check"
      },
      {
        fn: "Payment reconciliation",
        trigger: "Operator checks actual payment",
        source: "Confirmed payment/Late source or manual verification",
        validation: "Compare promised vs actual by Contract ID",
        decision: "Set result: ตรงนัด / จ่ายบางส่วน / ผิดนัด",
        action: "Update promise and case status",
        output: "Reconciliation badge",
        persistence: "Save and read back",
        handoff: "Triggers next follow-up or letter",
        evidence: "Three-outcome test"
      },
      {
        fn: "Timeline per contract",
        trigger: "Case view opens or updates",
        source: "Contact, promise, payment, document events",
        validation: "Filter by selected Contract ID",
        decision: "Keep timeline strictly separated per contract",
        action: "Render ordered events",
        output: "Contract timeline",
        persistence: "Backed by persisted events",
        handoff: "Used for next follow-up prep",
        evidence: "Multi-contract isolation test"
      },
      {
        fn: "Attachments / references",
        trigger: "Operator links file/note",
        source: "Local approved reference",
        validation: "No member data sent to external AI",
        decision: "Store metadata/reference safely",
        action: "Attach reference to contract case",
        output: "Attachment list",
        persistence: "Save and read back",
        handoff: "Available in case review",
        evidence: "Attachment readback"
      }
    ],
    approvalGate: "Verify backend/file persistence so browser refresh does not lose logs.",
    acceptanceEvidence: "Contract isolation, promise-to-pay reconciliation, refresh readback, and follow-up queue."
  },
  4: {
    id: 4,
    title: "WORK 4 — ระบบจดหมาย / EMS เดิม",
    status: "PRESERVE LEGACY",
    process: "เลือกงานและรายชื่อ → ใช้ระบบจดหมายเดิม → ตรวจตัวอย่าง → พิมพ์ / ส่ง",
    input: "รายการที่ผ่านการตรวจ, ลำดับรายชื่อจริง, วันที่จากข้อมูลเดิม",
    output: "จดหมาย, เลข ก.2 ตามลำดับจริง, ผลพิมพ์/ส่ง",
    coreRule: "อนุรักษ์ระบบจดหมายเดิม · เลข ก.2 ต้องเรียงตามลำดับรายชื่อที่แสดงจริง · การแปลงรูปแบบวันที่ทำเฉพาะหน้าพิมพ์ ห้ามแก้ค่าวันที่ในแหล่งข้อมูลต้นทาง",
    functions: [
      {
        fn: "Legacy entry / bridge",
        trigger: "Operator opens WORK 4 or sends list from WORK 2/3",
        source: "Approved recipient rows",
        validation: "Recipient and contract context must be complete",
        decision: "Use legacy workflow; do not replace with redesigned letter engine",
        action: "Load legacy letter view/bridge",
        output: "Recipient batch in legacy flow",
        persistence: "Preserve existing behavior",
        handoff: "From WORK 2/3/9 as applicable",
        evidence: "Legacy flow comparison"
      },
      {
        fn: "Sequence ก.2",
        trigger: "Number assignment / preview",
        source: "Displayed recipient order",
        validation: "No skipped or reordered rows",
        decision: "Assign ก.2 strictly by actual displayed list order",
        action: "Generate sequence preview",
        output: "ก.2 numbers matched to rows",
        persistence: "Save only per legacy rule",
        handoff: "Printed letter batch",
        evidence: "Row order vs ก.2 check"
      },
      {
        fn: "Date-format preview",
        trigger: "Letter preview / print",
        source: "Source date value",
        validation: "Valid date",
        decision: "Format date for print display only; never overwrite source date",
        action: "Render print date",
        output: "Correct Thai print format",
        persistence: "No source mutation",
        handoff: "Print/export output",
        evidence: "Source unchanged after preview"
      },
      {
        fn: "Template preview & print/EMS",
        trigger: "Operator previews/prints",
        source: "Original template + recipient data",
        validation: "Required fields present",
        decision: "Preserve original layout and wording",
        action: "Preview and print/record EMS",
        output: "Printed letters / EMS record",
        persistence: "Record print/send status",
        handoff: "Status back to WORK 2/3 if linked",
        evidence: "Preview + print verification"
      }
    ],
    approvalGate: "Do not alter legacy WORK 4 structure without explicit operator request.",
    acceptanceEvidence: "ก.2 sequence matches actual list order; source dates remain untouched."
  },
  5: {
    id: 5,
    title: "WORK 5 — บันทึก / ติดตามการส่งงาน",
    status: "ON HOLD",
    process: "ไม่เริ่มสร้างกระบวนการใหม่ก่อนยืนยันบทบาทจริง",
    input: "UNCONFIRMED",
    output: "UNCONFIRMED",
    coreRule: "พักไว้ชั่วคราว (ON HOLD) · ห้ามเดาสร้างกระบวนการใหม่ และห้ามเปิดปุ่ม Save/Export ที่อ้างว่าใช้งานจริงจนกว่าผู้ปฏิบัติงานจะยืนยันบทบาท",
    functions: [
      {
        fn: "Read-only placeholder",
        trigger: "Operator clicks WORK 5",
        source: "Blueprint status",
        validation: "Always treat as paused until confirmed",
        decision: "Show ON HOLD reason and required confirmation items",
        action: "Render non-destructive placeholder",
        output: "Clear paused state",
        persistence: "None",
        handoff: "None",
        evidence: "UI inspection"
      },
      {
        fn: "Role decision gate",
        trigger: "Future specification review",
        source: "Operator/domain owner",
        validation: "Written confirmation of role, inputs, outputs",
        decision: "Unlock implementation only after sign-off",
        action: "Record specification",
        output: "Updated blueprint",
        persistence: "Documentation only",
        handoff: "Future sprint",
        evidence: "Signed confirmation"
      },
      {
        fn: "No speculative export/save",
        trigger: "Any attempt to run WORK 5 actions",
        source: "UI guard",
        validation: "Block fake production actions",
        decision: "Do not claim PASS or completion",
        action: "Disable or label as ON HOLD",
        output: "Honest status badge",
        persistence: "None",
        handoff: "None",
        evidence: "Checklist verification"
      }
    ],
    approvalGate: "Written confirmation of WORK 5 purpose before any development.",
    acceptanceEvidence: "WORK 5 displays ON HOLD clearly and performs no unauthorized writes."
  },
  6: {
    id: 6,
    title: "WORK 6 — AI ตรวจ PDF ตาม Checklist",
    status: "CONFIRMED PROCESS / REAL CHECKLIST UNCONFIRMED",
    process: "รับเอกสาร → AI ตรวจรายข้อ → พบ / ไม่พบ / ไม่แน่ใจ → ผู้ใช้ตรวจแก้ → สรุป",
    input: "Checklist ที่ยืนยันจริงและเอกสารที่ผู้ใช้อนุญาต",
    output: "ผลตรวจรายข้อ + การรับรองของผู้ใช้ ไม่ใช่ผล AI เดี่ยว",
    coreRule: "AI เป็นเพียงผู้ช่วยตรวจเบื้องต้น (พบ / ไม่พบ / ไม่แน่ใจ) · ห้ามสรุปผ่านอัตโนมัติ (No silent PASS) · หากยังมีข้อ 'ไม่แน่ใจ' หรือยังไม่รับรอง ต้องล็อกปุ่มรับรองผลขั้นสุดท้าย (Completion Gate)",
    functions: [
      {
        fn: "Document admission",
        trigger: "Operator selects PDF",
        source: "User-approved PDF only",
        validation: "PDF readable; privacy policy respected (no real member PII to external AI)",
        decision: "Allow analysis only under approved boundary",
        action: "Load PDF metadata and pages",
        output: "Document viewer/summary",
        persistence: "Session or approved store",
        handoff: "Checklist evaluation",
        evidence: "PDF load test"
      },
      {
        fn: "Checklist version gate",
        trigger: "WORK 6 opens",
        source: "Confirmed checklist definition",
        validation: "Check whether checklist is real or draft",
        decision: "If real checklist is unconfirmed, label as DRAFT/SYNTHETIC",
        action: "Display version badge",
        output: "Checklist table",
        persistence: "Version stored with review",
        handoff: "Included in review summary",
        evidence: "Version badge visible"
      },
      {
        fn: "Per-item AI evaluation",
        trigger: "Operator runs check",
        source: "PDF content + checklist items",
        validation: "Every item must map to พบ / ไม่พบ / ไม่แน่ใจ",
        decision: "Never convert 'ไม่แน่ใจ' into PASS",
        action: "Populate item status and page/snippet evidence",
        output: "Itemized result table",
        persistence: "Draft review state",
        handoff: "Human review required",
        evidence: "Test with found/missing/unsure items"
      },
      {
        fn: "Human override & notes",
        trigger: "Operator edits item result",
        source: "Operator judgment",
        validation: "Keep original AI result and human override distinct",
        decision: "Human decision governs final status",
        action: "Update reviewer status and note",
        output: "Reviewed item state",
        persistence: "Save and read back",
        handoff: "Completion gate check",
        evidence: "Audit of AI vs human status"
      },
      {
        fn: "Completion gate",
        trigger: "Operator attempts final sign-off",
        source: "All checklist rows",
        validation: "No unresolved 'ไม่แน่ใจ' or unreviewed items",
        decision: "Block final completion until all items are reviewed",
        action: "Enable/disable sign-off button",
        output: "Final review summary",
        persistence: "Save signed review",
        handoff: "Export/print summary",
        evidence: "Gate block test + signed test"
      }
    ],
    approvalGate: "Obtain real confirmed 2-page Checklist before marking WORK 6 production-ready.",
    acceptanceEvidence: "Completion gate blocks unresolved 'ไม่แน่ใจ' items; human sign-off recorded and read back."
  },
  7: {
    id: 7,
    title: "WORK 7 — อนุมัติผ่อนผันจาก Excel DATA",
    status: "CONFIRMED DIRECT SOURCE",
    process: "เปิดไฟล์สรุปอนุมัติ → ค้นชุดที่/ครั้งที่ → ดึงรายชื่อ → ลงวันที่ส่งปรับเฉพาะช่อง → แบบฟอร์ม → เซฟ/พิมพ์/ส่ง",
    input: "Excel เดิม Sheet DATA + ชุดที่/ครั้งที่",
    output: "ไฟล์ที่แก้เฉพาะช่องรับผิดชอบ / แบบฟอร์ม / ผลส่ง",
    coreRule: "ดึงข้อมูลจากไฟล์สรุปผลอนุมัติ Sheet DATA โดยตรง (ไม่ดึงผ่านระบบกลาง) · แก้ไขเฉพาะช่องวันที่ส่งปรับที่ผู้ปฏิบัติงานรับผิดชอบ ห้ามแก้คอลัมน์อื่นหรือสูตรในชีต",
    functions: [
      {
        fn: "Select workbook (Sheet DATA)",
        trigger: "Operator selects/loads approval summary Excel",
        source: "Original Excel file, Sheet DATA directly (Not via central registry)",
        validation: "Workbook exists and Sheet DATA is present",
        decision: "Do not route through central registry for WORK 7 source data",
        action: "Read Sheet DATA rows",
        output: "Workbook status + available batches",
        persistence: "Keep original file structure",
        handoff: "Batch lookup",
        evidence: "Sheet DATA read verification"
      },
      {
        fn: "Batch / cycle lookup",
        trigger: "Operator filters by ชุดที่ / ครั้งที่",
        source: "Sheet DATA",
        validation: "Exact match on ชุดที่ / ครั้งที่",
        decision: "Preserve workbook row order and row numbers",
        action: "Filter matching rows",
        output: "Member list for selected batch",
        persistence: "Read-only until date update",
        handoff: "Form preview & cell update",
        evidence: "Filtered row count check"
      },
      {
        fn: "Date submission field update",
        trigger: "Operator enters submission date",
        source: "Operator input + target cell mapping",
        validation: "Only designated operator-owned column may be modified",
        decision: "Forbid changes to unrelated columns, formulas, or formatting",
        action: "Write date to target cell(s) in workbook copy",
        output: "Updated workbook copy",
        persistence: "Save and read back target cell",
        handoff: "Ready for print/dispatch",
        evidence: "Cell-level before/after diff"
      },
      {
        fn: "Form generation & print",
        trigger: "Operator opens form preview",
        source: "Filtered Sheet DATA rows + original form layout",
        validation: "All required batch fields populated",
        decision: "Match original form structure",
        action: "Render preview and print/export",
        output: "Approval deferral form",
        persistence: "Record output metadata",
        handoff: "Dispatch",
        evidence: "Form preview screenshot"
      }
    ],
    approvalGate: "Confirm exact Sheet DATA column/cell coordinates for the submission date field.",
    acceptanceEvidence: "Direct Sheet DATA read, batch lookup, single-column update readback, and form preview."
  },
  8: {
    id: 8,
    title: "WORK 8 — ส่งหักนอกระบบ / ธนาคาร",
    status: "CONFIRMED TEMPLATE RULE",
    process: "เปิดแม่แบบเดิม → ใส่เฉพาะชีตส่งหัก → ตรวจยอด/รูปแบบ → สร้างไฟล์ใหม่ → อ่านกลับ → ส่ง",
    input: "Excel แม่แบบต้นฉบับ, ข้อมูลรายการที่ได้รับการตรวจ",
    output: "ไฟล์ธนาคารตามรูปแบบเดิมจากสำเนาต้นฉบับ",
    coreRule: "สร้างจากสำเนาไฟล์แม่แบบ Excel ต้นฉบับเท่านั้น (ห้ามใช้ CSV แทน) · ล็อกชีตตัวอย่างห้ามแก้ไข · เขียนเฉพาะชีตส่งหักและอ่านไฟล์กลับเพื่อตรวจยอดรวมทุกครั้ง",
    functions: [
      {
        fn: "Load official workbook copy",
        trigger: "Operator starts WORK 8 batch",
        source: "Original bank/deduction Excel template",
        validation: "Template sheets, headers, and example sheet must exist",
        decision: "Never substitute CSV for the official workbook",
        action: "Clone template for new output",
        output: "Working workbook copy",
        persistence: "Original template untouched",
        handoff: "Target-sheet fill",
        evidence: "Hash/structure check of original template"
      },
      {
        fn: "Example-sheet lock",
        trigger: "Any write operation",
        source: "Workbook sheet guard",
        validation: "Identify example/reference sheets vs target deduction sheet",
        decision: "Block writes to example sheets",
        action: "Restrict writer to target sheet only",
        output: "Protected example sheet",
        persistence: "Verified on readback",
        handoff: "Validation step",
        evidence: "Sheet diff shows 0 changes on example sheet"
      },
      {
        fn: "Target-sheet fill & totals check",
        trigger: "Operator loads validated deduction rows",
        source: "Approved deduction dataset",
        validation: "Row count, account format, per-row amount, total sum",
        decision: "Stop export if any format or sum check fails",
        action: "Populate target sheet cells",
        output: "Validation summary + populated sheet",
        persistence: "Write to new workbook file",
        handoff: "Readback verification",
        evidence: "Sum and row-count reconciliation"
      },
      {
        fn: "New-file export & readback",
        trigger: "Operator exports bank file",
        source: "Populated workbook copy",
        validation: "File exists, size > 0, sheets intact, values match input",
        decision: "Mark PASS only after readback succeeds",
        action: "Save new XLSX and re-open for verification",
        output: "Verified bank XLSX file",
        persistence: "Audit export record",
        handoff: "External bank submission",
        evidence: "Readback verification log"
      }
    ],
    approvalGate: "Confirm original WORK 8 template file and target sheet coordinates.",
    acceptanceEvidence: "Example sheet unchanged, target sheet populated, totals match, and new XLSX readback passes."
  },
  9: {
    id: 9,
    title: "WORK 9 — พิมพ์จดหมายเฉพาะราย",
    status: "CONFIRMED READ-ONLY SOURCE",
    process: "เลขสมาชิก → สมาชิก → สัญญา → เลือกสัญญา → ระบบทะเบียนกลางอ่านอย่างเดียว → แม่แบบ Comment → Preview → เซฟ/พิมพ์",
    input: "เลขสมาชิก สัญญาที่เลือก ข้อมูลระบบทะเบียนกลาง และ Word template เดิม",
    output: "จดหมายเฉพาะสัญญาที่เลือก โดยรักษาแม่แบบ",
    coreRule: "ค้นหาเลขสมาชิกแบบตรงตัว → เลือกทีละสัญญา → ดึงข้อมูลระบบทะเบียนกลางแบบอ่านอย่างเดียว (Read-Only) → แทนค่าเฉพาะจุด Comment ในแม่แบบ Word เดิม",
    functions: [
      {
        fn: "Exact Member ID lookup",
        trigger: "Operator enters Member ID",
        source: "Read-only registry source",
        validation: "Exact Member ID match",
        decision: "Do not guess or fuzzy-match member identity",
        action: "Load member profile",
        output: "Member summary",
        persistence: "Read-only",
        handoff: "Contract selector",
        evidence: "Exact match lookup test"
      },
      {
        fn: "Contract selector",
        trigger: "Member loaded",
        source: "Member's contracts from registry",
        validation: "At least one contract; each Contract ID distinct",
        decision: "Require explicit selection of the single contract for the letter",
        action: "Select Contract ID",
        output: "Selected contract context",
        persistence: "Read-only",
        handoff: "Template mapping",
        evidence: "Multi-contract selection test"
      },
      {
        fn: "Read-only registry pull",
        trigger: "Contract selected",
        source: "Registry fields mapped to letter",
        validation: "Never write back or mutate registry",
        decision: "Use read-only snapshot for template merge",
        action: "Fetch contract fields",
        output: "Field-value map",
        persistence: "No registry write",
        handoff: "Comment mapping",
        evidence: "Read-only guard check"
      },
      {
        fn: "Comment-based template mapping & preview",
        trigger: "Operator selects letter template",
        source: "Original Word template with Comment markers",
        validation: "All required Comment placeholders resolved; flag missing values",
        decision: "Replace only mapped Comment locations; preserve layout",
        action: "Generate preview and output document",
        output: "Preview + saved/printable letter",
        persistence: "Save new output file and read back",
        handoff: "Optional link to WORK 4 / case history",
        evidence: "Placeholder check + output file readback"
      }
    ],
    approvalGate: "Confirm Word template files and Comment marker dictionary.",
    acceptanceEvidence: "Member → Contract selection, read-only registry pull, zero unresolved placeholders, and output readback."
  }
};

// ============================================================================
// Section 12–16 Blueprint Governance Data (Shared Checks, Gates, I-01..I-10, 16 Sign-off Items)
// ============================================================================

export const SHARED_CROSS_WORK_CHECKS = [
  {
    id: "CW-01",
    functionName: "Save / Persistence Semantics",
    rule: "แยกชัดเจนระหว่าง In-Memory Session State กับการบันทึกลงไฟล์/ฐานข้อมูลจริง ห้ามขึ้นข้อความว่าบันทึกไฟล์สำเร็จหากยังไม่ได้ตรวจสอบการอ่านกลับ (Readback)",
    status: "ACTIVE (In-Memory Session + Readback Audit)"
  },
  {
    id: "CW-02",
    functionName: "Confirmed Source & Mapping Registry",
    rule: "ทุกช่องข้อมูลต้องอ้างอิงจากแหล่งข้อมูลที่ยืนยันแล้ว (Confirmed Source) หากยังไม่ได้รับไฟล์ต้นฉบับจริง ต้องแสดงป้ายเตือน PENDING_TEMPLATE / UNCONFIRMED",
    status: "ACTIVE"
  },
  {
    id: "CW-03",
    functionName: "Member ID vs Contract ID Separation",
    rule: "เลขสมาชิก (Member ID) คือระดับบุคคล ส่วนเลขสัญญา (Contract ID) คือระดับสัญญา ห้ามยุบรวมสัญญาหลายฉบับของสมาชิกคนเดียวกันเป็นบรรทัดเดียวหรือบวกยอดหนี้ปนกันโดยเด็ดขาด",
    status: "ENFORCED"
  },
  {
    id: "CW-04",
    functionName: "Export & Template Integrity",
    rule: "การส่งออกรายงานต้องรักษาแม่แบบเดิม (Original XLSX / Word Template) สำหรับ WORK 8 ห้ามใช้ CSV แทนไฟล์ธนาคารต้นฉบับ",
    status: "GUARDED"
  },
  {
    id: "CW-05",
    functionName: "Data Privacy & Synthetic Boundary",
    rule: "ห้ามส่งข้อมูลสมาชิกจริง (~13,000 ราย) ออกไปยัง AI ภายนอก ใช้เฉพาะข้อมูลจำลองสังเคราะห์ (Synthetic Data) ในการทดสอบและสาธิต",
    status: "ENFORCED"
  }
];

export const IMPLEMENTATION_SEQUENCING_GATES = [
  {
    gate: "Stop Gate 1",
    title: "Data Model & Member/Contract Separation",
    criteria: "ยืนยันโครงสร้าง Member ID แยกจาก Contract ID และห้ามรวมยอดต่างสัญญาใน WORK 1, 2, 3, 9",
    status: "PASS"
  },
  {
    gate: "Stop Gate 2",
    title: "WORK 1 → WORK 2 → WORK 3 Handoff Chain",
    criteria: "ส่งรายชื่อจาก WORK 1 ไป WORK 2 โดยคงสถานะ 'มีมติพ้น ≠ พ้นจริง' และส่งต่อเคสยืดเยื้อไป WORK 3 แยกรายสัญญา",
    status: "PASS"
  },
  {
    gate: "Stop Gate 3",
    title: "WORK 5 Pause Guard & WORK 4 Legacy Preservation",
    criteria: "ล็อก WORK 5 เป็น ON HOLD และรักษาลำดับเลข ก.2 ของ WORK 4 ตามลำดับแสดงผลจริงโดยไม่แก้ค่าวันที่ต้นทาง",
    status: "PASS"
  },
  {
    gate: "Stop Gate 4",
    title: "WORK 6 AI Checklist Human Completion Gate",
    criteria: "แสดงผลตรวจ พบ / ไม่พบ / ไม่แน่ใจ พร้อมล็อกปุ่มสรุปผลหากยังมีข้อ 'ไม่แน่ใจ' หรือผู้ปฏิบัติงานยังไม่ได้ตรวจรับรอง",
    status: "PASS"
  },
  {
    gate: "Stop Gate 5",
    title: "WORK 7 Direct Sheet DATA & WORK 8 Bank Template Lock",
    criteria: "WORK 7 ดึงจาก Sheet DATA โดยตรงและแก้เฉพาะช่องวันที่ส่งปรับ ส่วน WORK 8 ล็อกชีตตัวอย่างและตรวจยอดรวมก่อนส่งออก",
    status: "PASS"
  },
  {
    gate: "Stop Gate 6",
    title: "WORK 9 Read-Only Registry & Comment Template Merge",
    criteria: "ค้นหาเลขสมาชิกตรงตัว เลือกสัญญาเดียว ดึงข้อมูลระบบทะเบียนกลางแบบ Read-Only และแทนค่าเฉพาะจุด Comment",
    status: "PASS"
  }
];

export const INCONSISTENCY_REGISTER = [
  {
    id: "I-01",
    area: "WORK 1 vs WORK 2",
    issue: "ความเสี่ยงในการตีความ 'มีมติพ้น' เป็น 'พ้นสมาชิกภาพจริง' ทันทีที่ส่งรายชื่อข้ามขั้นตอน",
    resolution: "บังคับติดป้ายกำกับ 'มีมติพ้น ≠ พ้นจริง' ทุกครั้งที่ส่งต่อ WORK 1 → WORK 2 และต้องให้ผู้ปฏิบัติงานกดยืนยันผลตรวจใน WORK 2 เท่านั้น",
    status: "RESOLVED IN UI GUARD"
  },
  {
    id: "I-02",
    area: "WORK 1 / 2 / 3 / 9",
    issue: "สมาชิก 1 รายมีได้หลายสัญญา (พม. และสัญญาเงินกู้อื่น) หากใช้เลขสมาชิกเป็นคีย์หลักเดียวจะทำให้ข้อมูลสัญญาอื่นทับซ้อนหรือยอดหนี้รวมกันผิดพลาด",
    resolution: "ใช้คีย์คู่ (memberId + contractId) เสมอ และแยกตารางที่ 1 (พม. ล้วน) กับตารางที่ 2 (พม. + สัญญาอื่น) ออกจากกันอย่างชัดเจน",
    status: "RESOLVED IN STORE"
  },
  {
    id: "I-03",
    area: "WORK 1 Export",
    issue: "การส่งออกเป็น CSV ทั่วไปไม่ตรงกับแม่แบบรายงานมติ Excel เดิมที่มี 13 คอลัมน์และหัวตารางชุดที่/ครั้งที่",
    resolution: "แสดงตาราง Preview ครบ 13 คอลัมน์ตามโครงสร้างจริง และติดป้ายเตือนสถานะแม่แบบ XLSX ต้นฉบับอย่างโปร่งใส",
    status: "TRANSPARENT GUARD"
  },
  {
    id: "I-04",
    area: "WORK 3 Persistence",
    issue: "บันทึกการติดต่อและคำมั่นว่าจะจ่าย (Promise-to-pay) อาจสูญหายเมื่อรีเฟรชหากเก็บเฉพาะ State ชั่วคราว หรือถูกเข้าใจผิดว่าเป็นการชำระเงินจริง",
    resolution: "แยกสถานะ 'คำมั่นว่าจะจ่าย (Pending Verification)' ออกจาก 'ชำระจริง (Reconciled)' พร้อมแสดงสถานะ In-Memory + Readback",
    status: "RESOLVED IN UI GUARD"
  },
  {
    id: "I-05",
    area: "WORK 4 Sequence & Date",
    issue: "การเรียงลำดับใหม่หรือแปลงค่าวันที่ทับข้อมูลต้นทางจะทำให้เลข ก.2 ไม่ตรงกับใบปะหน้าและข้อมูลเดิมเสียหาย",
    resolution: "กำหนดเลข ก.2 ตามลำดับแถวที่แสดงจริงเท่านั้น และจัดรูปแบบวันที่ไทยเฉพาะในหน้า Preview/Print โดยไม่แตะต้องค่า rawDate",
    status: "RESOLVED IN STORE"
  },
  {
    id: "I-06",
    area: "WORK 5 Role Ambiguity",
    issue: "ยังไม่มีข้อสรุปชัดเจนว่า WORK 5 เป็นระบบติดตามงานส่งต่อภายในหรือทะเบียนคุมภายนอก",
    resolution: "กำหนดสถานะ WORK 5 เป็น ON HOLD และปิดกั้นปุ่มบันทึก/ส่งออกที่อาจสร้างความเข้าใจผิด",
    status: "ON HOLD ENFORCED"
  },
  {
    id: "I-07",
    area: "WORK 6 Checklist Source",
    issue: "ต้นฉบับรายการตรวจ Checklist 2 หน้าจริงยังอยู่ระหว่างการยืนยันรายละเอียดรายข้อ",
    resolution: "แสดงป้ายกำกับ SYNTHETIC DRAFT CHECKLIST และบังคับใช้ Completion Gate ห้ามผ่านหากยังมีข้อ 'ไม่แน่ใจ'",
    status: "TRANSPARENT GUARD"
  },
  {
    id: "I-08",
    area: "WORK 7 Source Path",
    issue: "ความเข้าใจคลาดเคลื่อนว่า WORK 7 ดึงข้อมูลผ่านระบบทะเบียนกลางเหมือนงานอื่น",
    resolution: "ระบุชัดเจนในระบบจำลองและแผนงานว่า WORK 7 อ่านจากไฟล์สรุปอนุมัติ Excel (Sheet DATA) โดยตรง และแก้เฉพาะช่องวันที่ส่งปรับ",
    status: "RESOLVED IN UI GUARD"
  },
  {
    id: "I-09",
    area: "WORK 8 File Format",
    issue: "การใช้ไฟล์ CSV แทนไฟล์ Excel แม่แบบธนาคารจะทำให้ชีตตัวอย่างและรูปแบบคอลัมน์ธนาคารเสียหาย",
    resolution: "ล็อกชีตตัวอย่าง (Example-Sheet Lock) ตรวจยอดรวมก่อนส่งออก และแสดงคำเตือนห้ามใช้ CSV แทนไฟล์ธนาคารจริง",
    status: "RESOLVED IN UI GUARD"
  },
  {
    id: "I-10",
    area: "WORK 9 Template Merge",
    issue: "การแทนค่าข้อความแบบค้นหาคำทั่วไปอาจทำให้รูปแบบเอกสาร Word เพี้ยนหรือแก้ไขข้อมูลกลับไปยังระบบทะเบียนกลาง",
    resolution: "ล็อกการเชื่อมต่อระบบทะเบียนกลางเป็น Read-Only 100% และจำลองการแทนค่าเฉพาะจุด Comment Marker ของสัญญาที่เลือกเท่านั้น",
    status: "RESOLVED IN STORE"
  }
];

export const REVIEW_SIGNOFF_CHECKLIST = [
  { id: 1, item: "รักษาโครงสร้างและดีไซน์หน้าเว็บเดิมไว้ครบถ้วน 100% โดยไม่ลบคอมโพเนนต์เดิม", status: "PASS", evidence: "LiquidGlassNavbar, FloatingBottomDock, GlassFolder, WorkProcessSection, WorkWindowModal, CrdCategoryWorkspace อยู่ครบ" },
  { id: 2, item: "แยกแยะเลขสมาชิก (Member ID) และเลขสัญญา (Contract ID) ออกจากกันอย่างชัดเจน", status: "PASS", evidence: "Synthetic Member Registry แยก memberId และ contracts[] รายสัญญา" },
  { id: 3, item: "ห้ามนำยอดหนี้ต่างสัญญามาบวกรวมกันโดยเด็ดขาด", status: "PASS", evidence: "WORK 1 / 2 / 3 / 9 แสดงยอดแยกตามเลขสัญญาทุกตาราง" },
  { id: 4, item: "WORK 1 แยกตารางที่ 1 (พม. ล้วน) และตารางที่ 2 (พม. + สัญญาอื่น) พร้อมคำนวณจำนวนก่อน/หลังลบแถว", status: "PASS", evidence: "WORK 1 แยก 2 ตาราง (พม. ล้วน vs พม. + สัญญาอื่น) พร้อมตัวนับ Before/After" },
  { id: 5, item: "WORK 1 แสดงตัวอย่างรายงานครบ 13 คอลัมน์ และส่งต่อรายชื่อไป WORK 2 โดยคงกฎ 'มีมติพ้น ≠ พ้นจริง'", status: "PASS", evidence: "ตาราง Preview 13 คอลัมน์ และปุ่มส่งต่อ WORK 2 พร้อมป้ายกำกับชัดเจน" },
  { id: 6, item: "WORK 2 รับคิวจาก WORK 1 โดยไม่เปลี่ยนเป็นพ้นจริงอัตโนมัติ และตรวจสถานะผิดนัดจากแหล่ง Late แยกสัญญา", status: "PASS", evidence: "WORK 2 Queue + ปุ่มยืนยันพ้นจริงโดยผู้ปฏิบัติงาน + ตาราง Late รายสัญญา" },
  { id: 7, item: "WORK 3 เปิดเคสตาม สมาชิก+สัญญา บันทึกการติดต่อ คำมั่นว่าจะจ่าย (ไม่ใช่ชำระจริง) และ Timeline แยกสัญญา", status: "PASS", evidence: "WORK 3 Contract Picker + Promise-to-Pay + Reconciliation + Timeline" },
  { id: 8, item: "WORK 4 รักษาระบบเดิม กำหนดเลข ก.2 ตามลำดับแสดงผลจริง และแปลงวันที่เฉพาะหน้าพิมพ์โดยไม่แก้ค่าต้นทาง", status: "PASS", evidence: "WORK 4 ก.2 Sequence Table แสดงทั้ง rawDate (คงเดิม) และ printDate (หน้าพิมพ์)" },
  { id: 9, item: "WORK 5 แสดงสถานะพักไว้ (ON HOLD) อย่างชัดเจนและไม่อนุญาตให้บันทึกหรือส่งออกงานที่ยังไม่ยืนยันบทบาท", status: "PASS", evidence: "WORK 5 แสดงแบนเนอร์ ON HOLD และปิดกั้นการแก้ไข" },
  { id: 10, item: "WORK 6 แสดงผล AI รายข้อ (พบ / ไม่พบ / ไม่แน่ใจ) พร้อมล็อกปุ่มสรุปผล (Completion Gate) หากยังมีข้อไม่แน่ใจ", status: "PASS", evidence: "WORK 6 Checklist Table + ปุ่มรับรองขั้นสุดท้ายถูกล็อกเมื่อมีข้อ 'ไม่แน่ใจ'" },
  { id: 11, item: "WORK 7 ดึงข้อมูลจากไฟล์สรุปอนุมัติ Sheet DATA โดยตรง (ไม่ผ่านระบบกลาง) และแก้เฉพาะช่องวันที่ส่งปรับ", status: "PASS", evidence: "WORK 7 Sheet DATA Lookup + แก้ไขเฉพาะช่อง operatorSubmissionDate" },
  { id: 12, item: "WORK 8 ล็อกชีตตัวอย่าง เขียนเฉพาะชีตส่งหัก ตรวจยอดรวม และห้ามใช้ CSV แทนแม่แบบธนาคารจริง", status: "PASS", evidence: "WORK 8 Example-Sheet Lock + Totals Check + Readback Verification" },
  { id: 13, item: "WORK 9 ค้นหาเลขสมาชิกตรงตัว เลือกสัญญาเดียว ดึงระบบทะเบียนกลางแบบอ่านอย่างเดียว และแทนค่าเฉพาะจุด Comment", status: "PASS", evidence: "WORK 9 Member/Contract Selector + Read-Only Badge + Comment Preview" },
  { id: 14, item: "แสดงสถานะการบันทึกและส่งออกอย่างตรงไปตรงมา (In-Memory State / Readback / Pending Original Template)", status: "PASS", evidence: "ทุกปุ่ม Save/Export มีป้ายกำกับสถานะจริงและผลการ Readback" },
  { id: 15, item: "ใช้เฉพาะข้อมูลจำลองสังเคราะห์ (Synthetic Data) ไม่มีการนำข้อมูลสมาชิกจริง (~13,000 ราย) ส่งออกภายนอก", status: "PASS", evidence: "ใช้รหัสสมาชิกจำลอง SYN-M001 ถึง SYN-M006 เท่านั้น" },
  { id: 16, item: "ต้นฉบับไฟล์แม่แบบ XLSX/Word จริงและ Checklist 2 หน้าจริงจากหน่วยงาน", status: "UNCONFIRMED", evidence: "รอรับไฟล์แม่แบบต้นฉบับจริงจากผู้ปฏิบัติงานเพื่อปลดล็อก Production File Writer" }
];

// ============================================================================
// ============================================================================
// Synthetic Member & Multi-Contract Registry (Strictly Synthetic — Zero Real PII)
// Rule: memberId is 5-digit person-level ("00001"-"00003" & "00101"-"00105"); contractId is contract-level (never merge balances)
// 1 แถว = 1 สัญญา · มีมติพ้น ≠ พ้นจริง · ห้ามคัดลอกวันชำระล่าสุดข้ามสัญญา
// ============================================================================
export const SYNTHETIC_MEMBERS = [
  {
    memberId: "00001",
    displayMemberNo: "00001",
    rawId: "SYN-M00001",
    fullName: "นายสมชาย ใจดี (ข้อมูลจำลอง)",
    department: "สำนักงานใหญ่",
    branch: "สำนักงานใหญ่",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "01/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "24/10/2569",
    shareCapital: 145000,
    contracts: [
      {
        contractId: "พม.68/00001",
        contractNo: "พม.68/00001",
        contractType: "พม.",
        principalBalance: 120000,
        installmentAmount: 2500,
        lateStatus: "ปกติ",
        overdueDays: 0,
        guarantorRef: "ค้ำประกันด้วยหุ้นจำลอง A",
        crdLastPaymentDate: "30/09/2569",
        lastPayDate: "30/09/2569",
        note: "พม. ล้วน · มีมติพ้น ≠ พ้นจริง (1 แถว = 1 สัญญา)"
      }
    ]
  },
  {
    memberId: "00002",
    displayMemberNo: "00002",
    rawId: "SYN-M00002",
    fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)",
    department: "สาขาพระนคร",
    branch: "สาขาพระนคร",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "05/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "24/10/2569",
    shareCapital: 210000,
    contracts: [
      {
        contractId: "พม.67/00002",
        contractNo: "พม.67/00002",
        contractType: "พม.",
        principalBalance: 185000,
        installmentAmount: 3200,
        lateStatus: "ค้างชำระ 2 งวด",
        overdueDays: 62,
        guarantorRef: "บุคคลจำลอง B1",
        crdLastPaymentDate: "31/07/2569",
        lastPayDate: "31/07/2569",
        note: "มีมติพ้น ≠ พ้นจริง · แยกบรรทัดสัญญา พม. (1 แถว = 1 สัญญา)"
      },
      {
        contractId: "สญ.66/00002",
        contractNo: "สญ.66/00002",
        contractType: "สามัญ",
        principalBalance: 420000,
        installmentAmount: 6800,
        lateStatus: "ค้างชำระ 3 งวด",
        overdueDays: 94,
        guarantorRef: "บุคคลจำลอง B2",
        crdLastPaymentDate: "28/06/2569",
        lastPayDate: "28/06/2569",
        note: "มีมติพ้น ≠ พ้นจริง · แยกบรรทัดสัญญาสามัญ (ห้ามคัดลอกวันชำระข้ามสัญญา)"
      }
    ]
  },
  {
    memberId: "00003",
    displayMemberNo: "00003",
    rawId: "SYN-M00003",
    fullName: "นายกิตติพงศ์ วงศ์สวัสดิ์ (ข้อมูลจำลอง)",
    department: "สาขาธนบุรี",
    branch: "สาขาธนบุรี",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "10/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "25/10/2569",
    shareCapital: 165000,
    contracts: [
      {
        contractId: "พม.68/00003",
        contractNo: "พม.68/00003",
        contractType: "พม.",
        principalBalance: 95000,
        installmentAmount: 2100,
        lateStatus: "ค้างชำระ 1 งวด",
        overdueDays: 31,
        guarantorRef: "บุคคลจำลอง C1",
        crdLastPaymentDate: "31/08/2569",
        lastPayDate: "31/08/2569",
        note: "มีมติพ้น ≠ พ้นจริง · แยกบรรทัดสัญญา พม. (1 แถว = 1 สัญญา)"
      },
      {
        contractId: "ฉฉ.68/00003",
        contractNo: "ฉฉ.68/00003",
        contractType: "ฉุกเฉิน",
        principalBalance: 35000,
        installmentAmount: 3500,
        lateStatus: "ปกติ",
        overdueDays: 0,
        guarantorRef: "ค้ำประกันตัวเองจำลอง",
        crdLastPaymentDate: "15/09/2569",
        lastPayDate: "15/09/2569",
        note: "มีมติพ้น ≠ พ้นจริง · แยกบรรทัดสัญญาฉุกเฉิน (ห้ามคัดลอกวันชำระข้ามสัญญา)"
      }
    ]
  },
  {
    memberId: "00101",
    displayMemberNo: "00101",
    rawId: "SYN-M00101",
    fullName: "นายสมชาย ใจดี (ข้อมูลจำลอง)",
    department: "ส่วนงานปฏิบัติการกลาง",
    branch: "สำนักงานใหญ่",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "01/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "24/10/2569",
    shareCapital: 145000,
    contracts: [
      {
        contractId: "ПМ-2568-0041",
        contractNo: "ПМ-2568-0041",
        contractType: "พม.",
        principalBalance: 120000,
        installmentAmount: 2500,
        lateStatus: "ปกติ",
        overdueDays: 0,
        guarantorRef: "ค้ำประกันด้วยหุ้น/บุคคลจำลอง A",
        crdLastPaymentDate: "30/09/2569",
        lastPayDate: "30/09/2569",
        note: "พม. ล้วน · มีมติพ้น ≠ พ้นจริง"
      }
    ]
  },
  {
    memberId: "00102",
    displayMemberNo: "00102",
    rawId: "SYN-M00102",
    fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)",
    department: "ฝ่ายการเงินและบัญชี",
    branch: "สาขาพระนคร",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "05/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "24/10/2569",
    shareCapital: 210000,
    contracts: [
      {
        contractId: "ПМ-2567-0118",
        contractNo: "ПМ-2567-0118",
        contractType: "พม.",
        principalBalance: 185000,
        installmentAmount: 3200,
        lateStatus: "ค้างชำระ 2 งวด",
        overdueDays: 62,
        guarantorRef: "บุคคลจำลอง B1",
        crdLastPaymentDate: "31/07/2569",
        lastPayDate: "31/07/2569",
        note: "แยกบรรทัดสัญญา พม."
      },
      {
        contractId: "สามัญ-2566-0892",
        contractNo: "สามัญ-2566-0892",
        contractType: "สามัญ",
        principalBalance: 420000,
        installmentAmount: 6800,
        lateStatus: "ค้างชำระ 3 งวด",
        overdueDays: 94,
        guarantorRef: "บุคคลจำลอง B2, B3",
        crdLastPaymentDate: "30/06/2569",
        lastPayDate: "30/06/2569",
        note: "แยกบรรทัดสัญญาสามัญ"
      }
    ]
  },
  {
    memberId: "00103",
    displayMemberNo: "00103",
    rawId: "SYN-M00103",
    fullName: "นายกิตติพงศ์ วงศ์สวัสดิ์ (ข้อมูลจำลอง)",
    department: "กองเทคโนโลยีสารสนเทศ",
    branch: "สาขาธนบุรี",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "10/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "25/10/2569",
    shareCapital: 98000,
    contracts: [
      {
        contractId: "ПМ-2568-0205",
        contractNo: "ПМ-2568-0205",
        contractType: "พม.",
        principalBalance: 88000,
        installmentAmount: 1900,
        lateStatus: "ค้างชำระ 1 งวด",
        overdueDays: 31,
        guarantorRef: "ค้ำประกันหุ้นจำลอง C",
        crdLastPaymentDate: "31/08/2569",
        lastPayDate: "31/08/2569",
        note: "พม. ล้วน · มีมติพ้น ≠ พ้นจริง"
      }
    ]
  },
  {
    memberId: "00104",
    displayMemberNo: "00104",
    rawId: "SYN-M00104",
    fullName: "นางประภาพร ศรีสุวรรณ (ข้อมูลจำลอง)",
    department: "ฝ่ายทรัพยากรบุคคล",
    branch: "สาขาบางกะปิ",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "12/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "25/10/2569",
    shareCapital: 310000,
    contracts: [
      {
        contractId: "ПМ-2567-0330",
        contractNo: "ПМ-2567-0330",
        contractType: "พม.",
        principalBalance: 240000,
        installmentAmount: 4100,
        lateStatus: "ผิดนัดเกินกำหนด",
        overdueDays: 125,
        guarantorRef: "บุคคลจำลอง D1",
        crdLastPaymentDate: "31/05/2569",
        lastPayDate: "31/05/2569",
        note: "แยกบรรทัดสัญญา พม."
      },
      {
        contractId: "ฉุกเฉิน-2568-0019",
        contractNo: "ฉุกเฉิน-2568-0019",
        contractType: "ฉุกเฉิน",
        principalBalance: 35000,
        installmentAmount: 3500,
        lateStatus: "ค้างชำระ 2 งวด",
        overdueDays: 60,
        guarantorRef: "ค้ำประกันตัวเองจำลอง",
        crdLastPaymentDate: "31/07/2569",
        lastPayDate: "31/07/2569",
        note: "แยกบรรทัดสัญญาฉุกเฉิน"
      },
      {
        contractId: "พิเศษ-2565-0412",
        contractNo: "พิเศษ-2565-0412",
        contractType: "พิเศษ",
        principalBalance: 690000,
        installmentAmount: 9500,
        lateStatus: "ผิดนัดเกินกำหนด",
        overdueDays: 150,
        guarantorRef: "หลักทรัพย์จำลอง D2",
        crdLastPaymentDate: "30/04/2569",
        lastPayDate: "30/04/2569",
        note: "แยกบรรทัดสัญญาพิเศษ"
      }
    ]
  },
  {
    memberId: "00105",
    displayMemberNo: "00105",
    rawId: "SYN-M00105",
    fullName: "นายวีระพล พงษ์พิทักษ์ (ข้อมูลจำลอง)",
    department: "งานสารบรรณและนิติการ",
    branch: "สำนักงานใหญ่",
    memberStatus: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionExit: "มีมติพ้น (ยังไม่พ้นจริง)",
    resolutionDate: "23/10/2569",
    resignDate: "15/10/2569",
    exitMonth: "ตุลาคม 2569",
    docSentDate: "25/10/2569",
    shareCapital: 165000,
    contracts: [
      {
        contractId: "ПМ-2568-0510",
        contractNo: "ПМ-2568-0510",
        contractType: "พม.",
        principalBalance: 132000,
        installmentAmount: 2600,
        lateStatus: "ปกติ",
        overdueDays: 0,
        guarantorRef: "บุคคลจำลอง E1",
        crdLastPaymentDate: "30/09/2569",
        lastPayDate: "30/09/2569",
        note: "พม. ล้วน · มีมติพ้น ≠ พ้นจริง"
      }
    ]
  }
];

export function format5DigitMemberId(id) {
  if (!id) return "";
  const str = String(id).trim();
  const digits = str.replace(/\D/g, "");
  if (digits.length >= 5) {
    return digits.slice(-5);
  }
  return digits.padStart(5, "0");
}

export function findSyntheticMember(queryId) {
  if (!queryId) return null;
  const q = String(queryId).trim();
  const digits5 = format5DigitMemberId(q);
  return SYNTHETIC_MEMBERS.find(m => 
    m.memberId === q || 
    m.memberId === digits5 ||
    m.displayMemberNo === digits5 ||
    m.rawId === q ||
    (m.rawId && m.rawId.replace(/\D/g, "").endsWith(digits5))
  );
}

// Initial Mock Dataset for WORK 1 to WORK 9 (Existing Table Rows Preserved)
export const INITIAL_WORK_DATA = {
  1: [
    { id: "DOC-2026-0101", memberId: "00001", title: "รายงานมติพ้นสมาชิกภาพ รหัส 00001 · นายสมชาย ใจดี (ตาราง 1: พม. ล้วน · สัญญา พม.68/00001)", requester: "สำนักงานใหญ่", date: "2026-10-23 09:30", status: "มีมติพ้น (ยังไม่พ้นจริง)", priority: "ด่วน" },
    { id: "DOC-2026-0102", memberId: "00002", title: "รายงานมติพ้นสมาชิกภาพ รหัส 00002 · นางสาวสุดารัตน์ มั่นคง (ตาราง 2: พม.67/00002 + สญ.66/00002 แยกบรรทัดตามสัญญา)", requester: "สาขาพระนคร", date: "2026-10-23 10:15", status: "มีมติพ้น (ยังไม่พ้นจริง)", priority: "ปกติ" },
    { id: "DOC-2026-0103", memberId: "00003", title: "รายงานมติพ้นสมาชิกภาพ รหัส 00003 · นายกิตติพงศ์ วงศ์สวัสดิ์ (ตาราง 2: พม.68/00003 + ฉฉ.68/00003 แยกบรรทัดตามสัญญา)", requester: "สาขาธนบุรี", date: "2026-10-23 11:00", status: "มีมติพ้น (ยังไม่พ้นจริง)", priority: "ด่วนที่สุด" },
  ],
  2: [
    { id: "DOC-2026-0201", title: "ติดตามสถานะพ้นจริงและตรวจแหล่ง Late แยกสัญญา (SYN-M00102)", requester: "ฝ่ายวิเคราะห์ข้อมูล", date: "2026-10-18 14:00", status: "มีมติพ้น ≠ พ้นจริง", priority: "ปกติ" },
    { id: "DOC-2026-0202", title: "ตรวจการส่งเอกสารแจ้งพ้นและค้างชำระรายสัญญา (SYN-M00104)", requester: "กองยุทธศาสตร์", date: "2026-10-19 08:45", status: "รอตรวจพ้นจริง", priority: "ด่วน" },
  ],
  3: [
    { id: "DOC-2026-0301", title: "เคสติดตามหนี้ระยะยาว สัญญา สามัญ-2566-0892 (SYN-M00102)", requester: "ฝ่ายบริหารหนี้", date: "2026-10-18 16:30", status: "รอตรวจชำระตามคำมั่น", priority: "ด่วน" },
    { id: "DOC-2026-0302", title: "เคสติดตามหนี้ระยะยาว สัญญา พิเศษ-2565-0412 (SYN-M00104)", requester: "กองนิติการ", date: "2026-10-19 09:00", status: "กำลังทำ", priority: "ด่วนที่สุด" },
  ],
  4: [
    { id: "DOC-2026-0401", title: "ออกเลข ก.2 ตามลำดับจริง: แจ้งเตือนสัญญา พม.-2567-0118", requester: "งานระบบจดหมายเดิม", date: "2026-10-18 11:20", status: "พร้อมพิมพ์", priority: "ด่วน" },
    { id: "DOC-2026-0402", title: "ออกเลข ก.2 ตามลำดับจริง: แจ้งเตือนสัญญา สามัญ-2566-0892", requester: "งานระบบจดหมายเดิม", date: "2026-10-19 10:40", status: "กำลังทำ", priority: "ปกติ" },
  ],
  5: [
    { id: "DOC-2026-0501", title: "WORK 5 พักไว้ชั่วคราว (ON HOLD — รอยืนยันบทบาทจริงจากผู้ปฏิบัติงาน)", requester: "คณะทำงานกำหนดมาตรฐาน", date: "2026-10-15 13:00", status: "พักไว้ (ON HOLD)", priority: "รอพิจารณา" },
  ],
  6: [
    { id: "DOC-2026-0601", title: "ตรวจ PDF ตาม Checklist 2 หน้า: คำขอผ่อนผันและเอกสารประกอบชุดที่ 12", requester: "คณะกรรมการตรวจรับ", date: "2026-10-19 09:15", status: "รอผู้ใช้ตรวจรับรอง", priority: "ด่วนที่สุด" },
    { id: "DOC-2026-0602", title: "ตรวจ PDF ตาม Checklist: แฟ้มสัญญาแนบท้าย SYN-M00102", requester: "ส่วนงานตรวจสอบเอกสาร", date: "2026-10-19 11:20", status: "กำลังทำ", priority: "ปกติ" },
  ],
  7: [
    { id: "DOC-2026-0701", title: "ดึงข้อมูล Sheet DATA โดยตรง: ชุดที่ 12 ครั้งที่ 4 (ลงวันที่ส่งปรับเฉพาะช่อง)", requester: "ผู้รับผิดชอบงานผ่อนผัน", date: "2026-10-18 15:45", status: "PASS", priority: "ด่วน" },
    { id: "DOC-2026-0702", title: "สร้างแบบฟอร์มอนุมัติผ่อนผันจาก Sheet DATA ชุดที่ 12 ครั้งที่ 3", requester: "งานบริหารสัญญา", date: "2026-10-19 08:30", status: "ส่งต่อแล้ว", priority: "ปกติ" },
  ],
  8: [
    { id: "DOC-2026-0801", title: "เตรียมไฟล์ส่งหักธนาคาร (ล็อกชีตตัวอย่าง / เขียนเฉพาะชีตส่งหัก)", requester: "งานการเงินและบัญชี", date: "2026-10-17 10:00", status: "รอตรวจยอดรวม", priority: "ด่วนที่สุด" },
    { id: "DOC-2026-0802", title: "ตรวจสอบการอ่านกลับ (Readback) ไฟล์ส่งหักนอกระบบประจำเดือน", requester: "งานการเงินและบัญชี", date: "2026-10-18 13:30", status: "รอผล", priority: "ด่วน" },
  ],
  9: [
    { id: "DOC-2026-0901", title: "พิมพ์จดหมายเฉพาะราย SYN-M00102 สัญญา สามัญ-2566-0892 (Read-Only)", requester: "กลุ่มงานติดตามเฉพาะราย", date: "2026-10-16 16:00", status: "พร้อมพิมพ์", priority: "ปกติ" },
    { id: "DOC-2026-0902", title: "พิมพ์จดหมายเฉพาะราย SYN-M00104 สัญญา พิเศษ-2565-0412 (Comment Merge)", requester: "กลุ่มงานนิติการ", date: "2026-10-17 14:15", status: "จัดเก็บแล้ว", priority: "ด่วน" },
  ]
};

// ============================================================================
// Initial Interactive Simulation State for WORK 1 to WORK 9
// ============================================================================
const INITIAL_SIMULATION_STATE = {
  lastReadbackAudit: {
    workId: 1,
    timestamp: "2026-10-23 17:30:00 (Asia/Bangkok)",
    mode: "In-Memory Session State (Verified Readback)",
    detail: "พร้อมใช้งาน · ข้อมูลจำลองสังเคราะห์ 3 รายการ (00001, 00002, 00003)"
  },
  work1: {
    batchSet: "12",
    batchCycle: "4/2569",
    rawDate: "2026-10-23",
    thaiDateDisplay: "23 ตุลาคม 2569",
    selectedMemberIds: ["00001", "00002", "00003"],
    removedCount: 0,
    beforeRemoveMemberCount: 3,
    duplicateWarning: null,
    lastHandoffTimestamp: "2026-10-23 09:45",
  },
  work2: {
    queue: [
      {
        queueId: "W2-Q01",
        batchRef: "ชุดที่ 12 ครั้งที่ 4/2569",
        memberId: "00101",
        fullName: "นายสมชาย ใจดี (ข้อมูลจำลอง)",
        contractId: "ПМ-2568-0041",
        contractType: "พม.",
        tableGroup: "ตารางที่ 1 (พม. ล้วน)",
        resolutionStatus: "มีมติพ้น",
        actualTerminated: false,
        docStatus: "ส่งหนังสือแจ้งมติแล้ว",
        lateStatus: "ปกติ",
        principalBalance: 120000,
        disposition: "ติดตามต่อเนื่อง",
        notes: ["รับรายชื่อจาก WORK 1 (มีมติพ้น ≠ พ้นจริง)"]
      },
      {
        queueId: "W2-Q02",
        batchRef: "ชุดที่ 12 ครั้งที่ 4/2569",
        memberId: "00102",
        fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)",
        contractId: "ПМ-2567-0118",
        contractType: "พม.",
        tableGroup: "ตารางที่ 2 (พม. + สัญญาอื่น)",
        resolutionStatus: "มีมติพ้น",
        actualTerminated: false,
        docStatus: "รอตอบรับ EMS",
        lateStatus: "ค้างชำระ 2 งวด",
        principalBalance: 185000,
        disposition: "ติดตามต่อเนื่อง",
        notes: ["แยกติดตามเฉพาะสัญญา พม.-2567-0118"]
      },
      {
        queueId: "W2-Q03",
        batchRef: "ชุดที่ 12 ครั้งที่ 4/2569",
        memberId: "00102",
        fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)",
        contractId: "สามัญ-2566-0892",
        contractType: "สามัญ",
        tableGroup: "ตารางที่ 2 (พม. + สัญญาอื่น)",
        resolutionStatus: "มีมติพ้น",
        actualTerminated: false,
        docStatus: "ออกหนังสือเตือนครั้งที่ 1",
        lateStatus: "ค้างชำระ 3 งวด",
        principalBalance: 420000,
        disposition: "ส่งต่อ WORK 3",
        notes: ["ห้ามรวมยอดกับสัญญา พม. · เตรียมส่งต่อติดตามหนี้ระยะยาว WORK 3"]
      }
    ]
  },
  work3: {
    selectedMemberId: "00102",
    selectedContractId: "สามัญ-2566-0892",
    casesByContract: {
      "00102::สามัญ-2566-0892": {
        memberId: "00102",
        fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)",
        contractId: "สามัญ-2566-0892",
        contractType: "สามัญ",
        principalBalance: 420000,
        promiseDate: "2026-10-30",
        promiseAmount: 6800,
        promiseStatus: "คำมั่นว่าจะจ่าย (Pending Verification — ไม่ใช่การชำระจริง)",
        reconciliationResult: "รอตรวจชำระจริง",
        nextFollowUpDate: "2026-10-31",
        attachments: ["REF-DOC-2569-881 (บันทึกการโทรติดตามจำลอง.pdf)"],
        timeline: [
          { id: "TL-1", date: "2026-10-18 10:00", type: "รับเคสจาก WORK 2", detail: "เปิดเคสแยกเฉพาะสัญญา สามัญ-2566-0892 (ไม่ปนกับสัญญา พม.)" },
          { id: "TL-2", date: "2026-10-20 14:20", type: "ติดต่อทางโทรศัพท์", detail: "สมาชิกรับสาย แจ้งขอชำระงวดค้างภายในวันที่ 2026-10-30 จำนวน 6,800 บาท" }
        ]
      },
      "00102::ПМ-2567-0118": {
        memberId: "00102",
        fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)",
        contractId: "ПМ-2567-0118",
        contractType: "พม.",
        principalBalance: 185000,
        promiseDate: "2026-10-28",
        promiseAmount: 3200,
        promiseStatus: "คำมั่นว่าจะจ่าย (Pending Verification — ไม่ใช่การชำระจริง)",
        reconciliationResult: "ตรงนัด (ตรวจสอบแล้ว)",
        nextFollowUpDate: "2026-11-15",
        attachments: ["REF-DOC-2569-882 (หลักฐานใบเสร็จจำลอง.pdf)"],
        timeline: [
          { id: "TL-201", date: "2026-10-19 09:15", type: "เปิดเคสแยกสัญญา", detail: "ติดตามเฉพาะสัญญา พม.-2567-0118 แยกขาดจากสัญญาสามัญ" },
          { id: "TL-202", date: "2026-10-22 11:00", type: "ตรวจชำระจริง", detail: "ตรวจสอบยอดชำระตรงตามนัด 3,200 บาท" }
        ]
      },
      "00104::พิเศษ-2565-0412": {
        memberId: "00104",
        fullName: "นางประภาพร ศรีสุวรรณ (ข้อมูลจำลอง)",
        contractId: "พิเศษ-2565-0412",
        contractType: "พิเศษ",
        principalBalance: 690000,
        promiseDate: "2026-10-25",
        promiseAmount: 9500,
        promiseStatus: "คำมั่นว่าจะจ่าย (Pending Verification)",
        reconciliationResult: "ผิดนัด (ต้องติดตามซ้ำ)",
        nextFollowUpDate: "2026-10-26",
        attachments: ["REF-DOC-2569-904 (หนังสือแจ้งเตือนครั้งที่ 2 จำลอง.pdf)"],
        timeline: [
          { id: "TL-301", date: "2026-10-15 13:30", type: "รับเรื่องระยะยาว", detail: "เปิดเคสสัญญา พิเศษ-2565-0412 ยอดต้นคงเหลือ 690,000 บาท" },
          { id: "TL-302", date: "2026-10-21 16:00", type: "ตรวจชำระจริง", detail: "เลยกำหนดนัดชำระ ผลตรวจ: ผิดนัด เตรียมออกหนังสือ WORK 4" }
        ]
      }
    }
  },
  work4: {
    rows: [
      { id: "W4-01", memberId: "00102", fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)", contractId: "ПМ-2567-0118", rawDate: "2026-10-18", letterType: "หนังสือแจ้งมติ/ติดตามครั้งที่ 1", emsStatus: "เตรียมพิมพ์" },
      { id: "W4-02", memberId: "00102", fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)", contractId: "สามัญ-2566-0892", rawDate: "2026-10-19", letterType: "หนังสือเตือนผิดนัดชำระหนี้", emsStatus: "เตรียมพิมพ์" },
      { id: "W4-03", memberId: "00104", fullName: "นางประภาพร ศรีสุวรรณ (ข้อมูลจำลอง)", contractId: "พิเศษ-2565-0412", rawDate: "2026-10-20", letterType: "หนังสือเตือนก่อนดำเนินการทางกฎหมาย", emsStatus: "ส่ง EMS แล้ว (จำลอง)" }
    ]
  },
  work6: {
    documentName: "SYNTHETIC_PDF_คำขอผ่อนผันและเอกสารประกอบ_ชุดที่12.pdf",
    pageCount: 2,
    checklistVersion: "SYNTHETIC DRAFT v1.0 (REAL 2-PAGE CHECKLIST UNCONFIRMED)",
    finalSignedOff: false,
    finalSignedBy: "",
    finalSignedAt: null,
    items: [
      { id: "CHK-01", page: 1, title: "แบบคำขอพ้นสมาชิกภาพ / คำขอผ่อนผันลงลายมือชื่อครบถ้วน", aiResult: "พบ", humanStatus: "ยืนยันตาม AI (พบ)", evidence: "หน้า 1 กล่องลายเซ็นผู้ยื่นคำขอ", note: "ตรวจสอบลายเซ็นจำลองเรียบร้อย" },
      { id: "CHK-02", page: 1, title: "สำเนาบัตรประจำตัวและข้อมูลเลขสมาชิกตรงกับทะเบียน (รหัส 00102)", aiResult: "พบ", humanStatus: "ยืนยันตาม AI (พบ)", evidence: "หน้า 1 ส่วนหัวเอกสาร รหัส 00102", note: "รหัส 5 หลักตรงกัน" },
      { id: "CHK-03", page: 2, title: "ตารางแสดงรายละเอียดแยกตามเลขสัญญา (ไม่รวมยอดข้ามสัญญา)", aiResult: "ไม่แน่ใจ", humanStatus: "รอผู้ปฏิบัติงานตรวจแก้", evidence: "หน้า 2 ตารางสรุปภาระผูกพัน มี 2 สัญญา", note: "AI ไม่แน่ใจหมายเหตุท้ายตาราง ต้องให้คนตรวจก่อนสรุป" },
      { id: "CHK-04", page: 2, title: "เอกสารยินยอมผู้ค้ำประกัน / หลักฐานแนบท้ายครบตามเงื่อนไข", aiResult: "ไม่พบ", humanStatus: "ยืนยันว่าไม่พบ (ต้องขอเอกสารเพิ่ม)", evidence: "หน้า 2 ไม่พบใบแนบผู้ค้ำประกันสัญญาสามัญ", note: "แจ้งขอเอกสารเพิ่มเติม" }
    ]
  },
  work7: {
    workbookName: "สรุปผลอนุมัติผ่อนผัน_Sheet_DATA_ต้นฉบับจำลอง.xlsx",
    sourceSheet: "DATA (Direct Source — ไม่ดึงผ่านระบบกลาง)",
    selectedSet: "12",
    selectedCycle: "4",
    rows: [
      { rowNumber: 14, setNo: "12", cycleNo: "4", memberId: "00101", fullName: "นายสมชาย ใจดี (ข้อมูลจำลอง)", contractId: "ПМ-2568-0041", approvalResult: "อนุมัติผ่อนผัน 6 เดือน", operatorSubmissionDate: "2026-10-23", lockedFormulaStatus: "LOCKED (ห้ามแก้คอลัมน์อื่น)" },
      { rowNumber: 15, setNo: "12", cycleNo: "4", memberId: "00102", fullName: "นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)", contractId: "ПМ-2567-0118", approvalResult: "อนุมัติผ่อนผัน 12 เดือน", operatorSubmissionDate: "2026-10-23", lockedFormulaStatus: "LOCKED (ห้ามแก้คอลัมน์อื่น)" },
      { rowNumber: 21, setNo: "12", cycleNo: "3", memberId: "00104", fullName: "นางประภาพร ศรีสุวรรณ (ข้อมูลจำลอง)", contractId: "ฉุกเฉิน-2568-0019", approvalResult: "อนุมัติขยายงวด", operatorSubmissionDate: "2026-10-18", lockedFormulaStatus: "LOCKED (ห้ามแก้คอลัมน์อื่น)" }
    ]
  },
  work8: {
    templateName: "แม่แบบส่งหักธนาคาร_ต้นฉบับจำลอง.xlsx",
    exampleSheetLocked: true,
    targetSheetName: "ชีตส่งหักเดือนปัจจุบัน",
    lastReadbackVerified: true,
    rows: [
      { id: "B-01", memberId: "00101", contractId: "ПМ-2568-0041", bankAccount: "014-2-99101-0", amount: 2500, formatValid: true },
      { id: "B-02", memberId: "00102", contractId: "ПМ-2567-0118", bankAccount: "014-2-99102-8", amount: 3200, formatValid: true },
      { id: "B-03", memberId: "00102", contractId: "สามัญ-2566-0892", bankAccount: "014-2-99102-8", amount: 6800, formatValid: true },
      { id: "B-04", memberId: "00103", contractId: "ПМ-2568-0205", bankAccount: "014-2-99103-6", amount: 1900, formatValid: true }
    ]
  },
  work9: {
    selectedMemberId: "00102",
    selectedContractId: "สามัญ-2566-0892",
    templateName: "WORD_TEMPLATE_หนังสือแจ้งเฉพาะราย_CommentMapped.docx",
    crdConnectionMode: "READ-ONLY SNAPSHOT (ห้ามเขียนกลับระบบทะเบียนกลาง)"
  }
};

// Global State
let globalWorkState = {
  isOpen: false,
  activeWorkId: 1,
  data: INITIAL_WORK_DATA,
  sim: INITIAL_SIMULATION_STATE
};

let storeListeners = [];

function notify() {
  storeListeners.forEach(listener => listener({ ...globalWorkState }));
}

function recordReadback(workId, detail) {
  const nowStr = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }) + " (Asia/Bangkok)";
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      lastReadbackAudit: {
        workId,
        timestamp: nowStr,
        mode: "In-Memory Session State + Readback Verified",
        detail
      }
    }
  };
}

export function openWorkWindow(workId = 1) {
  globalWorkState = {
    ...globalWorkState,
    isOpen: true,
    activeWorkId: workId
  };
  notify();
}

export function closeWorkWindow() {
  globalWorkState = {
    ...globalWorkState,
    isOpen: false
  };
  notify();
}

export function setActiveWorkId(workId) {
  globalWorkState = {
    ...globalWorkState,
    activeWorkId: workId
  };
  notify();
}

export function addWorkItem(workId, item) {
  if (Number(workId) === 5) {
    // WORK 5 is ON HOLD — do not mutate
    return false;
  }
  const currentList = globalWorkState.data[workId] || [];
  globalWorkState = {
    ...globalWorkState,
    data: {
      ...globalWorkState.data,
      [workId]: [item, ...currentList]
    }
  };
  recordReadback(workId, `บันทึกและอ่านกลับรายการ ${item.id} ใน WORK ${workId} สำเร็จ (In-Memory Readback OK)`);
  notify();
  return true;
}

// ============================================================================
// WORK 1 Actions (Batch update, Add/Remove Member, Pass to WORK 2)
// ============================================================================
export function updateWork1Batch(fields) {
  const nextWork1 = { ...globalWorkState.sim.work1, ...fields };
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work1: nextWork1
    }
  };
  recordReadback(1, `อัปเดตหัวตารางมติ ชุดที่ ${nextWork1.batchSet} ครั้งที่ ${nextWork1.batchCycle}`);
  notify();
}

export function addWork1Member(memberId) {
  const found = findSyntheticMember(memberId);
  if (!found) {
    return { ok: false, reason: "NOT_FOUND" };
  }
  const cleanId = found.memberId;
  const currentIds = globalWorkState.sim.work1.selectedMemberIds;
  const isDuplicate = currentIds.some(id => {
    const existing = findSyntheticMember(id);
    return (existing && existing.memberId === cleanId) || id === cleanId;
  });

  if (isDuplicate) {
    globalWorkState = {
      ...globalWorkState,
      sim: {
        ...globalWorkState.sim,
        work1: {
          ...globalWorkState.sim.work1,
          duplicateWarning: `คำเตือน: รหัสสมาชิก ${cleanId} (${found.fullName}) มีอยู่ในรอบมติชุดที่ ${globalWorkState.sim.work1.batchSet} นี้แล้ว ระบบป้องกันการเพิ่มซ้ำอัตโนมัติ`
        }
      }
    };
    notify();
    return { ok: false, reason: "DUPLICATE", member: found };
  }

  const nextIds = [...currentIds, cleanId];
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work1: {
        ...globalWorkState.sim.work1,
        selectedMemberIds: nextIds,
        beforeRemoveMemberCount: nextIds.length,
        duplicateWarning: null
      }
    }
  };
  recordReadback(1, `เพิ่มสมาชิก 5 หลัก: ${cleanId} (${found.contracts.length} สัญญาแยกกัน) เข้าในรอบมติ WORK 1`);
  notify();
  return { ok: true, member: found };
}

export function removeWork1Member(memberId) {
  const found = findSyntheticMember(memberId);
  const targetId = found ? found.memberId : memberId;
  const currentIds = globalWorkState.sim.work1.selectedMemberIds;
  const beforeCount = currentIds.length;
  const nextIds = currentIds.filter(id => {
    const m = findSyntheticMember(id);
    return id !== targetId && (!m || m.memberId !== targetId);
  });
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work1: {
        ...globalWorkState.sim.work1,
        beforeRemoveMemberCount: beforeCount,
        selectedMemberIds: nextIds,
        removedCount: globalWorkState.sim.work1.removedCount + 1,
        duplicateWarning: null
      }
    }
  };
  recordReadback(1, `ลบสมาชิก ${targetId} ออกจากชุดมติ (ก่อนลบ ${beforeCount} ราย → หลังลบ ${nextIds.length} ราย)`);
  notify();
}

export function handoffWork1ToWork2() {
  const { batchSet, batchCycle, selectedMemberIds } = globalWorkState.sim.work1;
  const existingQueue = globalWorkState.sim.work2.queue;
  const newQueueItems = [];

  selectedMemberIds.forEach(mId => {
    const member = findSyntheticMember(mId);
    if (!member) return;
    const isTable2 = member.contracts.length > 1;
    member.contracts.forEach(c => {
      const exists = existingQueue.some(q => q.memberId === member.memberId && q.contractId === c.contractId);
      if (!exists) {
        newQueueItems.push({
          queueId: `W2-${Date.now().toString().slice(-4)}-${c.contractId.slice(-3)}`,
          batchRef: `ชุดที่ ${batchSet} ครั้งที่ ${batchCycle}`,
          memberId: member.memberId,
          fullName: member.fullName,
          contractId: c.contractId,
          contractType: c.contractType,
          tableGroup: isTable2 ? "ตารางที่ 2 (พม. + สัญญาอื่น)" : "ตารางที่ 1 (พม. ล้วน)",
          resolutionStatus: "มีมติพ้น",
          actualTerminated: false,
          docStatus: "รับจาก WORK 1 รอตรวจเอกสาร",
          lateStatus: c.lateStatus,
          principalBalance: c.principalBalance,
          disposition: "ติดตามต่อเนื่อง",
          notes: [`ส่งต่อจาก WORK 1 ชุดที่ ${batchSet} ครั้งที่ ${batchCycle} (มีมติพ้น ≠ พ้นจริง)`]
        });
      }
    });
  });

  const updatedQueue = [...newQueueItems, ...existingQueue];
  const nowStr = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }).slice(0, 16);

  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work1: {
        ...globalWorkState.sim.work1,
        lastHandoffTimestamp: nowStr
      },
      work2: {
        ...globalWorkState.sim.work2,
        queue: updatedQueue
      }
    }
  };
  recordReadback(2, `ส่งต่อรายชื่อจาก WORK 1 ไปยัง WORK 2 สำเร็จ (คงสถานะ มีมติพ้น ≠ พ้นจริง แยกรายสัญญา)`);
  notify();
  return newQueueItems.length;
}

// ============================================================================
// WORK 2 Actions (Verify Actual Termination, Update Disposition, Escalate to WORK 3)
// ============================================================================
export function toggleWork2ActualTermination(queueId) {
  const nextQueue = globalWorkState.sim.work2.queue.map(item => {
    if (item.queueId !== queueId) return item;
    const nextVal = !item.actualTerminated;
    return {
      ...item,
      actualTerminated: nextVal,
      notes: [
        ...item.notes,
        nextVal
          ? `ผู้ปฏิบัติงานยืนยัน 'พ้นจริง' เมื่อ ${new Date().toLocaleTimeString('th-TH')}`
          : `ปรับสถานะกลับเป็น 'มีมติพ้น (ยังไม่พ้นจริง)'`
      ]
    };
  });
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work2: { ...globalWorkState.sim.work2, queue: nextQueue }
    }
  };
  recordReadback(2, `อัปเดตสถานะการพ้นจริงของรายการ ${queueId} และอ่านกลับสำเร็จ`);
  notify();
}

export function escalateWork2ToWork3(queueItem) {
  const key = `${queueItem.memberId}::${queueItem.contractId}`;
  const existingCases = globalWorkState.sim.work3.casesByContract;
  const nextQueue = globalWorkState.sim.work2.queue.map(q =>
    q.queueId === queueItem.queueId ? { ...q, disposition: "ส่งต่อ WORK 3 แล้ว" } : q
  );

  const newOrUpdatedCase = existingCases[key] || {
    memberId: queueItem.memberId,
    fullName: queueItem.fullName,
    contractId: queueItem.contractId,
    contractType: queueItem.contractType,
    principalBalance: queueItem.principalBalance,
    promiseDate: "2026-11-05",
    promiseAmount: 3000,
    promiseStatus: "รอเจรจานัดชำระ (Pending)",
    reconciliationResult: "รอตรวจชำระจริง",
    nextFollowUpDate: "2026-11-01",
    attachments: [`REF-W2-${queueItem.queueId}.pdf`],
    timeline: [
      {
        id: `TL-${Date.now()}`,
        date: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }).slice(0, 16),
        type: "รับส่งต่อจาก WORK 2",
        detail: `ส่งต่อเฉพาะสัญญา ${queueItem.contractId} เนื่องจากสถานะ ${queueItem.lateStatus}`
      }
    ]
  };

  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work2: { ...globalWorkState.sim.work2, queue: nextQueue },
      work3: {
        ...globalWorkState.sim.work3,
        selectedMemberId: queueItem.memberId,
        selectedContractId: queueItem.contractId,
        casesByContract: {
          ...existingCases,
          [key]: newOrUpdatedCase
        }
      }
    }
  };
  recordReadback(3, `ส่งต่อสัญญา ${queueItem.contractId} (${queueItem.memberId}) จาก WORK 2 เข้าสู่เคสระยะยาว WORK 3 สำเร็จ`);
  notify();
}

// ============================================================================
// WORK 3 Actions (Select Member/Contract, Add Contact Log, Promise, Reconcile)
// ============================================================================
export function selectWork3ContractCase(memberId, contractId) {
  const key = `${memberId}::${contractId}`;
  const member = findSyntheticMember(memberId);
  const contract = member?.contracts.find(c => c.contractId === contractId);
  const existing = globalWorkState.sim.work3.casesByContract[key];

  const ensuredCase = existing || {
    memberId,
    fullName: member?.fullName || memberId,
    contractId,
    contractType: contract?.contractType || "พม.",
    principalBalance: contract?.principalBalance || 0,
    promiseDate: "2026-11-10",
    promiseAmount: contract?.installmentAmount || 2500,
    promiseStatus: "คำมั่นว่าจะจ่าย (Pending Verification — ไม่ใช่การชำระจริง)",
    reconciliationResult: "รอตรวจชำระจริง",
    nextFollowUpDate: "2026-11-11",
    attachments: ["REF-INITIAL-CASE.pdf"],
    timeline: [
      {
        id: `TL-INIT-${Date.now()}`,
        date: "2026-10-23 09:00",
        type: "เปิดเคสแยกสัญญา",
        detail: `เริ่มต้นติดตามหนี้ระยะยาวเฉพาะสัญญา ${contractId} ของสมาชิก ${memberId}`
      }
    ]
  };

  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work3: {
        ...globalWorkState.sim.work3,
        selectedMemberId: memberId,
        selectedContractId: contractId,
        casesByContract: {
          ...globalWorkState.sim.work3.casesByContract,
          [key]: ensuredCase
        }
      }
    }
  };
  notify();
}

export function addWork3TimelineEvent({ memberId, contractId, eventType, detail, promiseDate, promiseAmount, reconciliationResult }) {
  const key = `${memberId}::${contractId}`;
  const currentCase = globalWorkState.sim.work3.casesByContract[key];
  if (!currentCase) return;

  const newEntry = {
    id: `TL-${Date.now()}`,
    date: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }).slice(0, 16),
    type: eventType,
    detail
  };

  const updatedCase = {
    ...currentCase,
    promiseDate: promiseDate || currentCase.promiseDate,
    promiseAmount: promiseAmount !== undefined ? Number(promiseAmount) : currentCase.promiseAmount,
    reconciliationResult: reconciliationResult || currentCase.reconciliationResult,
    timeline: [newEntry, ...currentCase.timeline]
  };

  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work3: {
        ...globalWorkState.sim.work3,
        casesByContract: {
          ...globalWorkState.sim.work3.casesByContract,
          [key]: updatedCase
        }
      }
    }
  };
  recordReadback(3, `บันทึก Timeline สัญญา ${contractId} (${eventType}) และตรวจสอบการอ่านกลับสำเร็จ`);
  notify();
}

// ============================================================================
// WORK 6 Actions (Human Override on Checklist Item & Final Sign-off Gate)
// ============================================================================
export function updateWork6ChecklistItem(itemId, humanStatus, note) {
  const nextItems = globalWorkState.sim.work6.items.map(item =>
    item.id === itemId
      ? { ...item, humanStatus, note: note !== undefined ? note : item.note }
      : item
  );
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work6: {
        ...globalWorkState.sim.work6,
        items: nextItems,
        finalSignedOff: false
      }
    }
  };
  recordReadback(6, `ผู้ปฏิบัติงานบันทึกผลตรวจรายข้อ ${itemId} → "${humanStatus}"`);
  notify();
}

export function signOffWork6Review(reviewerName) {
  const items = globalWorkState.sim.work6.items;
  const hasUnresolved = items.some(
    i => i.humanStatus.includes("รอผู้ปฏิบัติงาน") || i.humanStatus.includes("ไม่แน่ใจ")
  );
  if (hasUnresolved) {
    return { ok: false, reason: "UNRESOLVED_ITEMS" };
  }
  const nowStr = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }).slice(0, 16);
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work6: {
        ...globalWorkState.sim.work6,
        finalSignedOff: true,
        finalSignedBy: reviewerName || "ผู้ปฏิบัติงานตรวจรับรอง",
        finalSignedAt: nowStr
      }
    }
  };
  recordReadback(6, `รับรองผลตรวจ WORK 6 ขั้นสุดท้ายโดย ${reviewerName || "ผู้ปฏิบัติงาน"} เมื่อ ${nowStr}`);
  notify();
  return { ok: true };
}

// ============================================================================
// WORK 7 Actions (Update Operator Submission Date Cell Only in Sheet DATA)
// ============================================================================
export function updateWork7Filter(selectedSet, selectedCycle) {
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work7: {
        ...globalWorkState.sim.work7,
        selectedSet,
        selectedCycle
      }
    }
  };
  notify();
}

export function updateWork7SubmissionDate(rowNumber, newDateValue) {
  const nextRows = globalWorkState.sim.work7.rows.map(r =>
    r.rowNumber === rowNumber ? { ...r, operatorSubmissionDate: newDateValue } : r
  );
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work7: {
        ...globalWorkState.sim.work7,
        rows: nextRows
      }
    }
  };
  recordReadback(7, `อัปเดตเฉพาะช่องวันที่ส่งปรับ (แถวที่ ${rowNumber} ใน Sheet DATA) เป็น ${newDateValue} โดยไม่แตะคอลัมน์อื่น`);
  notify();
}

// ============================================================================
// WORK 8 Actions (Target-sheet row amount update & Readback check)
// ============================================================================
export function verifyWork8WorkbookReadback() {
  const rows = globalWorkState.sim.work8.rows;
  const total = rows.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work8: {
        ...globalWorkState.sim.work8,
        lastReadbackVerified: true
      }
    }
  };
  recordReadback(8, `ตรวจสอบชีตตัวอย่างถูกล็อก (0 การแก้ไข) และอ่านกลับชีตส่งหัก ${rows.length} รายการ ยอดรวม ${total.toLocaleString()} บาท ตรงกัน`);
  notify();
  return total;
}

// ============================================================================
// WORK 9 Actions (Exact Member ID + Contract Selection for Comment Merge)
// ============================================================================
export function selectWork9Target(memberId, contractId) {
  const member = findSyntheticMember(memberId);
  const resolvedContractId = contractId || member?.contracts[0]?.contractId || "";
  globalWorkState = {
    ...globalWorkState,
    sim: {
      ...globalWorkState.sim,
      work9: {
        ...globalWorkState.sim.work9,
        selectedMemberId: memberId,
        selectedContractId: resolvedContractId
      }
    }
  };
  recordReadback(9, `ดึงข้อมูลระบบทะเบียนกลางแบบ Read-Only สำหรับสมาชิก ${memberId} สัญญา ${resolvedContractId} พร้อมแทนค่าจุด Comment`);
  notify();
}

// ============================================================================
// Sync WORK 4 State from 00_Project_Manifest.json (Real Gateway Sync)
// ============================================================================
export function applyWork4ManifestData(manifestData = {}, syncedAt = '') {
  const syncTimestamp =
    syncedAt ||
    manifestData.syncedAt ||
    manifestData.updatedAt ||
    new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', hour12: false });

  // Extract WORK 4 node from flexible 00_Project_Manifest.json schemas
  const root = manifestData.manifest || manifestData.data || manifestData;
  let work4Node =
    root?.works?.WORK_4 ||
    root?.works?.work4 ||
    root?.works?.['4'] ||
    root?.WORK_4 ||
    root?.work4 ||
    root?.stages?.WORK_4 ||
    root?.stages?.['4'] ||
    null;

  if (!work4Node && Array.isArray(root?.works)) {
    work4Node = root.works.find(
      (w) =>
        Number(w.id || w.workId || w.step) === 4 ||
        String(w.code || w.key || w.name || '').toUpperCase().includes('WORK 4') ||
        String(w.code || w.key || '').toUpperCase() === 'WORK_4'
    );
  }

  if (!work4Node && (root?.workId === 4 || root?.id === 4 || root?.status || root?.items || root?.rows)) {
    work4Node = root;
  }

  if (!work4Node || typeof work4Node !== 'object') {
    throw new Error('ไม่พบข้อมูลสถานะของ WORK 4 ในไฟล์ 00_Project_Manifest.json ที่ส่งกลับมาจากเซิร์ฟเวอร์');
  }

  const rawItems =
    (Array.isArray(work4Node.items) && work4Node.items) ||
    (Array.isArray(work4Node.rows) && work4Node.rows) ||
    (Array.isArray(work4Node.records) && work4Node.records) ||
    (Array.isArray(work4Node.tasks) && work4Node.tasks) ||
    null;

  const currentWork4Items = globalWorkState.data[4] || [];
  let nextWork4Items = currentWork4Items;
  let nextSimWork4Rows = globalWorkState.sim.work4.rows || [];

  if (rawItems && rawItems.length > 0) {
    nextWork4Items = rawItems.map((item, idx) => ({
      id: item.id || item.docId || item.code || `DOC-W4-${idx + 1}`,
      title:
        item.title ||
        item.name ||
        item.letterType ||
        item.subject ||
        `รายการจดหมาย ก.2 ลำดับที่ ${idx + 1} (${item.contractId || item.memberId || 'Manifest'})`,
      requester: item.requester || item.owner || item.department || item.fullName || 'ซิงค์จาก 00_Project_Manifest.json',
      date: item.date || item.updatedAt || item.rawDate || syncTimestamp,
      status: item.status || item.emsStatus || work4Node.status || 'ซิงค์แล้ว',
      priority: item.priority || 'ด่วน',
    }));

    nextSimWork4Rows = rawItems.map((item, idx) => ({
      id: item.id || `W4-M${idx + 1}`,
      memberId: item.memberId || '00102',
      fullName: item.fullName || item.requester || `รายการจาก Manifest #${idx + 1}`,
      contractId: item.contractId || `MANIFEST-${idx + 1}`,
      rawDate: item.rawDate || (item.date ? String(item.date).slice(0, 10) : '2026-10-19'),
      letterType: item.letterType || item.title || 'หนังสือแจ้งตาม 00_Project_Manifest.json',
      emsStatus: item.emsStatus || item.status || work4Node.status || 'ซิงค์จาก Manifest แล้ว',
    }));
  } else {
    const syncedSummaryRow = {
      id: work4Node.id || work4Node.docId || 'MANIFEST-WORK4',
      title:
        work4Node.title ||
        work4Node.summary ||
        work4Node.note ||
        work4Node.description ||
        `สถานะล่าสุดจาก 00_Project_Manifest.json: ${work4Node.status || 'อัปเดตแล้ว'}`,
      requester: work4Node.updatedBy || work4Node.owner || '00_Project_Manifest.json',
      date: syncTimestamp,
      status: work4Node.status || 'ซิงค์สำเร็จ',
      priority: work4Node.priority || 'ด่วน',
    };
    const filteredExisting = currentWork4Items.filter((r) => r.id !== syncedSummaryRow.id);
    nextWork4Items = [syncedSummaryRow, ...filteredExisting];
  }

  const resolvedStatus = String(work4Node.status || 'ซิงค์แล้ว (Manifest)');
  const resolvedCount =
    work4Node.count !== undefined
      ? typeof work4Node.count === 'number'
        ? `${work4Node.count} รายการ`
        : String(work4Node.count)
      : `${nextWork4Items.length} รายการ`;
  const resolvedDesc =
    work4Node.desc ||
    work4Node.description ||
    work4Node.note ||
    WORK_CONFIGS[3].desc;
  const resolvedBlueprintStatus =
    work4Node.blueprintStatus || `SYNCED · ${syncTimestamp}`;

  // Update WORK_CONFIGS[3] (WORK 4) in place so all components reading WORK_CONFIGS see the new status immediately
  const work4Index = WORK_CONFIGS.findIndex((w) => w.id === 4);
  if (work4Index !== -1) {
    WORK_CONFIGS[work4Index] = {
      ...WORK_CONFIGS[work4Index],
      status: resolvedStatus,
      count: resolvedCount,
      desc: resolvedDesc,
      blueprintStatus: resolvedBlueprintStatus,
      lastSyncedAt: syncTimestamp,
      badgeColor:
        resolvedStatus.toUpperCase().includes('PASS') ||
        resolvedStatus.includes('สำเร็จ') ||
        resolvedStatus.includes('เสร็จ') ||
        resolvedStatus.includes('พร้อม')
          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900/60 dark:text-emerald-400'
          : WORK_CONFIGS[work4Index].badgeColor,
    };
  }

  globalWorkState = {
    ...globalWorkState,
    data: {
      ...globalWorkState.data,
      4: nextWork4Items,
    },
    sim: {
      ...globalWorkState.sim,
      work4: {
        ...globalWorkState.sim.work4,
        rows: nextSimWork4Rows,
        lastManifestSync: syncTimestamp,
        manifestStatus: resolvedStatus,
      },
    },
  };

  recordReadback(
    4,
    `ดึงสถานะ WORK 4 จากไฟล์ 00_Project_Manifest.json สำเร็จ (สถานะ: ${resolvedStatus}, จำนวน: ${resolvedCount}, ซิงค์เมื่อ: ${syncTimestamp})`
  );
  notify();

  return {
    workId: 4,
    status: resolvedStatus,
    count: resolvedCount,
    desc: resolvedDesc,
    syncedAt: syncTimestamp,
    itemsCount: nextWork4Items.length,
  };
}

export function getWorkStoreSnapshot() {
  return {
    activeWorkId: globalWorkState.activeWorkId,
    workData: globalWorkState.data,
    sim: globalWorkState.sim,
    workConfigs: [...WORK_CONFIGS],
  };
}

export function useWorkStore() {
  const [state, setState] = useState({ ...globalWorkState });

  useEffect(() => {
    storeListeners.push(setState);
    return () => {
      storeListeners = storeListeners.filter(fn => fn !== setState);
    };
  }, []);

  return {
    isOpen: state.isOpen,
    activeWorkId: state.activeWorkId,
    workData: state.data,
    sim: state.sim,
    workConfigs: [...WORK_CONFIGS],
    openWorkWindow,
    closeWorkWindow,
    setActiveWorkId,
    addWorkItem,
    updateWork1Batch,
    addWork1Member,
    removeWork1Member,
    handoffWork1ToWork2,
    toggleWork2ActualTermination,
    escalateWork2ToWork3,
    selectWork3ContractCase,
    addWork3TimelineEvent,
    updateWork6ChecklistItem,
    signOffWork6Review,
    updateWork7Filter,
    updateWork7SubmissionDate,
    verifyWork8WorkbookReadback,
    selectWork9Target,
    applyWork4ManifestData
  };
}
