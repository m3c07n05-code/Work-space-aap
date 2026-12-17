import React, { useState, useMemo, useRef } from 'react';
import {
  Database, FileSpreadsheet, Users, Landmark, Receipt, PieChart,
  RefreshCw, Download, ArrowUpRight, ShieldAlert, CheckCircle2,
  AlertTriangle, Lock, Layers, Search, ChevronDown, ChevronUp, Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { OtpInput } from '@/components/ui/otp-input';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';

const PERIOD_DATA = {
  monthly: {
    label: 'ต.ค. 2569 (รายเดือน)',
    member: {
      startCount: 13380,
      newCount: 68,
      terminatedConfirmed: 28,
      endCount: 13420,
      growthPct: '+0.30%',
      pendingResolutionWork1: 14,
    },
    loan: {
      activeContracts: 19845,
      totalPrincipalM: 1482.60,
      delinquentContracts: 679,
      delinquencyRatePct: '3.42%',
      byType: [
        { type: 'เงินกู้เพื่อเหตุฉุกเฉิน (ฉุกเฉิน)', code: 'EM', contracts: 3900, principalM: 94.50, overdueCount: 84, overdueRate: '2.15%', targetWorkId: 2 },
        { type: 'เงินกู้สามัญทั่วไป (สามัญ)', code: 'GN', contracts: 9640, principalM: 812.40, overdueCount: 310, overdueRate: '3.22%', targetWorkId: 2 },
        { type: 'เงินกู้เพื่อเหตุพิเศษ (พม./ปรับโครงสร้าง)', code: 'PM', contracts: 4120, principalM: 364.80, overdueCount: 228, overdueRate: '5.53%', targetWorkId: 1 },
        { type: 'เงินกู้พิเศษเพื่อเคหะ/ลงทุน (พิเศษ)', code: 'SP', contracts: 2185, principalM: 210.90, overdueCount: 57, overdueRate: '2.61%', targetWorkId: 3 },
      ],
    },
    repayment: {
      collectionEfficiencyPct: '96.18%',
      actualCollectedM: 84.20,
      plannedTargetM: 87.54,
      promiseToPayContracts: 126,
      promiseToPayAmountM: 4.85,
      bankDeductItems: 12950,
      bankDeductSuccessPct: '98.40%',
    },
    shares: {
      totalShareCapitalM: 946.50,
      monthlyContributionM: 18.40,
      missedShareMembers: 82,
      missedShareRatePct: '0.61%',
      debtToShareRatio: '1.57x',
      deferralDataSheetRows: 38,
    },
  },
  quarterly: {
    label: 'ไตรมาส 4/2569',
    member: {
      startCount: 13290,
      newCount: 215,
      terminatedConfirmed: 85,
      endCount: 13420,
      growthPct: '+0.98%',
      pendingResolutionWork1: 19,
    },
    loan: {
      activeContracts: 19845,
      totalPrincipalM: 1482.60,
      delinquentContracts: 679,
      delinquencyRatePct: '3.42%',
      byType: [
        { type: 'เงินกู้เพื่อเหตุฉุกเฉิน (ฉุกเฉิน)', code: 'EM', contracts: 3900, principalM: 94.50, overdueCount: 84, overdueRate: '2.15%', targetWorkId: 2 },
        { type: 'เงินกู้สามัญทั่วไป (สามัญ)', code: 'GN', contracts: 9640, principalM: 812.40, overdueCount: 310, overdueRate: '3.22%', targetWorkId: 2 },
        { type: 'เงินกู้เพื่อเหตุพิเศษ (พม./ปรับโครงสร้าง)', code: 'PM', contracts: 4120, principalM: 364.80, overdueCount: 228, overdueRate: '5.53%', targetWorkId: 1 },
        { type: 'เงินกู้พิเศษเพื่อเคหะ/ลงทุน (พิเศษ)', code: 'SP', contracts: 2185, principalM: 210.90, overdueCount: 57, overdueRate: '2.61%', targetWorkId: 3 },
      ],
    },
    repayment: {
      collectionEfficiencyPct: '95.84%',
      actualCollectedM: 251.40,
      plannedTargetM: 262.31,
      promiseToPayContracts: 164,
      promiseToPayAmountM: 6.30,
      bankDeductItems: 38790,
      bankDeductSuccessPct: '98.12%',
    },
    shares: {
      totalShareCapitalM: 946.50,
      monthlyContributionM: 55.10,
      missedShareMembers: 94,
      missedShareRatePct: '0.70%',
      debtToShareRatio: '1.57x',
      deferralDataSheetRows: 112,
    },
  },
  annual: {
    label: 'ปีบัญชี 2569 (สะสม)',
    member: {
      startCount: 13010,
      newCount: 740,
      terminatedConfirmed: 330,
      endCount: 13420,
      growthPct: '+3.15%',
      pendingResolutionWork1: 14,
    },
    loan: {
      activeContracts: 19845,
      totalPrincipalM: 1482.60,
      delinquentContracts: 679,
      delinquencyRatePct: '3.42%',
      byType: [
        { type: 'เงินกู้เพื่อเหตุฉุกเฉิน (ฉุกเฉิน)', code: 'EM', contracts: 3900, principalM: 94.50, overdueCount: 84, overdueRate: '2.15%', targetWorkId: 2 },
        { type: 'เงินกู้สามัญทั่วไป (สามัญ)', code: 'GN', contracts: 9640, principalM: 812.40, overdueCount: 310, overdueRate: '3.22%', targetWorkId: 2 },
        { type: 'เงินกู้เพื่อเหตุพิเศษ (พม./ปรับโครงสร้าง)', code: 'PM', contracts: 4120, principalM: 364.80, overdueCount: 228, overdueRate: '5.53%', targetWorkId: 1 },
        { type: 'เงินกู้พิเศษเพื่อเคหะ/ลงทุน (พิเศษ)', code: 'SP', contracts: 2185, principalM: 210.90, overdueCount: 57, overdueRate: '2.61%', targetWorkId: 3 },
      ],
    },
    repayment: {
      collectionEfficiencyPct: '96.45%',
      actualCollectedM: 1012.80,
      plannedTargetM: 1050.08,
      promiseToPayContracts: 126,
      promiseToPayAmountM: 4.85,
      bankDeductItems: 154200,
      bankDeductSuccessPct: '98.55%',
    },
    shares: {
      totalShareCapitalM: 946.50,
      monthlyContributionM: 219.60,
      missedShareMembers: 82,
      missedShareRatePct: '0.61%',
      debtToShareRatio: '1.57x',
      deferralDataSheetRows: 418,
    },
  },
};

const DUAL_KEY_RECONCILIATION_ROWS = [
  {
    memberId: '00101',
    memberName: 'นายสมชาย ใจดี (ข้อมูลจำลอง)',
    contractId: 'ПМ-2568-0041',
    loanType: 'พม. (ปรับโครงสร้าง)',
    principalBaht: 120000,
    monthlyShareBaht: 1500,
    overdueDays: 0,
    memberStage: 'มีมติพ้น (รอตรวจ WORK 2)',
    reconcileStatus: 'รอตรวจยืนยันพ้นจริง',
    severity: 'warning',
    ruleNote: 'ห้ามนับเป็นพ้นสภาพจริงจนกว่า WORK 2 จะยืนยันคำสั่งพ้น',
    targetWorkId: 1,
    filterKeyword: 'รายงาน',
  },
  {
    memberId: '00102',
    memberName: 'นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)',
    contractId: 'ПМ-2567-0118',
    loanType: 'พม.',
    principalBaht: 185000,
    monthlyShareBaht: 1500,
    overdueDays: 62,
    memberStage: 'ค้างชำระ 2 งวด (WORK 2)',
    reconcileStatus: 'รอตอบรับ EMS',
    severity: 'warning',
    ruleNote: 'สัญญา พม. แยกต่างหากจากสัญญาสามัญ ห้ามรวมยอดหนี้ข้ามสัญญา',
    targetWorkId: 2,
    filterKeyword: 'ติดตาม',
  },
  {
    memberId: '00102',
    memberName: 'นางสาวสุดารัตน์ มั่นคง (ข้อมูลจำลอง)',
    contractId: 'สามัญ-2566-0892',
    loanType: 'สามัญทั่วไป',
    principalBaht: 420000,
    monthlyShareBaht: 2000,
    overdueDays: 94,
    memberStage: 'ติดตามหนี้ระยะยาว (WORK 3)',
    reconcileStatus: 'คำมั่นว่าจะจ่าย (รอสเตทเมนต์)',
    severity: 'warning',
    ruleNote: 'นัดชำระ 6,800 บาทใน WORK 3 ห้ามตัดเป็นยอดรับชำระจริงจนกว่าจะกระทบยอดใบเสร็จ',
    targetWorkId: 3,
    filterKeyword: 'ร่าง',
  },
  {
    memberId: '00103',
    memberName: 'นายกิตติพงศ์ วงศ์สวัสดิ์ (ข้อมูลจำลอง)',
    contractId: 'ПМ-2568-0205',
    loanType: 'พม. (ผ่อนผัน Sheet DATA)',
    principalBaht: 88000,
    monthlyShareBaht: 1200,
    overdueDays: 31,
    memberStage: 'อนุมัติผ่อนผันชุดที่ 12',
    reconcileStatus: 'ดึงจาก Sheet DATA ตรงกัน',
    severity: 'normal',
    ruleNote: 'ดึงข้อมูลจาก Sheet DATA โดยตรงตามกฎเหล็ก WORK 7',
    targetWorkId: 7,
    filterKeyword: 'ส่งต่อ',
  },
  {
    memberId: '00104',
    memberName: 'นางประภาพร ศรีสุวรรณ (ข้อมูลจำลอง)',
    contractId: 'พิเศษ-2565-0412',
    loanType: 'พิเศษเพื่อเคหะ',
    principalBaht: 690000,
    monthlyShareBaht: 3000,
    overdueDays: 150,
    memberStage: 'ออกหนังสือแจ้งเตือน ก.2',
    reconcileStatus: 'ต้องออกหนังสือ ก.2 (WORK 4)',
    severity: 'alert',
    ruleNote: 'ใช้เลข ก.2 และวันที่หน้าพิมพ์ (Print Date) อ้างอิง Late Source เดิมรายสัญญา',
    targetWorkId: 4,
    filterKeyword: 'ตรวจสอบ',
  },
  {
    memberId: '00105',
    memberName: 'นายวีระพล พงษ์พิทักษ์ (ข้อมูลจำลอง)',
    contractId: 'ПМ-2568-0510',
    loanType: 'พม. (ปกติ)',
    principalBaht: 132000,
    monthlyShareBaht: 1800,
    overdueDays: 0,
    memberStage: 'เตรียมส่งหักธนาคาร (WORK 8)',
    reconcileStatus: 'ล็อกชีตตัวอย่างพร้อมส่งหัก',
    severity: 'normal',
    ruleNote: 'สร้างชีตส่งหักใหม่ใน WORK 8 โดยล็อกชีตตัวอย่างห้ามแก้ไขทับ',
    targetWorkId: 8,
    filterKeyword: 'ติดตาม',
  },
];

const SOURCE_TO_TARGET_MATRIX = [
  { id: 1, source: 'ทะเบียนสมาชิกกลาง (Excel/DB)', sheet: 'Sheet Members / Cloud SQL members', grain: 'ระดับบุคคล (MEMBER_NO)', key: 'MEMBER_NO', destWork: 'WORK 1, 9', targetWorkId: 1, status: 'VERIFIED' },
  { id: 2, source: 'ทะเบียนสัญญาเงินกู้แยกประเภท', sheet: 'Sheet Contracts / Cloud SQL contracts', grain: 'ระดับสัญญา (LOAN_NEW_ID)', key: 'MEMBER_NO + LOAN_NEW_ID', destWork: 'WORK 1, 2, 3, 9', targetWorkId: 2, status: 'VERIFIED' },
  { id: 3, source: 'รายงานค้างชำระ (Late Source เดิม)', sheet: 'Sheet LateReport (Audit Mart)', grain: 'ระดับสัญญา (ห้ามรวมยอด)', key: 'LOAN_NEW_ID', destWork: 'WORK 2, 3, 4', targetWorkId: 3, status: 'VERIFIED' },
  { id: 4, source: 'แฟ้มสรุปอนุมัติผ่อนผัน', sheet: 'Sheet DATA (ดึงตรงเท่านั้น)', grain: 'ระดับแถวคำขอผ่อนผัน', key: 'SET_NO + CYCLE_NO', destWork: 'WORK 7', targetWorkId: 7, status: 'VERIFIED' },
  { id: 5, source: 'แฟ้มส่งหักธนาคารรายเดือน', sheet: 'Sheet ส่งหัก (ล็อกชีตตัวอย่าง)', grain: 'ระดับรายการหักบัญชี', key: 'ACC_NO + MEMBER_NO', destWork: 'WORK 8', targetWorkId: 8, status: 'VERIFIED' },
  { id: 6, source: 'ทะเบียนคุมทุนเรือนหุ้นสะสม', sheet: 'Sheet Shares / Cloud SQL shares', grain: 'ระดับบุคคล (MEMBER_NO)', key: 'MEMBER_NO', destWork: 'Dashboard สหกรณ์ / WORK 9', targetWorkId: 9, status: 'PROPOSED' },
  { id: 7, source: 'ทะเบียนใบเสร็จรับชำระเงินกู้', sheet: 'Sheet Receipts / Cloud SQL receipts', grain: 'ระดับใบเสร็จ (แยกต้น/ดอก)', key: 'RECEIPT_NO + LOAN_NEW_ID', destWork: 'Dashboard / กระทบยอด WORK 3', targetWorkId: 3, status: 'PROPOSED' },
  { id: 8, source: 'แฟ้มคุมงาน WORK 5', sheet: 'รอเชื่อม (WORK 5)', grain: 'รอระบุ', key: 'WORK5_HOLD', destWork: 'WORK 5', targetWorkId: 5, status: 'PENDING' },
  { id: 9, source: 'Checklist 2 หน้า', sheet: 'Draft 20 ข้อ', grain: 'เกณฑ์ตรวจ', key: 'CHECKLIST_ITEM_ID', destWork: 'WORK 6', targetWorkId: 6, status: 'PENDING' },
];

const TOOL_COMPARISON_ROWS = [
  { tool: 'Cloud SQL (PostgreSQL)', role: 'ฐานข้อมูลธุรกรรมหลัก (System of Record)', strength: 'รองรับ ACID Transaction, บังคับ Dual-Key (Member ≠ Contract), เก็บ Audit Log ระดับแถว', limit: 'ต้องเชื่อมต่อผ่าน API / หน้าเว็บปฏิบัติงาน', fit: 'หลัก (Primary DB)' },
  { tool: 'Google Sheets', role: 'กระดานตรวจสอบและรายงาน (Audit & Staging Mart)', strength: 'ผู้บริหารและฝ่ายบัญชีคุ้นเคย ตรวจยอดกระทบยอดและทำตารางสรุปได้ทันทีโดยไม่ต้องลงโปรแกรม', limit: 'ไม่เหมาะเก็บธุรกรรมดิบเกิน 100,000 แถว หรือแก้ไขพร้อมกันหลายคนโดยไม่ล็อกชีต', fit: 'คู่ขนาน (Audit Mart)' },
  { tool: 'Google Apps Script', role: 'ตัวเชื่อมดึงและจัดรูปแบบชีตอัตโนมัติ', strength: 'ล็อกชีตตัวอย่างอัตโนมัติ (WORK 8), ดึง Sheet DATA (WORK 7), และแจ้งเตือนเวลาซิงค์', limit: 'จำกัดเวลารัน 6 นาทีต่อรอบ ไม่เหมาะคำนวณชุดข้อมูลขนาดใหญ่พิเศษ', fit: 'ตัวช่วยซิงค์ (Automation)' },
  { tool: 'Cloud Run (Node.js API)', role: 'ประมวลผลกฎธุรกิจและ Stop Gates 1–6', strength: 'ตรวจสอบ Completion Gate, แยกมติพ้น ≠ พ้นจริง, และเชื่อม Cloud SQL กับ Google Sheets', limit: 'ต้องดูแลสิทธิ์ OAuth / Service Account ตามมาตรฐานความปลอดภัย', fit: 'แกนประมวลผล (Engine)' },
  { tool: 'Google BigQuery', role: 'คลังข้อมูลวิเคราะห์แนวโน้มระยะยาว (ทางเลือก)', strength: 'วิเคราะห์ข้อมูลย้อนหลังหลายปีและเชื่อม Looker Studio ได้รวดเร็ว', limit: 'เกินความจำเป็นหากต้องการเพียงตรวจทานงานประจำวันใน WORK 1–9', fit: 'ทางเลือกอนาคต (Phase 4)' },
];

export default function CooperativeAnalyticsDashboard({
  selectedWorkId,
  onSelectWorkStage,
}) {
  const [period, setPeriod] = useState('monthly');
  const [activeTab, setActiveTab] = useState('kpis');
  const [isExpanded, setIsExpanded] = useState(true);
  const [reconcileSearch, setReconcileSearch] = useState('');
  const [showReconcileMemIdOtp, setShowReconcileMemIdOtp] = useState(false);
  const [reconcileMemIdOtp, setReconcileMemIdOtp] = useState('');
  const reconcileMemIdOtpRef = useRef(null);
  const [reconcileFilter, setReconcileFilter] = useState('ALL');
  const [loanTypeFilter, setLoanTypeFilter] = useState('ALL');

  const currentPeriodData = PERIOD_DATA[period] || PERIOD_DATA.monthly;

  const filteredReconcileRows = useMemo(() => {
    return DUAL_KEY_RECONCILIATION_ROWS.filter((row) => {
      const matchQuery =
        row.memberId.toLowerCase().includes(reconcileSearch.toLowerCase()) ||
        row.contractId.toLowerCase().includes(reconcileSearch.toLowerCase()) ||
        row.memberName.toLowerCase().includes(reconcileSearch.toLowerCase()) ||
        row.loanType.toLowerCase().includes(reconcileSearch.toLowerCase());
      const matchFilter =
        reconcileFilter === 'ALL' ||
        (reconcileFilter === 'WARNING' && row.severity === 'warning') ||
        (reconcileFilter === 'ALERT' && row.severity === 'alert') ||
        (reconcileFilter === 'NORMAL' && row.severity === 'normal');
      return matchQuery && matchFilter;
    });
  }, [reconcileSearch, reconcileFilter]);

  const filteredLoanTypes = useMemo(() => {
    if (loanTypeFilter === 'ALL') return currentPeriodData.loan.byType;
    return currentPeriodData.loan.byType.filter((item) => item.code === loanTypeFilter);
  }, [currentPeriodData, loanTypeFilter]);

  const handleJumpToWork = (
    workId,
    reasonText,
    optionalSearch = '',
    actionName = CRD_JOB_ACTIONS.SELECT_WORK_STAGE
  ) => {
    dispatchCrdJob(actionName, {
      workId,
      reason: reasonText,
      searchFilter: optionalSearch,
      source: 'cooperative-analytics-dashboard',
      scrollTarget: 'active-work-control-panel',
      toastMessage: `เชื่อมโยงไปยัง WORK ${workId}: ${reasonText}`,
      onSelectWorkStage,
    });
  };

  const handleExportReconciliationCsv = () => {
    const headers = [
      'รหัสสมาชิก (MEMBER_NO)',
      'ชื่อสมาชิก (ข้อมูลสังเคราะห์)',
      'เลขที่สัญญา (LOAN_NEW_ID)',
      'ประเภทสัญญา',
      'เงินต้นคงเหลือ (บาท)',
      'หุ้นส่งรายงวด (บาท)',
      'จำนวนวันค้างชำระ',
      'สถานะในกระบวนการ',
      'ผลการกระทบยอด (Cloud SQL vs Sheets)',
      'กฎเหล็กกำกับข้อมูล',
      'ขั้นตอนที่รับผิดชอบ',
    ];
    const rows = filteredReconcileRows.map((r) => [
      `"${r.memberId}"`,
      `"${r.memberName}"`,
      `"${r.contractId}"`,
      `"${r.loanType}"`,
      r.principalBaht,
      r.monthlyShareBaht,
      r.overdueDays,
      `"${r.memberStage}"`,
      `"${r.reconcileStatus}"`,
      `"${r.ruleNote}"`,
      `"WORK ${r.targetWorkId}"`,
    ].join(','));

    const summaryLines = [
      `"รายงานตรวจสอบกระทบยอดสหกรณ์ (CRD Dual-Key Reconciliation)"`,
      `"งวดข้อมูล:","${currentPeriodData.label}","สถานะความปลอดภัย:","ข้อมูลสังเคราะห์ 100% (No Real PII)"`,
      `"สมาชิกปลายงวด (คน):","${currentPeriodData.member.endCount}","สัญญาเปิดใช้งาน (สัญญา):","${currentPeriodData.loan.activeContracts}","เงินต้นคงเหลือรวม (ล้านบาท):","${currentPeriodData.loan.totalPrincipalM}","ทุนเรือนหุ้นสะสม (ล้านบาท):","${currentPeriodData.shares.totalShareCapitalM}"`,
      '',
      headers.join(','),
      ...rows,
    ];

    const csvContent = '\uFEFF' + summaryLines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `NATEE_Cooperative_Audit_Reconciliation_${period}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('ส่งออกตารางกระทบยอดสหกรณ์ (CSV) เรียบร้อยแล้ว');
  };

  return (
    <div className="mb-10 bg-card border border-border rounded-3xl p-5 md:p-7 shadow-xs">
      {/* Top Bar of the Cooperative Analytics Dashboard */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border">
        <div className="min-w-0">
          <h3 className="font-display text-lg sm:text-xl font-bold text-foreground tracking-tight">
            ภาพรวมวิเคราะห์สหกรณ์
          </h3>
        </div>

        {/* Period Switcher & Primary Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-muted rounded-xl border border-border">
            {Object.entries(PERIOD_DATA).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.DASHBOARD_PERIOD_CHANGE, {
                    period: key,
                    source: 'cooperative-analytics-dashboard',
                    execute: () => setPeriod(key),
                  })
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  period === key
                    ? 'bg-card text-foreground shadow-xs border border-border/80'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() =>
              dispatchCrdJob(CRD_JOB_ACTIONS.EXPORT_RECONCILIATION_CSV, {
                period,
                rowCount: filteredReconcileRows.length,
                source: 'cooperative-analytics-dashboard',
                execute: handleExportReconciliationCsv,
              })
            }
            className="h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 border-border hover:bg-muted text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            ส่งออกชีตตรวจทาน (CSV)
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              dispatchCrdJob(CRD_JOB_ACTIONS.DASHBOARD_TOGGLE_EXPAND, {
                expanded: !isExpanded,
                source: 'cooperative-analytics-dashboard',
                execute: () => setIsExpanded((prev) => !prev),
              })
            }
            className="h-9 px-3 rounded-xl text-xs font-semibold gap-1 border border-border/60 hover:bg-muted whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> ย่อแผงวิเคราะห์
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> ขยายแผงวิเคราะห์
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 4-Dimension Cooperative KPI Cards (Always Visible, Clickable to Jump to WORK 1-9) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
        {/* Card 1: Member Dimension */}
        <div className="p-4 rounded-2xl bg-background border border-border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Users className="h-4 w-4 text-primary" /> 01. สมาชิกสหกรณ์
              </span>
              <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                {currentPeriodData.member.growthPct}
              </span>
            </div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-foreground">
              {currentPeriodData.member.endCount.toLocaleString()} <span className="text-xs font-sans font-normal text-muted-foreground">รายสุทธิ</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2 flex-wrap font-mono tabular-nums">
              <span>ต้นงวด {currentPeriodData.member.startCount.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-600 dark:text-emerald-400">เข้าใหม่ +{currentPeriodData.member.newCount}</span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-600 dark:text-rose-400">พ้นจริง -{currentPeriodData.member.terminatedConfirmed}</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-2">
            <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">
              มีมติพ้นรอตรวจ: <strong className="font-mono tabular-nums">{currentPeriodData.member.pendingResolutionWork1}</strong> ราย
            </span>
            <button
              type="button"
              onClick={() =>
                handleJumpToWork(
                  1,
                  'ตรวจสอบรายงานมติพ้น (ห้ามรวมเป็นพ้นจริงก่อนผ่าน WORK 2)',
                  '',
                  CRD_JOB_ACTIONS.INSPECT_WORK1_TO_WORK2
                )
              }
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              ตรวจใน WORK 1→2 <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Card 2: Loan Dimension (Contract-Grain) */}
        <div className="p-4 rounded-2xl bg-background border border-border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Landmark className="h-4 w-4 text-primary" /> 02. สินเชื่อรายสัญญา
              </span>
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400 font-semibold">
                ค้าง {currentPeriodData.loan.delinquencyRatePct}
              </span>
            </div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-foreground">
              {currentPeriodData.loan.totalPrincipalM.toLocaleString('th-TH', { minimumFractionDigits: 2 })} <span className="text-xs font-sans font-normal text-muted-foreground">ล้านบาท</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2 flex-wrap font-mono tabular-nums">
              <span>{currentPeriodData.loan.activeContracts.toLocaleString()} สัญญา</span>
              <span aria-hidden="true">·</span>
              <span>ค้าง ≥30 วัน: {currentPeriodData.loan.delinquentContracts} สัญญา</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              กฎเหล็ก: แยก <code className="font-mono">LOAN_NEW_ID</code>
            </span>
            <button
              type="button"
              onClick={() => handleJumpToWork(2, 'ตรวจสอบสัญญาค้างชำระแยกตามเลขสัญญา (Late Source เดิม)')}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              เปิด WORK 2 <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Card 3: Repayment & Promise Dimension */}
        <div className="p-4 rounded-2xl bg-background border border-border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Receipt className="h-4 w-4 text-primary" /> 03. การชำระหนี้และคำมั่น
              </span>
              <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                เรียกเก็บ {currentPeriodData.repayment.collectionEfficiencyPct}
              </span>
            </div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-foreground">
              {currentPeriodData.repayment.actualCollectedM.toLocaleString('th-TH', { minimumFractionDigits: 2 })} <span className="text-xs font-sans font-normal text-muted-foreground">ล้านบาทรับจริง</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2 flex-wrap font-mono tabular-nums">
              <span>แผน {currentPeriodData.repayment.plannedTargetM} ล้าน</span>
              <span aria-hidden="true">·</span>
              <span>หักธนาคาร {currentPeriodData.repayment.bankDeductSuccessPct}</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-2">
            <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">
              คำมั่น (ยังไม่ชำระจริง): <strong className="font-mono tabular-nums">{currentPeriodData.repayment.promiseToPayContracts}</strong> สัญญา
            </span>
            <button
              type="button"
              onClick={() => handleJumpToWork(3, 'ติดตามคำมั่นว่าจะจ่าย (Promise-to-pay) และ Timeline รายสัญญา')}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              เปิด WORK 3 <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Card 4: Share Capital & Finance Dimension */}
        <div className="p-4 rounded-2xl bg-background border border-border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <PieChart className="h-4 w-4 text-primary" /> 04. ทุนเรือนหุ้นและการเงิน
              </span>
              <span className="font-mono tabular-nums text-foreground font-semibold">
                หนี้/หุ้น {currentPeriodData.shares.debtToShareRatio}
              </span>
            </div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-foreground">
              {currentPeriodData.shares.totalShareCapitalM.toLocaleString('th-TH', { minimumFractionDigits: 2 })} <span className="text-xs font-sans font-normal text-muted-foreground">ล้านบาทสะสม</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2 flex-wrap font-mono tabular-nums">
              <span>ส่งรายงวด {currentPeriodData.shares.monthlyContributionM} ล้าน</span>
              <span aria-hidden="true">·</span>
              <span>ขาดส่งหุ้น {currentPeriodData.shares.missedShareMembers} ราย</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              ผ่อนผัน <code className="font-mono">Sheet DATA</code>: <strong className="font-mono tabular-nums">{currentPeriodData.shares.deferralDataSheetRows}</strong> แถว
            </span>
            <button
              type="button"
              onClick={() => handleJumpToWork(7, 'ดึงข้อมูลสรุปอนุมัติผ่อนผันจาก Sheet DATA โดยตรง')}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              เปิด WORK 7 <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Analytical Console */}
      {isExpanded && (
        <div className="mt-6 pt-5 border-t border-border">
          {/* Navigation Tabs (Liquid Water-Drop Glass Pills) */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 min-w-0">
            <div
              role="tablist"
              aria-label="แท็บวิเคราะห์ข้อมูลสหกรณ์"
              className="crd-waterdrop-track crd-waterdrop-track-fill xl:w-fit"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'kpis'}
                data-active={activeTab === 'kpis' ? 'true' : 'false'}
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.DASHBOARD_TAB_CHANGE, {
                    tab: 'kpis',
                    source: 'cooperative-analytics-dashboard',
                    execute: () => setActiveTab('kpis'),
                  })
                }
                className="crd-waterdrop-pill crd-waterdrop-pill-sm"
              >
                01. วิเคราะห์พอร์ตสินเชื่อ & หุ้นรายสัญญา
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'reconcile'}
                data-active={activeTab === 'reconcile' ? 'true' : 'false'}
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.DASHBOARD_TAB_CHANGE, {
                    tab: 'reconcile',
                    source: 'cooperative-analytics-dashboard',
                    execute: () => setActiveTab('reconcile'),
                  })
                }
                className="crd-waterdrop-pill crd-waterdrop-pill-sm"
              >
                02. กระดานกระทบยอด Dual-Key (Member ↔ Contract)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'architecture'}
                data-active={activeTab === 'architecture' ? 'true' : 'false'}
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.DASHBOARD_TAB_CHANGE, {
                    tab: 'architecture',
                    source: 'cooperative-analytics-dashboard',
                    execute: () => setActiveTab('architecture'),
                  })
                }
                className="crd-waterdrop-pill crd-waterdrop-pill-sm"
              >
                03. ผังสถาปัตยกรรม & Source-to-Target
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'governance'}
                data-active={activeTab === 'governance' ? 'true' : 'false'}
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.DASHBOARD_TAB_CHANGE, {
                    tab: 'governance',
                    source: 'cooperative-analytics-dashboard',
                    execute: () => setActiveTab('governance'),
                  })
                }
                className="crd-waterdrop-pill crd-waterdrop-pill-sm"
              >
                04. เปรียบเทียบเครื่องมือ & Stop Gates 1–6
              </button>
            </div>

            <div className="text-xs text-muted-foreground flex items-center gap-2 shrink-0">
              <ShieldAlert className="h-4 w-4 text-primary shrink-0" />
              <span>กำลังเชื่อมต่อกับ: <strong className="text-foreground">WORK {selectedWorkId}</strong></span>
            </div>
          </div>

          {/* TAB 1: Deep-Dive Portfolio & Share Breakdown */}
          {activeTab === 'kpis' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 7 cols: Contract-Level Loan Breakdown */}
              <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-background border border-border min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-border min-w-0">
                  <div className="min-w-0">
                    <h4 className="font-bold text-base text-foreground">
                      พอร์ตสินเชื่อแยกตามประเภทสัญญา (ห้ามรวมยอดหนี้ข้ามสัญญา)
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      สมาชิก 1 รายสามารถถือครองได้มากกว่า 1 สัญญา · อ้างอิงรหัส <code className="font-mono">LOAN_NEW_ID</code> เป็นกุญแจหลัก
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="กรองประเภทสัญญาเงินกู้"
                    className="crd-waterdrop-track crd-waterdrop-track-fill sm:w-fit"
                  >
                    {['ALL', 'PM', 'GN', 'SP', 'EM'].map((code) => (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={loanTypeFilter === code}
                        data-active={loanTypeFilter === code ? 'true' : 'false'}
                        onClick={() => setLoanTypeFilter(code)}
                        className="crd-waterdrop-pill crd-waterdrop-pill-sm tabular-nums"
                      >
                        {code === 'ALL' ? 'ทุกประเภท' : code}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted-foreground">
                        <th className="py-2.5 pr-3 font-semibold">ประเภทสัญญาเงินกู้</th>
                        <th className="py-2.5 px-3 font-semibold text-right">จำนวนสัญญา</th>
                        <th className="py-2.5 px-3 font-semibold text-right">ต้นคงเหลือ (ล้านบาท)</th>
                        <th className="py-2.5 px-3 font-semibold text-right">ค้าง ≥30 วัน</th>
                        <th className="py-2.5 pl-3 font-semibold text-right">เชื่อมโยงงาน</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 text-xs sm:text-sm">
                      {filteredLoanTypes.map((row) => (
                        <tr key={row.code} className="hover:bg-muted/40 transition-colors">
                          <td className="py-3 pr-3 font-medium text-foreground">
                            {row.type}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {row.contracts.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                            {row.principalM.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300">
                            {row.overdueCount} ({row.overdueRate})
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleJumpToWork(row.targetWorkId, `ตรวจสอบพอร์ต ${row.type}`)}
                              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              ไปที่ WORK {row.targetWorkId} →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right 5 cols: Critical Cooperative Rules & Reconciliation Gate */}
              <div className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-background border border-border flex flex-col justify-between gap-4">
                <div>
                  <h4 className="font-bold text-base text-foreground pb-3 mb-3 border-b border-border">
                    ดัชนีควบคุมความถูกต้องก่อนส่งเข้า Google Sheets
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm">
                    <div className="p-3 rounded-xl bg-muted/40 border border-border/80 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-foreground">
                          1. การแยกสถานะ "มีมติพ้น" ≠ "พ้นสภาพจริง"
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          รายชื่อใน WORK 1 จำนวน <span className="font-mono tabular-nums font-semibold text-foreground">{currentPeriodData.member.pendingResolutionWork1}</span> ราย จะไม่ถูกนำไปหักลดยอดสมาชิกสุทธิจนกว่าจะผ่านการยืนยันใน WORK 2
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJumpToWork(2, 'ตรวจยืนยันสถานะพ้นจริงใน WORK 2')}
                        className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        WORK 2 →
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-muted/40 border border-border/80 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-foreground">
                          2. การแยก "คำมั่นว่าจะจ่าย" ออกจาก "รับชำระจริง"
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          ยอดคำมั่นใน WORK 3 จำนวน <span className="font-mono tabular-nums font-semibold text-foreground">{currentPeriodData.repayment.promiseToPayAmountM}</span> ล้านบาท แยกเก็บในตารางติดตาม ไม่นำไปบวกเป็นยอดรับชำระเงินต้นจริง
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJumpToWork(3, 'ตรวจสอบทะเบียนคำมั่นว่าจะจ่ายใน WORK 3')}
                        className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        WORK 3 →
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-muted/40 border border-border/80 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-foreground">
                          3. การล็อกชีตตัวอย่างก่อนส่งหักธนาคาร
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          รายการส่งหัก <span className="font-mono tabular-nums font-semibold text-foreground">{currentPeriodData.repayment.bankDeductItems.toLocaleString()}</span> รายการ สร้างชีตส่งหักใหม่โดยล็อกชีตตัวอย่างอัตโนมัติใน WORK 8
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJumpToWork(8, 'ตรวจสอบชีตส่งหักธนาคารใน WORK 8')}
                        className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        WORK 8 →
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>สถานะ Audit Mart: <strong className="text-emerald-600 dark:text-emerald-400">พร้อมใช้งาน (Read-Only Reconciliation)</strong></span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reconcile')}
                    className="font-semibold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    เปิดตารางกระทบยอดรายสัญญา →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Dual-Key Contract Reconciliation Board */}
          {activeTab === 'reconcile' && (
            <div className="p-4 sm:p-5 rounded-2xl bg-background border border-border">
              <div className="space-y-3 pb-4 mb-4 border-b border-border">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-base text-foreground">
                      กระดานกระทบยอดรายสัญญา (Dual-Key: <code className="font-mono">MEMBER_NO</code> + <code className="font-mono">LOAN_NEW_ID</code>)
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      แสดงตัวอย่างการแยกสัญญาของสมาชิกรายเดียวกัน เพื่อป้องกันการรวมยอดหนี้ข้ามสัญญาในการซิงค์ระหว่าง Cloud SQL และ Google Sheets
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <div className="relative w-full sm:w-60 min-w-0">
                      <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={reconcileSearch}
                        onChange={(e) => setReconcileSearch(e.target.value)}
                        placeholder="ค้นหารหัสสมาชิก 5 หลัก (เช่น 00101, 00102) / เลขสัญญา..."
                        className="pl-8 min-h-[44px] sm:min-h-[38px] sm:h-[38px] text-xs rounded-xl bg-card"
                      />
                    </div>
                    <button
                      type="button"
                      data-reconcile-memid-toggle
                      data-active={showReconcileMemIdOtp ? 'true' : 'false'}
                      aria-expanded={showReconcileMemIdOtp}
                      onClick={() => setShowReconcileMemIdOtp((prev) => !prev)}
                      className="crd-waterdrop-pill min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 text-xs font-semibold border border-slate-200/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/60 shrink-0"
                    >
                      <span>กรอก Mem_ID 5 หลัก</span>
                    </button>
                    <div
                      role="group"
                      aria-label="กรองผลการกระทบยอด"
                      className="crd-waterdrop-track crd-waterdrop-track-fill sm:w-fit"
                    >
                      {[
                        { id: 'ALL', label: 'ทั้งหมด' },
                        { id: 'WARNING', label: 'รอตรวจยืนยัน' },
                        { id: 'ALERT', label: 'ออกหนังสือ ก.2' },
                        { id: 'NORMAL', label: 'ตรงกัน' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={reconcileFilter === f.id}
                          data-active={reconcileFilter === f.id ? 'true' : 'false'}
                          onClick={() => setReconcileFilter(f.id)}
                          className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {showReconcileMemIdOtp && (
                  <div
                    data-reconcile-memid-otp
                    className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-slate-50/85 dark:bg-slate-900/60 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0"
                  >
                    <OtpInput
                      ref={reconcileMemIdOtpRef}
                      length={5}
                      mode="numeric"
                      groupEvery={0}
                      defaultValue={reconcileMemIdOtp}
                      status={reconcileMemIdOtp.length === 5 ? 'success' : 'idle'}
                      label="กรองตารางกระทบยอดด้วยรหัสสมาชิก 5 หลัก (Mem_ID)"
                      hint="พิมพ์หรือวางตัวเลข 5 หลัก (เช่น 00102)"
                      errorMessage="กรุณากรอกรหัสสมาชิกให้ครบ 5 หลัก"
                      successMessage="กรองตารางด้วยรหัสสมาชิก 5 หลักเรียบร้อยแล้ว"
                      onChange={(val) => {
                        setReconcileMemIdOtp(val);
                        setReconcileSearch(val);
                      }}
                    />
                    {reconcileMemIdOtp.length > 0 && (
                      <button
                        type="button"
                        data-reconcile-memid-clear
                        onClick={() => {
                          reconcileMemIdOtpRef.current?.clear();
                          setReconcileMemIdOtp('');
                          setReconcileSearch('');
                        }}
                        className="crd-btn-secondary !min-h-[44px] sm:!min-h-[36px] sm:!h-[36px] !px-3.5 text-xs font-semibold shrink-0"
                      >
                        ล้างรหัส 5 หลัก
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2.5 pr-3 font-semibold">รหัสสมาชิก</th>
                      <th className="py-2.5 px-3 font-semibold">เลขที่สัญญา (แยกเด็ดขาด)</th>
                      <th className="py-2.5 px-3 font-semibold">ประเภท</th>
                      <th className="py-2.5 px-3 font-semibold text-right">เงินต้นคงเหลือ</th>
                      <th className="py-2.5 px-3 font-semibold text-right">หุ้น/งวด</th>
                      <th className="py-2.5 px-3 font-semibold text-right">วันค้าง</th>
                      <th className="py-2.5 px-3 font-semibold">ผลการกระทบยอด & กฎเหล็ก</th>
                      <th className="py-2.5 pl-3 font-semibold text-right">ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-xs sm:text-sm">
                    {filteredReconcileRows.map((row) => (
                      <tr key={row.contractId} className="hover:bg-muted/40 transition-colors">
                        <td className="py-3 pr-3 font-mono tabular-nums font-semibold text-foreground">
                          <div>{row.memberId}</div>
                          <div className="text-xs font-sans font-normal text-muted-foreground">{row.memberName}</div>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums font-semibold text-primary">
                          {row.contractId}
                        </td>
                        <td className="py-3 px-3 text-foreground">
                          {row.loanType}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                          {row.principalBaht.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-muted-foreground">
                          {row.monthlyShareBaht.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          <span className={row.overdueDays >= 30 ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-muted-foreground'}>
                            {row.overdueDays} วัน
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-foreground">
                            {row.reconcileStatus}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {row.ruleNote}
                          </div>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleJumpToWork(row.targetWorkId, `ตรวจสอบสัญญา ${row.contractId} ของ ${row.memberId}`, row.filterKeyword)}
                            className="h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            เปิด WORK {row.targetWorkId} →
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Hybrid Architecture & Source-to-Target Matrix */}
          {activeTab === 'architecture' && (
            <div className="space-y-5">
              {/* Interactive 5-Stage Hybrid Data Flow */}
              <div className="p-4 sm:p-5 rounded-2xl bg-background border border-border">
                <h4 className="font-bold text-base text-foreground mb-1">
                  ผังสถาปัตยกรรมข้อมูลไฮบริด (Excel ต้นทาง → Cloud SQL Primary Ledger ↔ Google Sheets Audit Mart → WORK 1–9)
                </h4>
                <p className="text-xs text-muted-foreground mb-4">
                  ใช้ Cloud SQL เป็นฐานข้อมูลธุรกรรมหลักเพื่อรักษาความถูกต้องระดับสัญญา (ACID) และส่งออกตารางสรุปไปยัง Google Sheets เพื่อให้ผู้บริหารและฝ่ายบัญชีตรวจสอบกระทบยอดได้สะดวก
                </p>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border">
                    <div className="text-xs font-semibold text-primary mb-1">ขั้นที่ 1 · Source Layer</div>
                    <div className="font-bold text-sm text-foreground">ไฟล์ Excel ต้นทาง (Read-Only)</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      รายงานมติ พม., แฟ้มค้างชำระ Late Source เดิม, Sheet DATA ผ่อนผัน, และทะเบียนหุ้นสะสม (ห้ามแก้ไขทับไฟล์ต้นฉบับ)
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border">
                    <div className="text-xs font-semibold text-primary mb-1">ขั้นที่ 2 · Ingestion Guard</div>
                    <div className="font-bold text-sm text-foreground">ตรวจกุญแจคู่ & คัดกรองสถานะ</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      บังคับคู่กุญแจ <code className="font-mono">MEMBER_NO + LOAN_NEW_ID</code> และแยกสถานะ &ldquo;มีมติพ้น&rdquo; ออกจาก &ldquo;พ้นจริง&rdquo; ทันที
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/30">
                    <div className="text-xs font-semibold text-primary mb-1 flex items-center gap-1">
                      <Database className="h-3.5 w-3.5" /> ขั้นที่ 3A · Cloud SQL
                    </div>
                    <div className="font-bold text-sm text-foreground">ฐานข้อมูลธุรกรรมหลัก</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      เก็บตาราง Members, Contracts, Promises, Shares และ Audit Log ระดับแถว ป้องกันการเขียนทับข้อมูล
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/30">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-1 flex items-center gap-1">
                      <FileSpreadsheet className="h-3.5 w-3.5" /> ขั้นที่ 3B · Google Sheets
                    </div>
                    <div className="font-bold text-sm text-foreground">กระดานตรวจสอบ (Audit Mart)</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      รับข้อมูลสรุปรายงวด ตารางกระทบยอดก่อนส่งหักธนาคาร (ล็อกชีตตัวอย่าง) และตารางสรุปผู้บริหาร
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border">
                    <div className="text-xs font-semibold text-primary mb-1">ขั้นที่ 4 · Operational Hub</div>
                    <div className="font-bold text-sm text-foreground">ศูนย์ปฏิบัติงาน WORK 1–9</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      เชื่อมโยงตัวชี้วัดและ Stop Gates 1–6 เข้ากับหน้าปฏิบัติงาน WORK 1–9 พร้อมระบบบันทึกและพิมพ์รายงาน
                    </p>
                  </div>
                </div>
              </div>

              {/* Source-to-Target Mapping Table */}
              <div className="p-4 sm:p-5 rounded-2xl bg-background border border-border overflow-x-auto min-w-0 max-w-full">
                <h4 className="font-bold text-base text-foreground mb-3">
                  ตารางจับคู่แหล่งข้อมูลต้นทางสู่ระบบปลายทาง (Source-to-Target Mapping Matrix)
                </h4>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-semibold">แหล่งข้อมูลต้นทาง</th>
                      <th className="py-2 px-3 font-semibold">ตาราง Cloud SQL / Google Sheets</th>
                      <th className="py-2 px-3 font-semibold">ระดับข้อมูล (Grain)</th>
                      <th className="py-2 px-3 font-semibold">กุญแจเชื่อมโยง</th>
                      <th className="py-2 px-3 font-semibold">สถานะความพร้อม</th>
                      <th className="py-2 pl-3 font-semibold text-right">ปลายทาง</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-xs sm:text-sm">
                    {SOURCE_TO_TARGET_MATRIX.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 transition-colors">
                        <td className="py-2.5 pr-3 font-medium text-foreground">{item.source}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-muted-foreground">{item.sheet}</td>
                        <td className="py-2.5 px-3 text-foreground">{item.grain}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-primary">{item.key}</td>
                        <td className="py-2.5 px-3 font-semibold">
                          <span className={
                            item.status === 'VERIFIED'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.status === 'PROPOSED'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }>
                            {item.status === 'VERIFIED' ? 'พร้อมใช้' : item.status === 'PROPOSED' ? 'รอกำหนด' : 'รอเชื่อม'}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleJumpToWork(item.targetWorkId, `เปิดขั้นตอน ${item.destWork}`)}
                            className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {item.destWork} →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Tool Comparison & Stop Gates 1-6 */}
          {activeTab === 'governance' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
              <div className="lg:col-span-7 min-w-0 max-w-full p-4 sm:p-5 rounded-2xl bg-background border border-border overflow-x-auto">
                <h4 className="font-bold text-sm sm:text-base text-foreground mb-3">
                  สถาปัตยกรรมไฮบริด
                </h4>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-semibold">เครื่องมือ</th>
                      <th className="py-2 px-3 font-semibold">บทบาท</th>
                      <th className="py-2 px-3 font-semibold">จุดเด่น</th>
                      <th className="py-2 pl-3 font-semibold">ข้อจำกัด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-xs sm:text-sm">
                    {TOOL_COMPARISON_ROWS.map((row) => (
                      <tr key={row.tool} className="hover:bg-muted/40 transition-colors">
                        <td className="py-2.5 pr-3 font-bold text-foreground whitespace-nowrap">
                          <div>{row.tool}</div>
                          <div className="text-xs font-normal text-primary">{row.fit}</div>
                        </td>
                        <td className="py-2.5 px-3 font-medium text-foreground">{row.role}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{row.strength}</td>
                        <td className="py-2.5 pl-3 text-muted-foreground">{row.limit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-background border border-border flex flex-col justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-foreground pb-3 mb-3 border-b border-border">
                    จุดควบคุม Stop Gates 1–6
                  </h4>
                  <div className="space-y-2.5 text-xs sm:text-sm">
                    <div className="p-2.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between gap-2">
                      <span><strong>Gate 1–2:</strong> แยกสัญญา &amp; มติพ้น</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">พร้อมใช้</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between gap-2">
                      <span><strong>Gate 3:</strong> เลข ก.2 (WORK 4)</span>
                      <button
                        type="button"
                        onClick={() => handleJumpToWork(4, 'ตรวจสอบ WORK 4')}
                        className="text-primary font-semibold hover:underline whitespace-nowrap cursor-pointer"
                      >
                        ตรวจ WORK 4 →
                      </button>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2">
                      <span><strong>Gate 4:</strong> WORK 5 รอเชื่อม</span>
                      <button
                        type="button"
                        onClick={() => handleJumpToWork(5, 'ตรวจสอบ WORK 5')}
                        className="text-amber-700 dark:text-amber-300 font-semibold hover:underline whitespace-nowrap cursor-pointer"
                      >
                        ตรวจ WORK 5 →
                      </button>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2">
                      <span><strong>Gate 5:</strong> WORK 6 Checklist</span>
                      <button
                        type="button"
                        onClick={() => handleJumpToWork(6, 'ตรวจสอบ WORK 6')}
                        className="text-amber-700 dark:text-amber-300 font-semibold hover:underline whitespace-nowrap cursor-pointer"
                      >
                        ตรวจ WORK 6 →
                      </button>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between gap-2">
                      <span><strong>Gate 6:</strong> WORK 7 &amp; WORK 8</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">พร้อมใช้</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
