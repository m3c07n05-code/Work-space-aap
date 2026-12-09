import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type RowSelectionState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  ExternalLink,
  Search,
  Lock,
  ShieldAlert,
  FileSpreadsheet,
} from 'lucide-react';
import { Badge as RawBadge } from '@/components/ui/badge';
import { Button as RawButton } from '@/components/ui/button';
import { Input as RawInput } from '@/components/ui/input';
import {
  Select as RawSelect,
  SelectTrigger as RawSelectTrigger,
  SelectValue as RawSelectValue,
  SelectContent as RawSelectContent,
  SelectItem as RawSelectItem,
} from '@/components/ui/select';
import {
  Tabs as RawTabs,
  TabsList as RawTabsList,
  TabsTrigger as RawTabsTrigger,
} from '@/components/ui/tabs';

/* Strongly-typed adapters over existing .jsx shadcn/ui primitives */
const Badge = RawBadge as React.ComponentType<
  React.HTMLAttributes<HTMLDivElement> & {
    variant?: 'default' | 'secondary' | 'destructive' | 'outline';
  }
>;
const Button = RawButton as React.ComponentType<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
    size?: 'default' | 'sm' | 'lg' | 'icon';
  }
>;
const Input = RawInput as React.ComponentType<
  React.InputHTMLAttributes<HTMLInputElement>
>;
const Select = RawSelect as React.ComponentType<{
  value: string;
  onValueChange: (val: string) => void;
  children: React.ReactNode;
}>;
const SelectTrigger = RawSelectTrigger as React.ComponentType<
  React.ButtonHTMLAttributes<HTMLButtonElement>
>;
const SelectValue = RawSelectValue as React.ComponentType<{ placeholder?: string }>;
const SelectContent = RawSelectContent as React.ComponentType<{
  className?: string;
  children: React.ReactNode;
}>;
const SelectItem = RawSelectItem as React.ComponentType<{
  value: string;
  className?: string;
  children: React.ReactNode;
}>;
const Tabs = RawTabs as React.ComponentType<{
  defaultValue?: string;
  value?: string;
  onValueChange?: (val: string) => void;
  className?: string;
  children: React.ReactNode;
}>;
const TabsList = RawTabsList as React.ComponentType<
  React.HTMLAttributes<HTMLDivElement>
>;
const TabsTrigger = RawTabsTrigger as React.ComponentType<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { value: string }
>;

export const WORK2_DRIVE_S_DOWNLOAD_URL =
  'http://100.124.240.34:2223/download/kng_master.xlsx';

export type Work2TabKey = 'pm_only' | 'pm_other';
export type Lock2Status = 'รอมติ' | 'มีมติพ้น' | 'พ้นจริง' | 'ชำระปิดจบ';

export interface Work2RegistryRow {
  id: string;
  seq: number;
  /** Strictly preserved as 5-char text string (GATE-01) */
  memId: string;
  memberNameSynthetic: string;
  /** Synthetic contract ID for "พ้น พม+สัญญาอื่น" tab (GATE-02 contract grain) */
  newLoanId?: string;
  branchName: string;
  committeeRound: string;
  resolutionDate: string;
  expelMonth: string;
  lock2Status: Lock2Status;
  note: string;
}

const STATUS_STYLE_MAP: Record<
  Lock2Status,
  { dotClass: string; badgeClass: string }
> = {
  รอมติ: {
    dotClass: 'bg-amber-500',
    badgeClass:
      'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  มีมติพ้น: {
    dotClass: 'bg-blue-500',
    badgeClass:
      'border-blue-500/35 bg-blue-500/10 text-blue-800 dark:text-blue-300',
  },
  พ้นจริง: {
    dotClass: 'bg-emerald-500',
    badgeClass:
      'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  },
  ชำระปิดจบ: {
    dotClass: 'bg-slate-500',
    badgeClass:
      'border-slate-400/40 bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },
};

/* ============================================================================
 * 100% ZERO-PII SYNTHETIC SAMPLE DATA (15 rows per tab, trailing "รอมติ" rows)
 * ========================================================================== */
const SAMPLE_PM_ONLY_ROWS: Work2RegistryRow[] = [
  {
    id: 'pm-01',
    seq: 1,
    memId: '90001',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 01',
    branchName: 'ศปง.ภูเก็ต',
    committeeRound: 'ชุด 10/2569 (ครั้งที่ 2)',
    resolutionDate: '24/10/2569',
    expelMonth: 'ต.ค. 2569',
    lock2Status: 'พ้นจริง',
    note: 'ตัดหุ้นชำระหนี้ครบ · บันทึกพ้นจริงแล้ว',
  },
  {
    id: 'pm-02',
    seq: 2,
    memId: '90002',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 02',
    branchName: 'ศปง.ชลบุรี',
    committeeRound: 'ชุด 10/2569 (ครั้งที่ 2)',
    resolutionDate: '24/10/2569',
    expelMonth: 'ต.ค. 2569',
    lock2Status: 'พ้นจริง',
    note: 'ตรวจทะเบียนคุมพ้นจริงเรียบร้อย',
  },
  {
    id: 'pm-03',
    seq: 3,
    memId: '90003',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 03',
    branchName: 'ศปง.สงขลา',
    committeeRound: 'ชุด 10/2569 (ครั้งที่ 2)',
    resolutionDate: '24/10/2569',
    expelMonth: 'ต.ค. 2569',
    lock2Status: 'ชำระปิดจบ',
    note: 'สมาชิกชำระปิดจบก่อนวันตัดพ้นจริง',
  },
  {
    id: 'pm-04',
    seq: 4,
    memId: '90004',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 04',
    branchName: 'ศปง.ยโสธร',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 1)',
    resolutionDate: '14/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'พ้นจริง',
    note: 'ยืนยันยอดตัดบัญชีครบตามมติ',
  },
  {
    id: 'pm-05',
    seq: 5,
    memId: '90005',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 05',
    branchName: 'ศปง.นครราชสีมา',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 1)',
    resolutionDate: '14/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'มีมติพ้น ≠ พ้นจริง · รอตรวจตัดบัญชี Late',
  },
  {
    id: 'pm-06',
    seq: 6,
    memId: '90006',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 06',
    branchName: 'ศปง.เชียงใหม่',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 1)',
    resolutionDate: '14/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'พ้นจริง',
    note: 'ตัดพ้นสมาชิกภาพเรียบร้อย',
  },
  {
    id: 'pm-07',
    seq: 7,
    memId: '90007',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 07',
    branchName: 'ศปง.สุราษฎร์ธานี',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'มีมติพ้น ≠ พ้นจริง · รอสาขาส่งใบสำคัญ',
  },
  {
    id: 'pm-08',
    seq: 8,
    memId: '90008',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 08',
    branchName: 'ศปง.ขอนแก่น',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'รอกระทบยอดหุ้นคงเหลือหลังมติ',
  },
  {
    id: 'pm-09',
    seq: 9,
    memId: '90009',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 09',
    branchName: 'ศปง.กาญจนาภิเษก',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'ชำระปิดจบ',
    note: 'รับชำระปิดบัญชีก่อนตัดพ้น',
  },
  {
    id: 'pm-10',
    seq: 10,
    memId: '90010',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 10',
    branchName: 'ศปง.ภูเก็ต',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'อยู่ระหว่างตรวจรายการรับชำระหลังวันตัดรอบ',
  },
  {
    id: 'pm-11',
    seq: 11,
    memId: '90011',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 11',
    branchName: 'ศปง.นครศรีธรรมราช',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'พ้นจริง',
    note: 'ดำเนินการพ้นจริงครบถ้วน',
  },
  {
    id: 'pm-12',
    seq: 12,
    memId: '90012',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 12',
    branchName: 'ศปง.ชลบุรี',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'นำส่งจาก WORK 1 รอบ ธ.ค. · รอบรรจุวาระ คณง.',
  },
  {
    id: 'pm-13',
    seq: 13,
    memId: '90013',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 13',
    branchName: 'ศปง.สงขลา',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'นำส่งจาก WORK 1 รอบ ธ.ค. · รอตรวจเอกสารแนบ',
  },
  {
    id: 'pm-14',
    seq: 14,
    memId: '90014',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 14',
    branchName: 'ศปง.เชียงใหม่',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'รอเสนอที่ประชุม คณง. ชุด 12/2569',
  },
  {
    id: 'pm-15',
    seq: 15,
    memId: '90015',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 15',
    branchName: 'ศปง.ขอนแก่น',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'รอตรวจยืนยันยอดก่อนเข้าวาระ 4.4.1',
  },
];

const SAMPLE_PM_OTHER_ROWS: Work2RegistryRow[] = [
  {
    id: 'pmo-01',
    seq: 1,
    memId: '90101',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 16',
    newLoanId: 'SIM-LN69-0101',
    branchName: 'ศปง.ภูเก็ต',
    committeeRound: 'ชุด 10/2569 (ครั้งที่ 2)',
    resolutionDate: '24/10/2569',
    expelMonth: 'ต.ค. 2569',
    lock2Status: 'พ้นจริง',
    note: 'พ้นจริง · ส่งต่อสัญญาคงค้างเข้า WORK 3',
  },
  {
    id: 'pmo-02',
    seq: 2,
    memId: '90102',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 17',
    newLoanId: 'SIM-LN69-0102',
    branchName: 'ศปง.ชลบุรี',
    committeeRound: 'ชุด 10/2569 (ครั้งที่ 2)',
    resolutionDate: '24/10/2569',
    expelMonth: 'ต.ค. 2569',
    lock2Status: 'พ้นจริง',
    note: 'หักหุ้นบางส่วน · แยกติดตามรายสัญญาต่อ',
  },
  {
    id: 'pmo-03',
    seq: 3,
    memId: '90103',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 18',
    newLoanId: 'SIM-LN69-0103',
    branchName: 'ศปง.สงขลา',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 1)',
    resolutionDate: '14/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'มีมติพ้น ≠ พ้นจริง · รอตรวจผู้ค้ำประกัน',
  },
  {
    id: 'pmo-04',
    seq: 4,
    memId: '90104',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 19',
    newLoanId: 'SIM-LN69-0104',
    branchName: 'ศปง.ยโสธร',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 1)',
    resolutionDate: '14/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'ชำระปิดจบ',
    note: 'สมาชิกปรับโครงสร้าง/ชำระค้างทันก่อนตัดพ้น',
  },
  {
    id: 'pmo-05',
    seq: 5,
    memId: '90105',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 20',
    newLoanId: 'SIM-LN69-0105',
    branchName: 'ศปง.นครราชสีมา',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 1)',
    resolutionDate: '14/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'พ้นจริง',
    note: 'พ้นจริง · ออกหนังสือแจ้งผู้ค้ำตามสัญญา',
  },
  {
    id: 'pmo-06',
    seq: 6,
    memId: '90106',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 21',
    newLoanId: 'SIM-LN69-0106',
    branchName: 'ศปง.เชียงใหม่',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'รอตรวจยอดรับชำระรายสัญญา (ห้ามรวมยอดข้ามสัญญา)',
  },
  {
    id: 'pmo-07',
    seq: 7,
    memId: '90107',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 22',
    newLoanId: 'SIM-LN69-0107',
    branchName: 'ศปง.สุราษฎร์ธานี',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'มีมติพ้น ≠ พ้นจริง · รอบัญชีตัดหุ้น',
  },
  {
    id: 'pmo-08',
    seq: 8,
    memId: '90108',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 23',
    newLoanId: 'SIM-LN69-0108',
    branchName: 'ศปง.ขอนแก่น',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'พ้นจริง',
    note: 'พ้นจริง · ส่งต่องานติดตามหนี้ระยะยาว',
  },
  {
    id: 'pmo-09',
    seq: 9,
    memId: '90109',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 24',
    newLoanId: 'SIM-LN69-0109',
    branchName: 'ศปง.กาญจนาภิเษก',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'มีมติพ้น',
    note: 'รอตรวจหลักประกันร่วมของสัญญาอื่น',
  },
  {
    id: 'pmo-10',
    seq: 10,
    memId: '90110',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 25',
    newLoanId: 'SIM-LN69-0110',
    branchName: 'ศปง.นครศรีธรรมราช',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'ชำระปิดจบ',
    note: 'ชำระยอดผิดนัดครบ · ยกเลิกส่งตัดพ้น',
  },
  {
    id: 'pmo-11',
    seq: 11,
    memId: '90111',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 26',
    newLoanId: 'SIM-LN69-0111',
    branchName: 'ศปง.ภูเก็ต',
    committeeRound: 'ชุด 11/2569 (ครั้งที่ 2)',
    resolutionDate: '27/11/2569',
    expelMonth: 'พ.ย. 2569',
    lock2Status: 'พ้นจริง',
    note: 'ตัดพ้นจริงและเปิดแฟ้มติดตามสัญญาคงค้าง',
  },
  {
    id: 'pmo-12',
    seq: 12,
    memId: '90112',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 27',
    newLoanId: 'SIM-LN69-0112',
    branchName: 'ศปง.ชลบุรี',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'เคสพม.+สัญญาอื่น รอบ ธ.ค. · รอเข้าวาระ 4.4.2',
  },
  {
    id: 'pmo-13',
    seq: 13,
    memId: '90113',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 28',
    newLoanId: 'SIM-LN69-0113',
    branchName: 'ศปง.สงขลา',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'รอตรวจสัญญาพ่วงใน S_Data_Loan ก่อนเข้าวาระ',
  },
  {
    id: 'pmo-14',
    seq: 14,
    memId: '90114',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 29',
    newLoanId: 'SIM-LN69-0114',
    branchName: 'ศปง.นครราชสีมา',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'รอมติ คณง. ชุด 12/2569 (วาระ 4.4.2)',
  },
  {
    id: 'pmo-15',
    seq: 15,
    memId: '90115',
    memberNameSynthetic: 'สมาชิกตัวอย่าง 30',
    newLoanId: 'SIM-LN69-0115',
    branchName: 'ศปง.กาญจนาภิเษก',
    committeeRound: 'ชุด 12/2569 (รอมติ)',
    resolutionDate: 'รอมติ (ธ.ค. 2569)',
    expelMonth: 'ธ.ค. 2569',
    lock2Status: 'รอมติ',
    note: 'รอสาขายืนยันเลขสัญญาอื่นเพิ่มเติม',
  },
];

function SortHeaderButton({
  label,
  sorted,
  onClick,
}: {
  label: string;
  sorted: false | 'asc' | 'desc';
  onClick?: (event: unknown) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer select-none whitespace-nowrap"
    >
      <span>{label}</span>
      {sorted === 'asc' ? (
        <ArrowUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-45 shrink-0" />
      )}
    </button>
  );
}

export default function Work2MasterRegistryTable({
  isActiveWork2 = false,
}: {
  isActiveWork2?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<Work2TabKey>('pm_only');
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const rawRows = activeTab === 'pm_only' ? SAMPLE_PM_ONLY_ROWS : SAMPLE_PM_OTHER_ROWS;

  const filteredData = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return rawRows.filter((row) => {
      if (statusFilter !== 'ALL' && row.lock2Status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.memId.toLowerCase().includes(q) ||
        row.memberNameSynthetic.toLowerCase().includes(q) ||
        (row.newLoanId && row.newLoanId.toLowerCase().includes(q)) ||
        row.branchName.toLowerCase().includes(q) ||
        row.committeeRound.toLowerCase().includes(q) ||
        row.expelMonth.toLowerCase().includes(q)
      );
    });
  }, [rawRows, searchText, statusFilter]);

  const statusCounts = useMemo(() => {
    return {
      รอมติ: rawRows.filter((r) => r.lock2Status === 'รอมติ').length,
      มีมติพ้น: rawRows.filter((r) => r.lock2Status === 'มีมติพ้น').length,
      พ้นจริง: rawRows.filter((r) => r.lock2Status === 'พ้นจริง').length,
      ชำระปิดจบ: rawRows.filter((r) => r.lock2Status === 'ชำระปิดจบ').length,
    };
  }, [rawRows]);

  const columns = useMemo<ColumnDef<Work2RegistryRow>[]>(() => {
    const baseCols: ColumnDef<Work2RegistryRow>[] = [
      {
        id: 'select',
        enableSorting: false,
        header: ({ table }) => (
          <input
            type="checkbox"
            aria-label="เลือกทั้งหมดในหน้านี้"
            checked={table.getIsAllPageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
            className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 accent-indigo-600 cursor-pointer align-middle"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label={`เลือกแถว ${row.original.memId}`}
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 accent-indigo-600 cursor-pointer align-middle"
          />
        ),
      },
      {
        accessorKey: 'seq',
        header: ({ column }) => (
          <SortHeaderButton
            label="ลำดับ"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {row.original.seq}
          </span>
        ),
      },
      {
        accessorKey: 'memId',
        header: ({ column }) => (
          <SortHeaderButton
            label="รหัส 5 หลัก"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="font-mono font-bold tabular-nums px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700">
            {row.original.memId}
          </span>
        ),
      },
      {
        accessorKey: 'memberNameSynthetic',
        header: ({ column }) => (
          <SortHeaderButton
            label="ชื่อ-สกุล (จำลอง)"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {row.original.memberNameSynthetic}
          </span>
        ),
      },
    ];

    if (activeTab === 'pm_other') {
      baseCols.push({
        accessorKey: 'newLoanId',
        header: ({ column }) => (
          <SortHeaderButton
            label="NewLoanID (จำลอง)"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20 whitespace-nowrap">
            {row.original.newLoanId}
          </span>
        ),
      });
    }

    baseCols.push(
      {
        accessorKey: 'branchName',
        header: ({ column }) => (
          <SortHeaderButton
            label="สังกัด / สาขา"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="text-slate-700 dark:text-slate-200 whitespace-nowrap">
            {row.original.branchName}
          </span>
        ),
      },
      {
        accessorKey: 'committeeRound',
        header: ({ column }) => (
          <SortHeaderButton
            label="รอบ คณง."
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
            {row.original.committeeRound}
          </span>
        ),
      },
      {
        accessorKey: 'resolutionDate',
        header: ({ column }) => (
          <SortHeaderButton
            label="มติลงวันที่"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {row.original.resolutionDate}
          </span>
        ),
      },
      {
        accessorKey: 'expelMonth',
        header: ({ column }) => (
          <SortHeaderButton
            label="เดือนส่งพ้น"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => (
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
            {row.original.expelMonth}
          </span>
        ),
      },
      {
        accessorKey: 'lock2Status',
        header: ({ column }) => (
          <SortHeaderButton
            label="สถานะ (Lock 2)"
            sorted={column.getIsSorted()}
            onClick={column.getToggleSortingHandler()}
          />
        ),
        cell: ({ row }) => {
          const st = row.original.lock2Status;
          const style = STATUS_STYLE_MAP[st];
          return (
            <Badge
              variant="outline"
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${style.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${style.dotClass}`} />
              <span>{st}</span>
            </Badge>
          );
        },
      },
      {
        accessorKey: 'note',
        header: () => (
          <span className="font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
            หมายเหตุ (Lock 2)
          </span>
        ),
        cell: ({ row }) => (
          <span className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
            {row.original.note}
          </span>
        ),
      }
    );

    return baseCols;
  }, [activeTab]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      rowSelection,
    },
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: 10,
      },
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const handleTabChange = (nextTab: string) => {
    const casted = nextTab === 'pm_other' ? 'pm_other' : 'pm_only';
    setActiveTab(casted);
    setRowSelection({});
    table.setPageIndex(0);
  };

  const handleStatusChange = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    setRowSelection({});
    table.setPageIndex(0);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchText(e.target.value);
    table.setPageIndex(0);
  };

  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const totalResults = filteredData.length;
  const startRow = totalResults === 0 ? 0 : pageIndex * pageSize + 1;
  const endRow = Math.min((pageIndex + 1) * pageSize, totalResults);
  const selectedCount = Object.keys(rowSelection).length;

  return (
    <section
      id="work2-master-registry-table"
      data-work2-master-table
      className={`scroll-mt-24 bento-card p-4 sm:p-6 space-y-4 min-w-0 transition-all ${
        isActiveWork2 ? 'ring-2 ring-emerald-500/35 border-emerald-500/50' : ''
      }`}
    >
      {/* Top Header & Direct Drive S Download */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              WORK 2 · ทะเบียนคลุมส่งพ้นทั้งหมด (2-Lock Preview)
            </h3>
            <Badge
              variant="outline"
              data-sample-data-badge
              className="rounded-full border-amber-500/45 bg-amber-500/12 text-amber-800 dark:text-amber-300 font-mono text-[11px] px-2.5 py-0.5 inline-flex items-center gap-1"
            >
              <ShieldAlert className="h-3 w-3 shrink-0" />
              <span>SAMPLE DATA · ข้อมูลจำลองรอเชื่อม :2223</span>
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
              <Lock className="h-3 w-3 text-indigo-500" />
              Lock 1: ข้อมูลนำส่ง/รอบมติ คณง.
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
              <Lock className="h-3 w-3 text-emerald-500" />
              Lock 2: ผลตรวจตัดพ้นจริง (กฎเหล็ก: มีมติพ้น ≠ พ้นจริง)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={WORK2_DRIVE_S_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold border border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>โหลด Drive S (.xlsx)</span>
            <ExternalLink className="h-3 w-3 opacity-75 shrink-0" />
          </a>
        </div>
      </div>

      {/* Tabs + Search + Status Filter Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-auto">
            <TabsList className="h-9 rounded-xl bg-slate-200/75 dark:bg-slate-800/80 p-1">
              <TabsTrigger value="pm_only" className="rounded-lg text-xs px-3 py-1">
                พ้น พม. ({SAMPLE_PM_ONLY_ROWS.length})
              </TabsTrigger>
              <TabsTrigger value="pm_other" className="rounded-lg text-xs px-3 py-1">
                พ้น พม+สัญญาอื่น ({SAMPLE_PM_OTHER_ROWS.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Compact Status Summary Pills */}
          <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-[11px]">
            {(
              [
                ['พ้นจริง', 'bg-emerald-500'],
                ['มีมติพ้น', 'bg-blue-500'],
                ['รอมติ', 'bg-amber-500'],
                ['ชำระปิดจบ', 'bg-slate-500'],
              ] as const
            ).map(([st, dot]) => (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusChange(statusFilter === st ? 'ALL' : st)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'border-indigo-500 bg-indigo-500/10 text-foreground font-semibold'
                    : 'border-border/70 bg-white/70 dark:bg-slate-900/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                <span>{st}</span>
                <span className="font-mono tabular-nums font-semibold">
                  {statusCounts[st]}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 min-w-0">
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchText}
              onChange={handleSearchChange}
              placeholder="ค้นหารหัส 5 หลัก / สาขา / รอบ..."
              className="pl-8 h-9 text-xs rounded-xl bg-white/90 dark:bg-slate-900/80"
            />
          </div>

          <div className="w-full sm:w-44 shrink-0">
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger className="h-9 text-xs rounded-xl bg-white/90 dark:bg-slate-900/80">
                <span className="truncate">
                  {statusFilter === 'ALL' ? 'ทุกสถานะ (Lock 2)' : statusFilter}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">ทุกสถานะ (Lock 2)</SelectItem>
                <SelectItem value="รอมติ">รอมติ</SelectItem>
                <SelectItem value="มีมติพ้น">มีมติพ้น</SelectItem>
                <SelectItem value="พ้นจริง">พ้นจริง</SelectItem>
                <SelectItem value="ชำระปิดจบ">ชำระปิดจบ</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* p-table-4 Framed Table Card */}
      <div className="rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/60 p-1.5">
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xs overflow-hidden">
          <div
            className="w-full max-w-full overflow-x-auto"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            <table className="w-full min-w-[960px] text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr
                    key={headerGroup.id}
                    className="border-b border-slate-200/85 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/75"
                  >
                    {headerGroup.headers.map((header) => {
                      const isLock2Col =
                        header.column.id === 'lock2Status' ||
                        header.column.id === 'note';
                      return (
                        <th
                          key={header.id}
                          className={`px-3.5 py-2.5 font-semibold align-middle ${
                            header.column.id === 'select' ? 'w-10 text-center' : ''
                          } ${
                            isLock2Col
                              ? 'bg-emerald-500/[0.05] dark:bg-emerald-500/[0.08]'
                              : ''
                          }`}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {table.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="px-4 py-10 text-center text-xs text-muted-foreground"
                    >
                      ไม่พบข้อมูลจำลองที่ตรงกับเงื่อนไขการค้นหา
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => {
                    const isPending = row.original.lock2Status === 'รอมติ';
                    return (
                      <tr
                        key={row.id}
                        data-selected={row.getIsSelected() || undefined}
                        className={`transition-colors ${
                          row.getIsSelected()
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/35'
                            : isPending
                            ? 'bg-amber-500/[0.03] hover:bg-amber-500/[0.07]'
                            : 'hover:bg-slate-50/90 dark:hover:bg-slate-900/50'
                        }`}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td
                            key={cell.id}
                            className={`px-3.5 py-2.5 align-middle ${
                              cell.column.id === 'select' ? 'w-10 text-center' : ''
                            }`}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* p-table-4 Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5 pb-1 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span data-work2-pagination-summary>
              {totalResults === 0
                ? '0 results'
                : `${startRow}-${endRow} of ${totalResults} results`}
            </span>
            {selectedCount > 0 && (
              <Badge
                variant="secondary"
                className="rounded-full text-[11px] px-2 py-0 font-sans"
              >
                เลือก {selectedCount} แถว
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-8 rounded-lg bg-white dark:bg-slate-950 px-3 text-xs font-medium"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-8 rounded-lg bg-white dark:bg-slate-950 px-3 text-xs font-medium"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
