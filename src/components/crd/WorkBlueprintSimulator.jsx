import React, { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, AlertTriangle, ShieldAlert, Lock, ArrowRight, FileSpreadsheet,
  FileText, UserCheck, Trash2, Plus, Eye, RefreshCw, ExternalLink, Clock, BookOpen,
  Hash
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import {
  WORK_BLUEPRINTS,
  SYNTHETIC_MEMBERS,
  useWorkStore,
  findSyntheticMember,
  format5DigitMemberId
} from '@/lib/crd-work-store';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';

// Helper: Convert YYYY-MM-DD to Thai display date without mutating raw date
function formatThaiPrintDate(isoDate) {
  if (!isoDate) return "-";
  const months = [
    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
  ];
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const yearBE = Number(parts[0]) + 543;
  const monthName = months[Number(parts[1]) - 1] || parts[1];
  const day = Number(parts[2]);
  return `${day} ${monthName} ${yearBE}`;
}

// Component: ช่องกรอกรหัสสมาชิก 5 ช่อง (รหัส 5 หลัก) พร้อมตัวอย่างตามที่กำหนด
function FiveDigitMemberInput({ onAddMember }) {
  const [digits, setDigits] = useState(['0', '0', '0', '0', '1']);
  const inputRefs = useRef([]);

  const currentFiveDigits = digits.join('');
  const candidate = useMemo(() => {
    if (currentFiveDigits.length < 5 || digits.some(d => !d)) return null;
    return findSyntheticMember(currentFiveDigits);
  }, [currentFiveDigits, digits]);

  const handleDigitChange = (index, rawVal) => {
    const cleaned = rawVal.replace(/\D/g, '');
    const char = cleaned.slice(-1) || '';
    const nextDigits = [...digits];
    nextDigits[index] = char;
    setDigits(nextDigits);

    if (char && index < 4) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const nextDigits = [...digits];
        nextDigits[index - 1] = '';
        setDigits(nextDigits);
        inputRefs.current[index - 1]?.focus();
      } else {
        const nextDigits = [...digits];
        nextDigits[index] = '';
        setDigits(nextDigits);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 4) {
      inputRefs.current[index + 1]?.focus();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleTriggerAdd();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    const nums = pasted.replace(/\D/g, '');
    if (!nums) return;
    const formatted = nums.length < 5 ? nums.padStart(5, '0') : nums.slice(0, 5);
    setDigits(formatted.split('').slice(0, 5));
    inputRefs.current[4]?.focus();
  };

  const handleSetSample = (targetId) => {
    const formatted = format5DigitMemberId(targetId);
    setDigits(formatted.split(''));
  };

  const handleTriggerAdd = () => {
    const id = digits.join('');
    if (id.length < 5 || digits.some(d => !d)) {
      toast.error('กรุณากรอกรหัสสมาชิกให้ครบทั้ง 5 ช่อง (5 หลัก)');
      return;
    }
    onAddMember(id);
  };

  return (
    <div className="space-y-3 p-4 rounded-2xl bg-card border border-border shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border/60 pb-2">
        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Hash className="h-4 w-4 text-blue-600" />
          <span>ช่องกรอกรหัสสมาชิก 5 หลัก (ข้อความ 5 หลัก: 00001, 00002, 00003)</span>
        </label>
        <span className="text-[11px] font-mono text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md">
          {digits.filter(Boolean).length}/5 หลัก
        </span>
      </div>

      {/* The 5 Digit Input Boxes */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-2 justify-center sm:justify-start" onPaste={handlePaste}>
          {[0, 1, 2, 3, 4].map((idx) => {
            const val = digits[idx] || '';
            const isFilled = Boolean(val);
            return (
              <div key={idx} className="flex flex-col items-center gap-1">
                <input
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={val}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className={`w-11 h-12 text-center font-mono text-xl font-bold rounded-xl border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-inner ${
                    isFilled
                      ? 'bg-blue-500/10 border-blue-400 text-blue-700 dark:text-blue-300'
                      : 'bg-background border-border text-foreground'
                  }`}
                  placeholder={`${idx + 1}`}
                  aria-label={`รหัสสมาชิกหลักที่ ${idx + 1}`}
                />
                <span className="text-[10px] font-mono text-muted-foreground">ช่อง {idx + 1}</span>
              </div>
            );
          })}
        </div>

        <Button
          type="button"
          onClick={handleTriggerAdd}
          className="h-12 rounded-xl px-4 text-xs font-bold gap-1.5 bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>เพิ่มรหัสสมาชิก 5 หลัก</span>
        </Button>
      </div>

      {/* Quick Sample Selector Chips */}
      <div className="space-y-1.5 pt-1">
        <div className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
          <span>คลิกเลือกตัวอย่างรหัส 5 หลัก (ค่าเริ่มต้นทดสอบ 00001, 00002, 00003):</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {SYNTHETIC_MEMBERS.map((m) => {
            const isMatch = currentFiveDigits === m.memberId;
            return (
              <button
                key={m.memberId}
                type="button"
                onClick={() => handleSetSample(m.memberId)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer border flex items-center gap-1 ${
                  isMatch
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs font-bold'
                    : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border-border/60'
                }`}
              >
                <span className="font-bold underline decoration-blue-400">{m.memberId}</span>
                <span className="text-[10px] opacity-85">({m.contracts.length} สัญญา)</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Candidate Preview */}
      {candidate ? (
        <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-200 dark:border-blue-900/60 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 truncate">
            <UserCheck className="h-4 w-4 text-blue-600 shrink-0" />
            <span className="truncate">
              <strong>รหัส 5 หลัก: {candidate.memberId}</strong> — {candidate.fullName} ({candidate.branch || candidate.department})
            </span>
          </div>
          <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-md font-semibold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300">
            {candidate.contracts.length === 1 ? 'ตาราง 1 (พม. ล้วน)' : `ตาราง 2 (${candidate.contracts.length} สัญญาแยก)`}
          </span>
        </div>
      ) : (
        <div className="p-2 rounded-xl bg-muted/40 border border-border/60 text-[11px] text-muted-foreground flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>ใส่เลขให้ครบ 5 ช่อง หรือกดปุ่มตัวอย่างด้านบน (เช่น 00001, 00002, 00003)</span>
        </div>
      )}
    </div>
  );
}

export default function WorkBlueprintSimulator({ workId = 1, onSwitchWork }) {
  const { tone } = useThemeTone();
  const {
    sim,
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
    setActiveWorkId
  } = useWorkStore();

  const blueprint = WORK_BLUEPRINTS[workId] || WORK_BLUEPRINTS[1];

  // Local UI state for WORK 1
  const [show13ColPreview, setShow13ColPreview] = useState(true);

  // Local UI state for WORK 3
  const [contactChannel, setContactChannel] = useState("ติดต่อทางโทรศัพท์");
  const [contactNote, setContactNote] = useState("");
  const [promiseDateInput, setPromiseDateInput] = useState("2026-11-05");
  const [promiseAmountInput, setPromiseAmountInput] = useState("3500");
  const [reconcileOutcome, setReconcileOutcome] = useState("ตรงนัด (ตรวจสอบแล้ว)");

  // Local UI state for WORK 6
  const [reviewerName, setReviewerName] = useState("ผู้ปฏิบัติงานตรวจรับรอง");

  // Derived data for WORK 1 (using findSyntheticMember)
  const work1Members = useMemo(() => {
    return sim.work1.selectedMemberIds
      .map(id => findSyntheticMember(id) || SYNTHETIC_MEMBERS.find(m => m.memberId === id))
      .filter(Boolean);
  }, [sim.work1.selectedMemberIds]);

  const work1Table1Rows = useMemo(() => {
    // Table 1 = พม. only (single contract of type พม.)
    const rows = [];
    work1Members.forEach(m => {
      if (m.contracts.length === 1) {
        m.contracts.forEach(c => {
          rows.push({ member: m, contract: c, tableType: "ตารางที่ 1 (พม. ล้วน)" });
        });
      }
    });
    return rows;
  }, [work1Members]);

  const work1Table2Rows = useMemo(() => {
    // Table 2 = พม. + other active contracts (keep each contract separate, never sum balances)
    const rows = [];
    work1Members.forEach(m => {
      if (m.contracts.length > 1) {
        m.contracts.forEach(c => {
          rows.push({ member: m, contract: c, tableType: "ตารางที่ 2 (พม. + สัญญาอื่น)" });
        });
      }
    });
    return rows;
  }, [work1Members]);

  const work1AllContractRows = useMemo(() => {
    return [...work1Table1Rows, ...work1Table2Rows];
  }, [work1Table1Rows, work1Table2Rows]);

  const handleSelectWorkLayer = (targetId) => {
    setActiveWorkId(targetId);
    if (onSwitchWork) onSwitchWork(targetId);
  };

  return (
    <div className="my-6 rounded-3xl border border-primary/25 bg-gradient-to-b from-primary/[0.04] via-card to-card p-4 sm:p-6 shadow-xs">
      {/* Top Blueprint Governance Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border/70">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <BookOpen className="h-3.5 w-3.5" />
              Blueprint Function Simulator · {blueprint.title}
            </span>
            <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400">
              [{blueprint.status}]
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            <strong className="text-foreground">กฎเหล็กประจำขั้นตอน:</strong> {blueprint.coreRule}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to={`/work/${workId}/plan`}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl h-9 px-3.5 text-xs font-semibold gap-1.5 border-primary/40 text-primary hover:bg-primary/10 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              ดูแผนงาน WORK {workId} ละเอียด (/work/{workId}/plan)
              <ExternalLink className="h-3 w-3" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Process / Input / Output Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-4 text-xs">
        <div className="p-3 rounded-2xl bg-muted/40 border border-border/60">
          <span className="font-bold text-foreground block mb-1">ลำดับกระบวนการ (Process Flow)</span>
          <span className="text-muted-foreground leading-relaxed">{blueprint.process}</span>
        </div>
        <div className="p-3 rounded-2xl bg-muted/40 border border-border/60">
          <span className="font-bold text-foreground block mb-1">ข้อมูลนำเข้า (Confirmed Input)</span>
          <span className="text-muted-foreground leading-relaxed">{blueprint.input}</span>
        </div>
        <div className="p-3 rounded-2xl bg-muted/40 border border-border/60">
          <span className="font-bold text-foreground block mb-1">ผลลัพธ์และเงื่อนไขส่งต่อ (Output & Guard)</span>
          <span className="text-muted-foreground leading-relaxed">{blueprint.output}</span>
        </div>
      </div>

      {/* =====================================================================
          WORK 1 SIMULATOR: Batch, Lookup, Duplicate Guard, Table 1 vs 2 (13 Columns), Pass to WORK 2
      ===================================================================== */}
      {workId === 1 && (
        <div className="space-y-5 pt-2">
          {/* Step 1 & 2: Batch Context + 5-Digit Segmented Member Input */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 rounded-2xl bg-muted/30 border border-border/70">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
              <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-xs font-bold text-foreground">ข้อมูลชุดมติ (Batch Header)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">ชุดที่ (Batch Set)</label>
                  <Input
                    value={sim.work1.batchSet}
                    onChange={e => updateWork1Batch({ batchSet: e.target.value })}
                    className="h-9 text-xs rounded-xl bg-background font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">ครั้งที่ (Cycle)</label>
                  <Input
                    value={sim.work1.batchCycle}
                    onChange={e => updateWork1Batch({ batchCycle: e.target.value })}
                    className="h-9 text-xs rounded-xl bg-background font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  วันที่มติ (แสดงไทย: <span className="font-semibold text-foreground">{formatThaiPrintDate(sim.work1.rawDate)}</span>)
                </label>
                <Input
                  type="date"
                  value={sim.work1.rawDate}
                  onChange={e => updateWork1Batch({
                    rawDate: e.target.value,
                    thaiDateDisplay: formatThaiPrintDate(e.target.value)
                  })}
                  className="h-9 text-xs rounded-xl bg-background font-mono"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <FiveDigitMemberInput
                onAddMember={(fiveDigitId) => {
                  const res = addWork1Member(fiveDigitId);
                  if (!res.ok && res.reason === "DUPLICATE") {
                    toast.error(`เลขสมาชิก ${fiveDigitId} ซ้ำในรอบมตินี้ ระบบบล็อกการเพิ่มซ้ำอัตโนมัติ`);
                  } else if (!res.ok && res.reason === "NOT_FOUND") {
                    toast.error(`ไม่พบรหัสสมาชิก ${fiveDigitId} ในระบบจำลอง`);
                  } else if (res.ok) {
                    toast.success(`เพิ่มสมาชิก ${res.member.memberId} (${res.member.contracts.length} สัญญา) เข้ารอบมติแล้ว`);
                  }
                }}
              />
            </div>
          </div>

          {/* Duplicate Warning Banner */}
          {sim.work1.duplicateWarning && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs">
              <span className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {sim.work1.duplicateWarning}
              </span>
            </div>
          )}

          {/* Before / After Counters + Handoff to WORK 2 */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border border-border/80">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span>จำนวนสมาชิกก่อนลบ: <strong className="text-foreground">{sim.work1.beforeRemoveMemberCount} ราย</strong></span>
              <span>·</span>
              <span>คงเหลือปัจจุบัน: <strong className="text-primary">{work1Members.length} ราย ({work1AllContractRows.length} แถว · 1 แถว = 1 สัญญา)</strong></span>
              <span>·</span>
              <span>ตารางที่ 1 (พม. ล้วน): <strong className="text-blue-600">{work1Table1Rows.length} แถวสัญญา</strong></span>
              <span>·</span>
              <span>ตารางที่ 2 (พม. + สัญญาอื่น แยกบรรทัดตามสัญญา): <strong className="text-indigo-600">{work1Table2Rows.length} แถวสัญญา</strong></span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShow13ColPreview(!show13ColPreview)}
                className="h-8 rounded-xl text-xs cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 mr-1" />
                {show13ColPreview ? "ซ่อนตารางรวม 13 คอลัมน์" : "เปิดตารางรวม 13 คอลัมน์"}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const count = handoffWork1ToWork2();
                  toast.success(`ส่งต่อ WORK 2 สำเร็จ (${count} รายการสัญญาใหม่) โดยคงสถานะ "มีมติพ้น ≠ พ้นจริง"`);
                  handleSelectWorkLayer(2);
                }}
                className="h-8 rounded-xl text-xs font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                ส่งรายชื่อไป WORK 2 (มีมติพ้น ≠ พ้นจริง)
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* ===============================================================
              ตารางที่ 1 (พม. ล้วน) — หัวตาราง 13 คอลัมน์จริงครบถ้วน
          =============================================================== */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 bg-blue-500/10 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-blue-700 dark:text-blue-300">
                    ตารางที่ 1 (พม. ล้วน) — รายงานมติ / คำขอพ้นสมาชิกภาพ (13 คอลัมน์จริง)
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-400/30">
                    {work1Table1Rows.length} แถว (1 แถว = 1 สัญญา · มีมติพ้น ≠ พ้นจริง)
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground font-mono">
                  contract_type = &quot;พม.&quot; · ข้อมูลจำลองรหัส 00001
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] sm:text-xs text-left whitespace-nowrap">
                  <thead className="bg-muted/50 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-2.5 py-2.5 font-bold">1. ลำดับ (seq)</th>
                      <th className="px-2.5 py-2.5 font-bold">2. เลขที่สมาชิก (member_id)</th>
                      <th className="px-2.5 py-2.5 font-bold">3. ชื่อสมาชิก (member_name)</th>
                      <th className="px-2.5 py-2.5 font-bold">4. สถานะ/ประเภทสัญญา (contract_type)</th>
                      <th className="px-2.5 py-2.5 font-bold">5. สัญญาเลขที่ (contract_no)</th>
                      <th className="px-2.5 py-2.5 font-bold">6. สาขา (branch)</th>
                      <th className="px-2.5 py-2.5 font-bold">7. พ้นสภาพตามมติ (resolution_exit)</th>
                      <th className="px-2.5 py-2.5 font-bold">8. มติ ลงวันที่ (resolution_date)</th>
                      <th className="px-2.5 py-2.5 font-bold">9. วันที่ลาออก (resign_date)</th>
                      <th className="px-2.5 py-2.5 font-bold">10. เดือนส่งพ้น (exit_month)</th>
                      <th className="px-2.5 py-2.5 font-bold">11. ชำระล่าสุด ระดับสัญญา (last_pay_date)</th>
                      <th className="px-2.5 py-2.5 font-bold">12. หมายเหตุ (note)</th>
                      <th className="px-2.5 py-2.5 font-bold">13. ส่งเอกสารพ้นให้ฝ่ายสินเชื่อ ว/ด/ป (doc_sent_date)</th>
                      <th className="px-2.5 py-2.5 text-right font-bold">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {work1Table1Rows.map(({ member, contract }, idx) => (
                      <tr key={`t1-${member.memberId}-${contract.contractNo || contract.contractId}`} className="hover:bg-muted/30">
                        <td className="px-2.5 py-2.5 font-mono font-bold text-foreground">{idx + 1}</td>
                        <td className="px-2.5 py-2.5 font-mono">
                          <span className="px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold">
                            {String(member.memberId).padStart(5, '0')}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 font-medium text-foreground">{member.fullName}</td>
                        <td className="px-2.5 py-2.5">
                          <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold">
                            พม.
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 font-mono font-semibold text-foreground">
                          {contract.contractNo || contract.contractId}
                        </td>
                        <td className="px-2.5 py-2.5">{member.branch || member.department || "-"}</td>
                        <td className="px-2.5 py-2.5 font-semibold text-amber-600 dark:text-amber-400">
                          {member.resolutionExit || "มีมติพ้น (ยังไม่พ้นจริง)"}
                        </td>
                        <td className="px-2.5 py-2.5 font-mono">{member.resolutionDate || "23/10/2569"}</td>
                        <td className="px-2.5 py-2.5 font-mono">{member.resignDate || "-"}</td>
                        <td className="px-2.5 py-2.5">{member.exitMonth || "ตุลาคม 2569"}</td>
                        <td className="px-2.5 py-2.5 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {contract.lastPayDate || contract.lastPaymentDate || "-"}
                        </td>
                        <td className="px-2.5 py-2.5 text-muted-foreground">
                          {contract.note || "พม. ล้วน (1 แถว = 1 สัญญา · มีมติพ้น ≠ พ้นจริง)"}
                        </td>
                        <td className="px-2.5 py-2.5 font-mono">{member.docSentDate || "-"}</td>
                        <td className="px-2.5 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              removeWork1Member(member.memberId);
                              toast.info(`ลบ ${member.memberId} และคำนวณตารางที่ 1 ใหม่ทันที`);
                            }}
                            className="text-rose-600 hover:underline cursor-pointer inline-flex items-center gap-1"
                          >
                            <Trash2 className="h-3 w-3" /> ลบ
                          </button>
                        </td>
                      </tr>
                    ))}
                    {work1Table1Rows.length === 0 && (
                      <tr>
                        <td colSpan={14} className="px-3 py-4 text-center text-muted-foreground">ไม่มีรายการในตารางที่ 1 (พม. ล้วน)</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ===============================================================
                ตารางที่ 2 (พม. + สัญญาอื่น แยกบรรทัดตามสัญญา) — หัวตาราง 13 คอลัมน์จริงครบถ้วน
            =============================================================== */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 bg-indigo-500/10 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-300">
                    ตารางที่ 2 (พม. + สัญญาอื่น แยกบรรทัดตามสัญญา) — รายงานมติ / คำขอพ้นสมาชิกภาพ (13 คอลัมน์จริง)
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-400/30">
                    {work1Table2Rows.length} แถว (1 แถว = 1 สัญญา · ห้ามคัดลอกวันชำระล่าสุดข้ามสัญญา)
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground font-mono">
                  ข้อมูลจำลองรหัส 00002, 00003 · มีมติพ้น ≠ พ้นจริง
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] sm:text-xs text-left whitespace-nowrap">
                  <thead className="bg-muted/50 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-2.5 py-2.5 font-bold">1. ลำดับ (seq)</th>
                      <th className="px-2.5 py-2.5 font-bold">2. เลขที่สมาชิก (member_id)</th>
                      <th className="px-2.5 py-2.5 font-bold">3. ชื่อสมาชิก (member_name)</th>
                      <th className="px-2.5 py-2.5 font-bold">4. สถานะ/ประเภทสัญญา (contract_type)</th>
                      <th className="px-2.5 py-2.5 font-bold">5. สัญญาเลขที่ (contract_no)</th>
                      <th className="px-2.5 py-2.5 font-bold">6. สาขา (branch)</th>
                      <th className="px-2.5 py-2.5 font-bold">7. พ้นสภาพตามมติ (resolution_exit)</th>
                      <th className="px-2.5 py-2.5 font-bold">8. มติ ลงวันที่ (resolution_date)</th>
                      <th className="px-2.5 py-2.5 font-bold">9. วันที่ลาออก (resign_date)</th>
                      <th className="px-2.5 py-2.5 font-bold">10. เดือนส่งพ้น (exit_month)</th>
                      <th className="px-2.5 py-2.5 font-bold">11. ชำระล่าสุด ระดับสัญญา (last_pay_date)</th>
                      <th className="px-2.5 py-2.5 font-bold">12. หมายเหตุ (note)</th>
                      <th className="px-2.5 py-2.5 font-bold">13. ส่งเอกสารพ้นให้ฝ่ายสินเชื่อ ว/ด/ป (doc_sent_date)</th>
                      <th className="px-2.5 py-2.5 text-right font-bold">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {work1Table2Rows.map(({ member, contract }, idx) => (
                      <tr key={`t2-${member.memberId}-${contract.contractNo || contract.contractId}`} className="hover:bg-muted/30">
                        <td className="px-2.5 py-2.5 font-mono font-bold text-foreground">{idx + 1}</td>
                        <td className="px-2.5 py-2.5 font-mono">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold">
                            {String(member.memberId).padStart(5, '0')}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 font-medium text-foreground">{member.fullName}</td>
                        <td className="px-2.5 py-2.5">
                          <span className={`px-2 py-0.5 rounded-md font-bold ${
                            contract.contractType === "พม."
                              ? "bg-blue-500/10 text-blue-700 dark:text-blue-300"
                              : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"
                          }`}>
                            {contract.contractType}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 font-mono font-semibold text-foreground">
                          {contract.contractNo || contract.contractId}
                        </td>
                        <td className="px-2.5 py-2.5">{member.branch || member.department || "-"}</td>
                        <td className="px-2.5 py-2.5 font-semibold text-amber-600 dark:text-amber-400">
                          {member.resolutionExit || "มีมติพ้น (ยังไม่พ้นจริง)"}
                        </td>
                        <td className="px-2.5 py-2.5 font-mono">{member.resolutionDate || "23/10/2569"}</td>
                        <td className="px-2.5 py-2.5 font-mono">{member.resignDate || "-"}</td>
                        <td className="px-2.5 py-2.5">{member.exitMonth || "ตุลาคม 2569"}</td>
                        <td className="px-2.5 py-2.5 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {contract.lastPayDate || contract.lastPaymentDate || "-"}
                        </td>
                        <td className="px-2.5 py-2.5 text-muted-foreground">
                          {contract.note || "แยกบรรทัดตามสัญญา (ห้ามคัดลอกวันชำระล่าสุดข้ามสัญญา)"}
                        </td>
                        <td className="px-2.5 py-2.5 font-mono">{member.docSentDate || "-"}</td>
                        <td className="px-2.5 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              removeWork1Member(member.memberId);
                              toast.info(`ลบ ${member.memberId} ออกจากตารางที่ 2`);
                            }}
                            className="text-rose-600 hover:underline cursor-pointer inline-flex items-center gap-1"
                          >
                            <Trash2 className="h-3 w-3" /> ลบ
                          </button>
                        </td>
                      </tr>
                    ))}
                    {work1Table2Rows.length === 0 && (
                      <tr>
                        <td colSpan={14} className="px-3 py-4 text-center text-muted-foreground">ไม่มีรายการในตารางที่ 2 (พม. + สัญญาอื่น)</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 13-Column Combined Resolution Report Preview */}
          {show13ColPreview && (
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-2.5 bg-muted/60 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">
                  ตารางรวมตรวจสอบ 13 คอลัมน์จริง WORK 1 (ชุดที่ {sim.work1.batchSet} ครั้งที่ {sim.work1.batchCycle} · วันที่ {sim.work1.thaiDateDisplay})
                </span>
                <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                  กฎเหล็ก: มีมติพ้น ≠ พ้นจริง · 1 แถว = 1 สัญญา · ห้ามคัดลอก last_pay_date ข้ามสัญญา
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] text-left whitespace-nowrap">
                  <thead className="bg-muted/40 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-2.5 py-2">1. ลำดับ (seq)</th>
                      <th className="px-2.5 py-2">2. เลขที่สมาชิก (member_id)</th>
                      <th className="px-2.5 py-2">3. ชื่อสมาชิก (member_name)</th>
                      <th className="px-2.5 py-2">4. สถานะ/ประเภทสัญญา (contract_type)</th>
                      <th className="px-2.5 py-2">5. สัญญาเลขที่ (contract_no)</th>
                      <th className="px-2.5 py-2">6. สาขา (branch)</th>
                      <th className="px-2.5 py-2">7. พ้นสภาพตามมติ (resolution_exit)</th>
                      <th className="px-2.5 py-2">8. มติ ลงวันที่ (resolution_date)</th>
                      <th className="px-2.5 py-2">9. วันที่ลาออก (resign_date)</th>
                      <th className="px-2.5 py-2">10. เดือนส่งพ้น (exit_month)</th>
                      <th className="px-2.5 py-2">11. ชำระล่าสุด ระดับสัญญา (last_pay_date)</th>
                      <th className="px-2.5 py-2">12. หมายเหตุ (note)</th>
                      <th className="px-2.5 py-2">13. ส่งเอกสารพ้นให้ฝ่ายสินเชื่อ ว/ด/ป (doc_sent_date)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {work1AllContractRows.map(({ member, contract, tableType }, idx) => (
                      <tr key={`13col-${member.memberId}-${contract.contractNo || contract.contractId}`} className="hover:bg-muted/30">
                        <td className="px-2.5 py-2 font-mono font-bold">{idx + 1}</td>
                        <td className="px-2.5 py-2 font-mono font-bold text-primary">
                          {String(member.memberId).padStart(5, '0')}
                        </td>
                        <td className="px-2.5 py-2">{member.fullName}</td>
                        <td className="px-2.5 py-2 font-semibold">
                          {tableType.includes("ตารางที่ 1") ? "พม." : contract.contractType}
                        </td>
                        <td className="px-2.5 py-2 font-mono font-semibold">{contract.contractNo || contract.contractId}</td>
                        <td className="px-2.5 py-2">{member.branch || member.department || "-"}</td>
                        <td className="px-2.5 py-2 font-semibold text-amber-600 dark:text-amber-400">
                          {member.resolutionExit || "มีมติพ้น (ยังไม่พ้นจริง)"}
                        </td>
                        <td className="px-2.5 py-2 font-mono">{member.resolutionDate || "23/10/2569"}</td>
                        <td className="px-2.5 py-2 font-mono">{member.resignDate || "-"}</td>
                        <td className="px-2.5 py-2">{member.exitMonth || "ตุลาคม 2569"}</td>
                        <td className="px-2.5 py-2 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {contract.lastPayDate || contract.lastPaymentDate || "-"}
                        </td>
                        <td className="px-2.5 py-2">{contract.note || tableType}</td>
                        <td className="px-2.5 py-2 font-mono">{member.docSentDate || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          WORK 2 SIMULATOR: Verify Actual Termination (มีมติพ้น ≠ พ้นจริง) & Per-Contract Late View
      ===================================================================== */}
      {workId === 2 && (
        <div className="space-y-4 pt-2">
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>คิวรับส่งต่อจาก WORK 1:</strong> ระบบไม่ติ๊ก &ldquo;พ้นจริง&rdquo; อัตโนมัติ (มีมติพ้น ≠ พ้นจริง) ผู้ปฏิบัติงานต้องตรวจยืนยันทีละสัญญา และดูสถานะผิดนัดจากแหล่ง Late แยกตามเลขสัญญา
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleSelectWorkLayer(3)}
              className="h-8 rounded-xl text-xs cursor-pointer"
            >
              เปิดดูเคสระยะยาว WORK 3 <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-3 py-2.5">รอบมติ</th>
                  <th className="px-3 py-2.5">เลขสมาชิก</th>
                  <th className="px-3 py-2.5">เลขสัญญา (แยก)</th>
                  <th className="px-3 py-2.5">สถานะมติ vs พ้นจริง</th>
                  <th className="px-3 py-2.5">สถานะ Late (รายสัญญา)</th>
                  <th className="px-3 py-2.5">การส่งเอกสาร</th>
                  <th className="px-3 py-2.5 text-right">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sim.work2.queue.map(item => (
                  <tr key={item.queueId} className="hover:bg-muted/30">
                    <td className="px-3 py-2.5">{item.batchRef}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-primary">{item.memberId}</td>
                    <td className="px-3 py-2.5 font-mono font-semibold">{item.contractId} ({item.contractType})</td>
                    <td className="px-3 py-2.5">
                      <span className={`font-semibold ${item.actualTerminated ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {item.actualTerminated ? "ยืนยันพ้นจริงแล้ว" : "มีมติพ้น (ยังไม่พ้นจริง)"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-medium">{item.lateStatus}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{item.docStatus}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2.5">
                        <div className="inline-flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-muted-foreground">
                            {item.actualTerminated ? 'พ้นจริง' : 'รอพ้นจริง'}
                          </span>
                          <LiquidToggle
                            size={24}
                            tone={tone}
                            checked={Boolean(item.actualTerminated)}
                            onCheckedChange={() => {
                              toggleWork2ActualTermination(item.queueId);
                              toast.success(`อัปเดตสถานะการพ้นจริงของสัญญา ${item.contractId} แล้ว`);
                            }}
                            icons={{ off: NimbusToggleIcons.close, on: NimbusToggleIcons.check }}
                            label={`สลับสถานะพ้นจริงของสัญญา ${item.contractId}`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            escalateWork2ToWork3(item);
                            toast.success(`ส่งต่อสัญญา ${item.contractId} ไปยัง WORK 3 สำเร็จ`);
                            handleSelectWorkLayer(3);
                          }}
                          className="liquid-glass-btn-primary h-7 px-3 text-[11px] font-semibold cursor-pointer"
                        >
                          ส่งต่อ WORK 3
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          WORK 3 SIMULATOR: Contract Case Picker, Contact Log, Promise-to-Pay (≠ Paid), Timeline
      ===================================================================== */}
      {workId === 3 && (() => {
        const selectedMember = SYNTHETIC_MEMBERS.find(m => m.memberId === sim.work3.selectedMemberId) || SYNTHETIC_MEMBERS[1];
        const caseKey = `${sim.work3.selectedMemberId}::${sim.work3.selectedContractId}`;
        const activeCase = sim.work3.casesByContract[caseKey] || Object.values(sim.work3.casesByContract)[0];

        return (
          <div className="space-y-4 pt-2">
            {/* Member & Contract Selector */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-2xl bg-muted/30 border border-border/70">
              <div className="md:col-span-5">
                <label className="text-xs font-semibold text-muted-foreground block mb-1">1. เลือกสมาชิก (Member ID)</label>
                <select
                  value={sim.work3.selectedMemberId}
                  onChange={e => {
                    const m = SYNTHETIC_MEMBERS.find(x => x.memberId === e.target.value);
                    if (m && m.contracts[0]) {
                      selectWork3ContractCase(m.memberId, m.contracts[0].contractId);
                    }
                  }}
                  className="w-full h-9 rounded-xl bg-background border border-border px-3 text-xs"
                >
                  {SYNTHETIC_MEMBERS.map(m => (
                    <option key={m.memberId} value={m.memberId}>
                      {m.memberId} — {m.fullName} ({m.contracts.length} สัญญา)
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="text-xs font-semibold text-muted-foreground block mb-1">2. เลือกเฉพาะสัญญาที่ต้องการติดตาม (ห้ามปนสัญญาอื่น)</label>
                <select
                  value={sim.work3.selectedContractId}
                  onChange={e => selectWork3ContractCase(sim.work3.selectedMemberId, e.target.value)}
                  className="w-full h-9 rounded-xl bg-background border border-border px-3 text-xs font-mono"
                >
                  {selectedMember.contracts.map(c => (
                    <option key={c.contractId} value={c.contractId}>
                      {c.contractId} ({c.contractType}) · ต้นคงเหลือ {c.principalBalance.toLocaleString()} บ.
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3 flex flex-col justify-end">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-700 dark:text-amber-300 font-semibold text-center">
                  คำมั่นว่าจะจ่าย ≠ ชำระจริง
                </div>
              </div>
            </div>

            {activeCase && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left: Add Contact / Promise / Payment Reconciliation */}
                <div className="lg:col-span-5 p-4 rounded-2xl border border-border bg-card space-y-3">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    บันทึกการติดต่อ / คำมั่นว่าจะจ่าย / ผลตรวจชำระจริง ({activeCase.contractId})
                  </h5>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">ช่องทางติดต่อ</label>
                      <select
                        value={contactChannel}
                        onChange={e => setContactChannel(e.target.value)}
                        className="w-full h-8 rounded-lg bg-background border border-border px-2 text-xs"
                      >
                        <option value="ติดต่อทางโทรศัพท์">ติดต่อทางโทรศัพท์</option>
                        <option value="บันทึกคำมั่นว่าจะจ่าย">บันทึกคำมั่นว่าจะจ่าย</option>
                        <option value="ตรวจชำระเงินจริง">ตรวจชำระเงินจริง</option>
                        <option value="ส่งหนังสือติดตาม">ส่งหนังสือติดตาม</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">ผลตรวจชำระจริง</label>
                      <select
                        value={reconcileOutcome}
                        onChange={e => setReconcileOutcome(e.target.value)}
                        className="w-full h-8 rounded-lg bg-background border border-border px-2 text-xs"
                      >
                        <option value="รอตรวจชำระจริง">รอตรวจชำระจริง</option>
                        <option value="ตรงนัด (ตรวจสอบแล้ว)">ตรงนัด (ตรวจสอบแล้ว)</option>
                        <option value="จ่ายบางส่วน">จ่ายบางส่วน</option>
                        <option value="ผิดนัด (ต้องติดตามซ้ำ)">ผิดนัด (ต้องติดตามซ้ำ)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">วันที่ให้คำมั่นว่าจะจ่าย</label>
                      <Input
                        type="date"
                        value={promiseDateInput}
                        onChange={e => setPromiseDateInput(e.target.value)}
                        className="h-8 text-xs rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">ยอดตามคำมั่น (บาท)</label>
                      <Input
                        type="number"
                        value={promiseAmountInput}
                        onChange={e => setPromiseAmountInput(e.target.value)}
                        className="h-8 text-xs rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground block mb-1">รายละเอียดการติดตาม (แยกเฉพาะสัญญานี้)</label>
                    <Input
                      value={contactNote}
                      onChange={e => setContactNote(e.target.value)}
                      placeholder="ระบุผลการพูดคุย / นัดหมาย..."
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      addWork3TimelineEvent({
                        memberId: activeCase.memberId,
                        contractId: activeCase.contractId,
                        eventType: contactChannel,
                        detail: contactNote.trim() || `${contactChannel} · นัดชำระ ${promiseDateInput} ยอด ${Number(promiseAmountInput).toLocaleString()} บ. (${reconcileOutcome})`,
                        promiseDate: promiseDateInput,
                        promiseAmount: promiseAmountInput,
                        reconciliationResult: reconcileOutcome
                      });
                      setContactNote("");
                      toast.success(`บันทึก Timeline เฉพาะสัญญา ${activeCase.contractId} สำเร็จ (Readback Verified)`);
                    }}
                    className="w-full h-9 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    บันทึกเหตุการณ์ลง Timeline สัญญา {activeCase.contractId}
                  </Button>
                </div>

                {/* Right: Contract-Isolated Timeline */}
                <div className="lg:col-span-7 p-4 rounded-2xl border border-border bg-card space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                    <div>
                      <span className="text-xs font-bold text-foreground block">
                        Timeline ประจำสัญญา: {activeCase.contractId} ({activeCase.fullName})
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        คำมั่นล่าสุด: {activeCase.promiseDate} ({activeCase.promiseAmount.toLocaleString()} บ.) · สถานะตรวจชำระ: <strong className="text-primary">{activeCase.reconciliationResult}</strong>
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {activeCase.timeline.map(ev => (
                      <div key={ev.id} className="p-2.5 rounded-xl bg-muted/40 border border-border/60 text-xs">
                        <div className="flex items-center justify-between font-semibold text-foreground">
                          <span>{ev.type}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">{ev.date}</span>
                        </div>
                        <p className="text-muted-foreground mt-1">{ev.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* =====================================================================
          WORK 4 SIMULATOR: Legacy Letter Flow, ก.2 Sequence by Displayed Order, Print-Only Date
      ===================================================================== */}
      {workId === 4 && (
        <div className="space-y-3 pt-2">
          <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs">
            <strong>กฎอนุรักษ์ระบบจดหมายเดิม (PRESERVE LEGACY):</strong> เลข <strong>ก.2</strong> กำหนดตามลำดับแถวที่แสดงจริงเท่านั้น และวันที่แปลงเป็นรูปแบบไทยเฉพาะหน้าพิมพ์โดยไม่แก้ค่าวันที่ต้นทาง (<code>rawDate</code> คงเดิม)
          </div>
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-3 py-2.5">ลำดับแถวที่แสดง</th>
                  <th className="px-3 py-2.5">เลข ก.2 (ตามลำดับจริง)</th>
                  <th className="px-3 py-2.5">เลขสมาชิก / สัญญา</th>
                  <th className="px-3 py-2.5">ค่าวันที่ต้นทาง (ห้ามแก้)</th>
                  <th className="px-3 py-2.5">วันที่แสดงในหน้าพิมพ์</th>
                  <th className="px-3 py-2.5">ประเภทจดหมาย</th>
                  <th className="px-3 py-2.5">สถานะพิมพ์/EMS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sim.work4.rows.map((r, index) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2.5 font-mono">{index + 1}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-primary">ก.2/{index + 1}/2569</td>
                    <td className="px-3 py-2.5 font-mono">{r.memberId} · {r.contractId}</td>
                    <td className="px-3 py-2.5 font-mono text-muted-foreground">{r.rawDate} (Unchanged)</td>
                    <td className="px-3 py-2.5 font-semibold text-emerald-600">{formatThaiPrintDate(r.rawDate)}</td>
                    <td className="px-3 py-2.5">{r.letterType}</td>
                    <td className="px-3 py-2.5">{r.emsStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          WORK 5 SIMULATOR: STRICT ON HOLD PLACEHOLDER
      ===================================================================== */}
      {workId === 5 && (
        <div className="p-5 rounded-2xl bg-slate-500/10 border border-slate-500/30 text-center space-y-2 my-2">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
            <Lock className="h-4 w-4 text-amber-500" />
            WORK 5 อยู่ในสถานะพักไว้ชั่วคราว (ON HOLD — UNCONFIRMED ROLE)
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl mx-auto">
            ตามเอกสาร Blueprint หน้า 9: ห้ามเริ่มสร้างกระบวนการใหม่หรือเปิดใช้งานปุ่มบันทึก/ส่งออกเทียมใน WORK 5 จนกว่าผู้ปฏิบัติงานจะยืนยันบทบาท ข้อมูลนำเข้า และผลลัพธ์ที่แท้จริงเป็นลายลักษณ์อักษร
          </p>
        </div>
      )}

      {/* =====================================================================
          WORK 6 SIMULATOR: AI Checklist (พบ / ไม่พบ / ไม่แน่ใจ) + Human Completion Gate
      ===================================================================== */}
      {workId === 6 && (() => {
        const hasUnsureOrUnreviewed = sim.work6.items.some(
          i => i.humanStatus.includes("รอผู้ปฏิบัติงาน") || i.humanStatus.includes("ไม่แน่ใจ")
        );
        return (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-xs">
              <div>
                <span className="font-bold block text-foreground">
                  เอกสารตรวจ: {sim.work6.documentName} ({sim.work6.pageCount} หน้า)
                </span>
                <span className="text-muted-foreground">
                  รุ่น Checklist: <strong>{sim.work6.checklistVersion}</strong> · ห้ามสรุปผ่านอัตโนมัติ (No silent PASS)
                </span>
              </div>
              <span className={`font-bold ${hasUnsureOrUnreviewed ? 'text-amber-600' : 'text-emerald-600'}`}>
                {hasUnsureOrUnreviewed
                  ? "Completion Gate: ล็อกการสรุปผล (มีรายการ 'ไม่แน่ใจ/รอคนตรวจ')"
                  : "Completion Gate: พร้อมให้ผู้ปฏิบัติงานกดรับรองขั้นสุดท้าย"}
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-3 py-2.5">ข้อ</th>
                    <th className="px-3 py-2.5">รายการตรวจตาม Checklist</th>
                    <th className="px-3 py-2.5">ผล AI เบื้องต้น</th>
                    <th className="px-3 py-2.5">หลักฐานอ้างอิงหน้า</th>
                    <th className="px-3 py-2.5">การตรวจรับรองโดยผู้ใช้ (Human Override)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sim.work6.items.map(item => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5 font-mono font-semibold">{item.id}</td>
                      <td className="px-3 py-2.5 font-medium">{item.title}</td>
                      <td className="px-3 py-2.5">
                        <span className={`font-bold ${
                          item.aiResult === 'พบ'
                            ? 'text-emerald-600'
                            : item.aiResult === 'ไม่แน่ใจ'
                            ? 'text-amber-600'
                            : 'text-rose-600'
                        }`}>
                          {item.aiResult}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">{item.evidence}</td>
                      <td className="px-3 py-2.5">
                        <select
                          value={item.humanStatus}
                          onChange={e => {
                            updateWork6ChecklistItem(item.id, e.target.value);
                            toast.success(`อัปเดตผลตรวจของผู้ใช้สำหรับ ${item.id} แล้ว`);
                          }}
                          className="h-8 rounded-lg bg-background border border-border px-2 text-xs"
                        >
                          <option value="รอผู้ปฏิบัติงานตรวจแก้">รอผู้ปฏิบัติงานตรวจแก้ (ล็อก Gate)</option>
                          <option value="ยืนยันตาม AI (พบ)">ยืนยันตาม AI (พบ)</option>
                          <option value="ผู้ปฏิบัติงานตรวจแล้ว: พบครบถ้วน">ผู้ปฏิบัติงานตรวจแล้ว: พบครบถ้วน</option>
                          <option value="ยืนยันว่าไม่พบ (ต้องขอเอกสารเพิ่ม)">ยืนยันว่าไม่พบ (ต้องขอเอกสารเพิ่ม)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border border-border">
              <div className="flex items-center gap-2">
                <Input
                  value={reviewerName}
                  onChange={e => setReviewerName(e.target.value)}
                  className="h-8 w-60 text-xs rounded-lg"
                  placeholder="ชื่อผู้ตรวจรับรอง..."
                />
                {sim.work6.finalSignedOff && (
                  <span className="text-xs font-semibold text-emerald-600">
                    รับรองผลแล้วโดย {sim.work6.finalSignedBy} ({sim.work6.finalSignedAt})
                  </span>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                disabled={hasUnsureOrUnreviewed}
                onClick={() => {
                  const res = signOffWork6Review(reviewerName);
                  if (res.ok) {
                    toast.success("ผู้ปฏิบัติงานรับรองผลตรวจ Checklist ครบทุกข้อสำเร็จ");
                  }
                }}
                className="h-9 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {hasUnsureOrUnreviewed
                  ? "ล็อกการรับรองผล (กรุณาตรวจข้อ 'ไม่แน่ใจ' ให้ครบก่อน)"
                  : "ยืนยันรับรองผลตรวจขั้นสุดท้าย (Human Sign-Off)"}
              </Button>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          WORK 7 SIMULATOR: Direct Excel Sheet DATA Source & Single-Column Date Update
      ===================================================================== */}
      {workId === 7 && (() => {
        const filteredRows = sim.work7.rows.filter(
          r =>
            (!sim.work7.selectedSet || r.setNo === sim.work7.selectedSet) &&
            (!sim.work7.selectedCycle || r.cycleNo === sim.work7.selectedCycle)
        );
        return (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-xs">
              <div>
                <strong>แหล่งข้อมูลตรง (Direct Source):</strong> ไฟล์ <code>{sim.work7.workbookName}</code> · ชีต <strong>{sim.work7.sourceSheet}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span>ชุดที่:</span>
                <Input
                  value={sim.work7.selectedSet}
                  onChange={e => updateWork7Filter(e.target.value, sim.work7.selectedCycle)}
                  className="h-7 w-16 text-xs rounded-lg bg-background"
                />
                <span>ครั้งที่:</span>
                <Input
                  value={sim.work7.selectedCycle}
                  onChange={e => updateWork7Filter(sim.work7.selectedSet, e.target.value)}
                  className="h-7 w-16 text-xs rounded-lg bg-background"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-3 py-2.5">แถวใน Sheet DATA</th>
                    <th className="px-3 py-2.5">ชุดที่/ครั้งที่</th>
                    <th className="px-3 py-2.5">เลขสมาชิก</th>
                    <th className="px-3 py-2.5">เลขสัญญา</th>
                    <th className="px-3 py-2.5">มติอนุมัติผ่อนผัน (Read-Only)</th>
                    <th className="px-3 py-2.5">ช่องวันที่ส่งปรับ (แก้เฉพาะช่องรับผิดชอบ)</th>
                    <th className="px-3 py-2.5">สถานะคอลัมน์อื่น</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRows.map(r => (
                    <tr key={r.rowNumber}>
                      <td className="px-3 py-2.5 font-mono">Row #{r.rowNumber}</td>
                      <td className="px-3 py-2.5 font-mono">{r.setNo}/{r.cycleNo}</td>
                      <td className="px-3 py-2.5 font-mono font-bold text-primary">{r.memberId}</td>
                      <td className="px-3 py-2.5 font-mono">{r.contractId}</td>
                      <td className="px-3 py-2.5">{r.approvalResult}</td>
                      <td className="px-3 py-2.5">
                        <Input
                          type="date"
                          value={r.operatorSubmissionDate}
                          onChange={e => {
                            updateWork7SubmissionDate(r.rowNumber, e.target.value);
                            toast.success(`บันทึกเฉพาะช่องวันที่ส่งปรับ แถวที่ ${r.rowNumber} สำเร็จ`);
                          }}
                          className="h-7 w-36 text-xs rounded-lg bg-background"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground font-mono text-[11px]">{r.lockedFormulaStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          WORK 8 SIMULATOR: Official Bank Workbook Copy, Example-Sheet Lock & Totals Readback
      ===================================================================== */}
      {workId === 8 && (() => {
        const totalAmount = sim.work8.rows.reduce((acc, r) => acc + Number(r.amount || 0), 0);
        return (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs">
              <div>
                <strong>กฎแม่แบบธนาคาร (No CSV Substitute):</strong> ใช้สำเนาจาก <code>{sim.work8.templateName}</code> · ล็อกชีตตัวอย่าง (Example-Sheet Lock = ACTIVE) · เขียนเฉพาะ <strong>{sim.work8.targetSheetName}</strong>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const total = verifyWork8WorkbookReadback();
                  toast.success(`ตรวจสอบ Readback สำเร็จ: ชีตตัวอย่างไม่ถูกแก้ไข · ยอดรวมชีตส่งหัก ${total.toLocaleString()} บาท ตรงกัน`);
                }}
                className="h-8 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                ตรวจยอดรวม & Readback ไฟล์ใหม่
              </Button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-3 py-2">ลำดับ</th>
                    <th className="px-3 py-2">เลขสมาชิก</th>
                    <th className="px-3 py-2">เลขสัญญา (แยก)</th>
                    <th className="px-3 py-2">เลขบัญชีธนาคาร</th>
                    <th className="px-3 py-2 text-right">ยอดส่งหัก (บาท)</th>
                    <th className="px-3 py-2">ผลตรวจรูปแบบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sim.work8.rows.map((r, i) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 font-mono">{i + 1}</td>
                      <td className="px-3 py-2 font-mono font-bold text-primary">{r.memberId}</td>
                      <td className="px-3 py-2 font-mono">{r.contractId}</td>
                      <td className="px-3 py-2 font-mono">{r.bankAccount}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold">{r.amount.toLocaleString()}</td>
                      <td className="px-3 py-2 text-emerald-600 font-semibold">รูปแบบถูกต้อง (PASS)</td>
                    </tr>
                  ))}
                  <tr className="bg-muted/40 font-bold">
                    <td colSpan={4} className="px-3 py-2.5 text-right">ยอดรวมชีตส่งหักทั้งสิ้น (Readback Verified):</td>
                    <td className="px-3 py-2.5 text-right font-mono text-primary">{totalAmount.toLocaleString()} บาท</td>
                    <td className="px-3 py-2.5 text-emerald-600">ชีตตัวอย่างถูกล็อก 100%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          WORK 9 SIMULATOR: Exact Member ID -> Contract Selector -> Read-Only Snapshot -> Comment Merge
      ===================================================================== */}
      {workId === 9 && (() => {
        const selectedMember = SYNTHETIC_MEMBERS.find(m => m.memberId === sim.work9.selectedMemberId) || SYNTHETIC_MEMBERS[1];
        const selectedContract = selectedMember.contracts.find(c => c.contractId === sim.work9.selectedContractId) || selectedMember.contracts[0];

        return (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30">
              <div className="md:col-span-5">
                <label className="text-xs font-semibold text-foreground block mb-1">1. ค้นหาเลขสมาชิกตรงตัว (Exact Member ID)</label>
                <select
                  value={selectedMember.memberId}
                  onChange={e => {
                    const m = SYNTHETIC_MEMBERS.find(x => x.memberId === e.target.value);
                    if (m) selectWork9Target(m.memberId, m.contracts[0]?.contractId);
                  }}
                  className="w-full h-9 rounded-xl bg-background border border-border px-3 text-xs"
                >
                  {SYNTHETIC_MEMBERS.map(m => (
                    <option key={m.memberId} value={m.memberId}>
                      {m.memberId} — {m.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="text-xs font-semibold text-foreground block mb-1">2. เลือกสัญญาเฉพาะที่จะพิมพ์จดหมาย</label>
                <select
                  value={selectedContract?.contractId || ""}
                  onChange={e => selectWork9Target(selectedMember.memberId, e.target.value)}
                  className="w-full h-9 rounded-xl bg-background border border-border px-3 text-xs font-mono"
                >
                  {selectedMember.contracts.map(c => (
                    <option key={c.contractId} value={c.contractId}>
                      {c.contractId} ({c.contractType})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3 flex flex-col justify-end">
                <div className="p-2 rounded-xl bg-background border border-border text-[11px] font-mono text-center font-semibold text-purple-600 dark:text-purple-400">
                  {sim.work9.crdConnectionMode}
                </div>
              </div>
            </div>

            {selectedContract && (
              <div className="p-4 rounded-2xl border border-border bg-card space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                  <span className="font-bold text-foreground">
                    ตัวอย่างการแทนค่าเฉพาะจุด Comment ในแม่แบบ Word ({sim.work9.templateName})
                  </span>
                  <span className="text-emerald-600 font-semibold">Unresolved Placeholders: 0 (ครบทุกจุด Comment)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1 font-mono text-[11px]">
                  <div className="p-2.5 rounded-xl bg-muted/40">[COMMENT:MEMBER_ID] → <strong>{selectedMember.memberId}</strong></div>
                  <div className="p-2.5 rounded-xl bg-muted/40">[COMMENT:FULL_NAME] → <strong>{selectedMember.fullName}</strong></div>
                  <div className="p-2.5 rounded-xl bg-muted/40">[COMMENT:CONTRACT_ID] → <strong>{selectedContract.contractId}</strong></div>
                  <div className="p-2.5 rounded-xl bg-muted/40">[COMMENT:CONTRACT_TYPE] → <strong>{selectedContract.contractType}</strong></div>
                  <div className="p-2.5 rounded-xl bg-muted/40">[COMMENT:PRINCIPAL_BAL] → <strong>{selectedContract.principalBalance.toLocaleString()} บาท</strong></div>
                  <div className="p-2.5 rounded-xl bg-muted/40">[COMMENT:GUARANTOR_REF] → <strong>{selectedContract.guarantorRef}</strong></div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Bottom Readback & Persistence Transparency Footer */}
      <div className="mt-4 pt-3 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-foreground">สถานะการบันทึกและอ่านกลับ (Persistence & Readback):</span>
          <span className="font-mono text-primary">{sim.lastReadbackAudit.mode}</span>
          <span>·</span>
          <span>{sim.lastReadbackAudit.detail}</span>
        </div>
        <span className="font-mono">{sim.lastReadbackAudit.timestamp}</span>
      </div>
    </div>
  );
}
