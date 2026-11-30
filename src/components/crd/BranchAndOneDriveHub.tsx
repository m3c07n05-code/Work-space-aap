import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  FolderTree,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Upload,
  RotateCcw,
  ShieldCheck,
  Search,
  Printer,
  Layers,
  Clock,
  BarChart3,
  HardDrive,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import defaultCatalogSnapshot from '@/data/onedriveCatalogSnapshot.json';

export interface CatalogWorkItem {
  workId: string;
  name: string;
  stream: string;
  handoffTo: string;
  destinationExists: boolean;
  activeFileExists: boolean;
  activeFileUpdated: string | null;
}

export interface CatalogFolderEntry {
  name: string;
  fileCount: number;
  lastModified: string;
}

export interface CatalogDirStats {
  exists: boolean;
  fileCount: number;
  dirCount: number;
  folders: CatalogFolderEntry[];
}

export interface CatalogBranchRow {
  branchId: string;
  branchName: string;
  status: string;
  received: boolean;
  totalFiles: number;
  formResponseCount: number;
  categories: Record<string, number>;
}

export interface CatalogMonthlyAudit {
  total: number;
  completed: number;
  pending_hourglass: number;
  pending_blank: number;
  uncompleted: number;
}

export interface OneDriveWebCatalog {
  schemaVersion: string;
  generatedAt: string;
  host: string;
  zeroPiiVerified: boolean;
  zeroSecretsVerified: boolean;
  work4RptCount: number;
  works1To9: CatalogWorkItem[];
  reviewHub00: CatalogDirStats;
  folder2026: CatalogDirStats;
  coordinationCenter202611: {
    folderStats: CatalogDirStats;
    receiptSummary: {
      reportMonth: string;
      totalBranches: number;
      receivedBranches: number;
      missingBranches: string[];
      generatedAtUtc: string;
      branches: CatalogBranchRow[];
    };
  };
  uncompletedWork2569Aggregate: {
    totalAudited: number;
    totalCompleted: number;
    totalUncompleted: number;
    completionRatePercent: number;
    monthlyBreakdown: Record<string, CatalogMonthlyAudit>;
    novCrosscheck: {
      total_nov_items: number;
      matched_in_work1_meeting_14: number;
      prior_meeting_13: number;
      new_cycle_pending: number;
      installment_adjustment: number;
      payment_received_hold: number;
    };
  };
}

const STORAGE_KEY = 'crd_web_onedrive_catalog_zeropii_v1';

const COORD_CATEGORY_LABELS: Array<{ code: string; label: string }> = [
  { code: '01', label: 'ติดตามหนี้' },
  { code: '03', label: 'งดหมุนเวียน' },
  { code: '04', label: 'ดอกเบี้ย' },
  { code: '05', label: 'พ้นสมาชิก' },
  { code: '07', label: 'ดำเนินคดี' },
];

const BUILTIN_SNAPSHOT = defaultCatalogSnapshot as OneDriveWebCatalog;

function loadInitialCatalog(): { data: OneDriveWebCatalog; isCustom: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { data: BUILTIN_SNAPSHOT, isCustom: false };
    const parsed = JSON.parse(raw) as OneDriveWebCatalog;
    if (
      parsed &&
      parsed.schemaVersion === 'crd-onedrive-web-catalog-v1' &&
      parsed.zeroPiiVerified === true &&
      Array.isArray(parsed.works1To9)
    ) {
      return { data: parsed, isCustom: true };
    }
  } catch {
    // fallback to bundled snapshot
  }
  return { data: BUILTIN_SNAPSHOT, isCustom: false };
}

function formatThaiTimestamp(iso: string | undefined): string {
  if (!iso) return 'ไม่ระบุเวลา';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

interface BranchAndOneDriveHubProps {
  compactHeader?: boolean;
}

export default function BranchAndOneDriveHub({
  compactHeader = false,
}: BranchAndOneDriveHubProps): React.ReactElement {
  const initial = useMemo(() => loadInitialCatalog(), []);
  const [catalog, setCatalog] = useState<OneDriveWebCatalog>(initial.data);
  const [isCustomLoaded, setIsCustomLoaded] = useState<boolean>(initial.isCustom);
  const [activeTab, setActiveTab] = useState<'branches' | 'onedrive' | 'audit'>('branches');
  const [branchFilter, setBranchFilter] = useState<'all' | 'received' | 'missing'>('all');
  const [branchSearch, setBranchSearch] = useState<string>('');
  const [oneDriveSection, setOneDriveSection] = useState<'review00' | 'works19' | 'folder2026'>(
    'review00'
  );
  const [folderSearch, setFolderSearch] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const receipt = catalog.coordinationCenter202611?.receiptSummary;
  const branches = receipt?.branches ?? [];
  const totalBranchFiles = catalog.coordinationCenter202611?.folderStats?.fileCount ?? 0;
  const totalPortalForms = useMemo(
    () => branches.reduce((acc, b) => acc + (b.formResponseCount || 0), 0),
    [branches]
  );

  const filteredBranches = useMemo(() => {
    const q = branchSearch.trim().toLowerCase();
    return branches.filter((b) => {
      if (branchFilter === 'received' && !b.received) return false;
      if (branchFilter === 'missing' && b.received) return false;
      if (!q) return true;
      return (
        b.branchId.toLowerCase().includes(q) ||
        b.branchName.toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q)
      );
    });
  }, [branches, branchFilter, branchSearch]);

  const worksReadyCount = useMemo(
    () => catalog.works1To9.filter((w) => w.activeFileExists).length,
    [catalog.works1To9]
  );

  const filteredReviewFolders = useMemo(() => {
    const q = folderSearch.trim().toLowerCase();
    return (catalog.reviewHub00?.folders ?? []).filter((f) =>
      q ? f.name.toLowerCase().includes(q) : true
    );
  }, [catalog.reviewHub00, folderSearch]);

  const filtered2026Folders = useMemo(() => {
    const q = folderSearch.trim().toLowerCase();
    return (catalog.folder2026?.folders ?? []).filter((f) =>
      q ? f.name.toLowerCase().includes(q) : true
    );
  }, [catalog.folder2026, folderSearch]);

  const filteredWorks = useMemo(() => {
    const q = folderSearch.trim().toLowerCase();
    return catalog.works1To9.filter((w) =>
      q
        ? w.workId.toLowerCase().includes(q) ||
          w.name.toLowerCase().includes(q) ||
          w.stream.toLowerCase().includes(q)
        : true
    );
  }, [catalog.works1To9, folderSearch]);

  const handleImportCatalogFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rawText = String(reader.result || '');
        // Strict Zero-PII & Zero-Secrets browser guard before accepting JSON
        if (/\b\d{13}\b/.test(rawText) || /script\.google\.com\/macros\/s\//i.test(rawText)) {
          toast.error('ปฏิเสธไฟล์: ตรวจพบรูปแบบข้อมูลส่วนบุคคลหรือ URL ลับ (Zero-PII Gate)');
          return;
        }
        const parsed = JSON.parse(rawText) as OneDriveWebCatalog;
        if (
          parsed?.schemaVersion !== 'crd-onedrive-web-catalog-v1' ||
          parsed?.zeroPiiVerified !== true ||
          !Array.isArray(parsed.works1To9)
        ) {
          toast.error('โครงสร้าง JSON ไม่ตรงตามสคีมา crd-onedrive-web-catalog-v1');
          return;
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        setCatalog(parsed);
        setIsCustomLoaded(true);
        toast.success('อัปเดตข้อมูล 10 สาขา และโครงสร้าง OneDrive ล่าสุดเรียบร้อย (Zero-PII)');
      } catch {
        toast.error('ไม่สามารถอ่านไฟล์ JSON ได้ กรุณาตรวจสอบไฟล์จาก CMS-2');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleResetSnapshot = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setCatalog(BUILTIN_SNAPSHOT);
    setIsCustomLoaded(false);
    toast.success('คืนค่า Snapshot ล่าสุดที่ฝังมากับเว็บเรียบร้อยแล้ว');
  };

  const audit = catalog.uncompletedWork2569Aggregate;
  const monthlyEntries = Object.entries(audit?.monthlyBreakdown ?? {});

  return (
    <section
      id="crd-branch-onedrive-hub"
      className={compactHeader ? 'space-y-5' : 'mt-10 sm:mt-12 space-y-5'}
    >
      <div className="crd-glass-card rounded-[28px] p-5 sm:p-7 space-y-5">
        {/* Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                Zero-PII &amp; Read-Only Verified
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground font-mono text-[11px]">
                <HardDrive className="h-3 w-3" />
                Host: {catalog.host || 'CMS-2'}
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground font-mono text-[11px]">
                <Clock className="h-3 w-3" />
                อัปเดต: {formatThaiTimestamp(catalog.generatedAt)}
              </span>
              {isCustomLoaded && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 font-semibold text-[11px]">
                  Local JSON Import
                </span>
              )}
            </div>

            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-foreground tracking-tight">
              ศูนย์ติดตาม 10 สาขา &amp; โครงสร้าง OneDrive (CMS-2)
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              รวมสถานะรับไฟล์รายเดือน 10 ศูนย์ประสานงาน แผนผังโฟลเดอร์พร้อมตรวจ (#00) และโครงสร้างคลัง 2026 แบบไม่เปิดเผยข้อมูลส่วนบุคคล
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportCatalogFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="crd-btn-secondary whitespace-nowrap text-xs"
            >
              <Upload className="h-3.5 w-3.5 text-indigo-500" />
              <span>นำเข้า JSON ล่าสุดจาก CMS-2</span>
            </button>
            {isCustomLoaded && (
              <button
                type="button"
                onClick={handleResetSnapshot}
                className="crd-btn-secondary whitespace-nowrap text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>คืนค่า Snapshot</span>
              </button>
            )}
          </div>
        </div>

        {/* Top KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-border/75 bg-background/60 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>ศูนย์ประสานงาน ({receipt?.reportMonth || '2026-11'})</span>
              <Building2 className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="font-display text-2xl font-extrabold text-foreground tabular-nums">
              {receipt?.receivedBranches ?? 0} / {receipt?.totalBranches ?? 10}
              <span className="text-xs font-medium text-muted-foreground ml-1.5">สาขา</span>
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              รอติดตาม: {(receipt?.missingBranches ?? []).join(', ') || 'ครบทุกสาขา'}
            </div>
          </div>

          <div className="rounded-2xl border border-border/75 bg-background/60 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>ศูนย์พร้อมตรวจ #00</span>
              <Layers className="h-4 w-4 text-sky-500" />
            </div>
            <div className="font-display text-2xl font-extrabold text-foreground tabular-nums">
              {catalog.reviewHub00?.dirCount ?? 0}
              <span className="text-xs font-medium text-muted-foreground ml-1.5">
                หมวด · {catalog.reviewHub00?.fileCount ?? 0} ไฟล์
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              WORK 1–9 พร้อมไฟล์หลัก {worksReadyCount}/{catalog.works1To9.length}
            </div>
          </div>

          <div className="rounded-2xl border border-border/75 bg-background/60 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>คลัง OneDrive 2026</span>
              <FolderTree className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="font-display text-2xl font-extrabold text-foreground tabular-nums">
              {(catalog.folder2026?.fileCount ?? 0).toLocaleString()}
              <span className="text-xs font-medium text-muted-foreground ml-1.5">ไฟล์</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {catalog.folder2026?.dirCount ?? 0} โฟลเดอร์หลัก (Read-Only)
            </div>
          </div>

          <div className="rounded-2xl border border-border/75 bg-background/60 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>งานสั่งออก 2569 / WORK 4</span>
              <Printer className="h-4 w-4 text-violet-500" />
            </div>
            <div className="font-display text-2xl font-extrabold text-foreground tabular-nums">
              {audit?.completionRatePercent ?? 0}%
              <span className="text-xs font-medium text-muted-foreground ml-1.5">
                ({audit?.totalCompleted ?? 0}/{audit?.totalAudited ?? 0})
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              ค้าง {audit?.totalUncompleted ?? 0} รายการ · .RPT {catalog.work4RptCount} ไฟล์
            </div>
          </div>
        </div>

        {/* Main Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-muted/65 border border-border/75 w-fit max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('branches')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'branches'
                ? 'liquid-glass-btn text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Building2 className="h-3.5 w-3.5 text-indigo-500" />
            <span>10 ศูนย์ประสานงาน ({receipt?.receivedBranches ?? 0}/10)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('onedrive')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'onedrive'
                ? 'liquid-glass-btn text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FolderTree className="h-3.5 w-3.5 text-emerald-500" />
            <span>โครงสร้าง OneDrive &amp; WORK 1–9</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'audit'
                ? 'liquid-glass-btn text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 text-violet-500" />
            <span>สรุปยอดงานสั่งออก 2569 (Zero-PII)</span>
          </button>
        </div>

        {/* TAB 1: 10 BRANCHES */}
        {activeTab === 'branches' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  value={branchSearch}
                  onChange={(e) => setBranchSearch(e.target.value)}
                  placeholder="ค้นหารหัสศูนย์หรือชื่อจังหวัด (เช่น BR-08, ขอนแก่น)..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-border bg-background/80 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: `ทั้งหมด (${branches.length})` },
                    { id: 'received', label: `ส่งแล้ว (${receipt?.receivedBranches ?? 0})` },
                    {
                      id: 'missing',
                      label: `ยังไม่ส่ง (${(receipt?.missingBranches ?? []).length})`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setBranchFilter(item.id)}
                    className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer ${
                      branchFilter === item.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-muted/70 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card/70">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/65 text-muted-foreground border-b border-border/80">
                  <tr>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">รหัส</th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">ศูนย์ประสานงาน</th>
                    <th className="px-3.5 py-3 font-semibold whitespace-nowrap">สถานะรับไฟล์</th>
                    <th className="px-3 py-3 font-semibold text-center whitespace-nowrap">
                      ไฟล์รวม ({totalBranchFiles})
                    </th>
                    <th className="px-3 py-3 font-semibold text-center whitespace-nowrap">
                      ฟอร์ม Portal ({totalPortalForms})
                    </th>
                    {COORD_CATEGORY_LABELS.map((cat) => (
                      <th
                        key={cat.code}
                        className="px-2.5 py-3 font-semibold text-center whitespace-nowrap"
                      >
                        {cat.code} {cat.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {filteredBranches.map((b) => (
                    <tr
                      key={b.branchId}
                      className={`transition-colors ${
                        b.received
                          ? 'hover:bg-muted/35'
                          : 'bg-amber-500/8 hover:bg-amber-500/14'
                      }`}
                    >
                      <td className="px-3.5 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {b.branchId}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-foreground whitespace-nowrap">
                        {b.branchName}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {b.received ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            รับไฟล์แล้ว
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            รอติดตาม
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-bold tabular-nums">
                        {b.totalFiles}
                      </td>
                      <td className="px-3 py-3 text-center font-mono tabular-nums text-muted-foreground">
                        {b.formResponseCount}
                      </td>
                      {COORD_CATEGORY_LABELS.map((cat) => {
                        const count = b.categories?.[cat.code] ?? 0;
                        return (
                          <td key={cat.code} className="px-2.5 py-3 text-center font-mono tabular-nums">
                            {count > 0 ? (
                              <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 font-bold">
                                {count}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/45">-</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {filteredBranches.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-muted-foreground">
                        ไม่พบศูนย์ประสานงานที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ONEDRIVE STRUCTURE & WORK 1-9 */}
        {activeTab === 'onedrive' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setOneDriveSection('review00')}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    oneDriveSection === 'review00'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-muted/70 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  ศูนย์พร้อมตรวจ #00 ({catalog.reviewHub00?.dirCount ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => setOneDriveSection('works19')}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    oneDriveSection === 'works19'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-muted/70 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  สายงาน WORK 1–9 ({worksReadyCount}/{catalog.works1To9.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOneDriveSection('folder2026')}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    oneDriveSection === 'folder2026'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-muted/70 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  คลัง 2026 ({catalog.folder2026?.dirCount ?? 0} โฟลเดอร์)
                </button>
              </div>

              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  value={folderSearch}
                  onChange={(e) => setFolderSearch(e.target.value)}
                  placeholder="กรองชื่อโฟลเดอร์หรือสายงาน..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-border bg-background/80 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            {oneDriveSection === 'review00' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredReviewFolders.map((folder) => (
                  <div
                    key={folder.name}
                    className="rounded-2xl border border-border/80 bg-card/70 p-4 space-y-2 hover:border-indigo-400/60 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-xs sm:text-sm text-foreground break-words">
                        {folder.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-600 dark:text-sky-400 font-mono text-[11px] font-bold shrink-0">
                        {folder.fileCount} ไฟล์
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                      <span>พักตรวจก่อนย้ายเข้า 2026</span>
                      <span className="font-mono">{folder.lastModified}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {oneDriveSection === 'works19' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredWorks.map((w) => (
                  <div
                    key={w.workId}
                    className="rounded-2xl border border-border/80 bg-card/70 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {w.workId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          w.activeFileExists
                            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {w.activeFileExists ? 'ไฟล์หลักพร้อม' : 'รอไฟล์หลัก'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-foreground leading-snug">
                      {w.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{w.stream}</div>
                    <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/50 flex items-center justify-between gap-2">
                      <span className="truncate">ส่งต่อ: {w.handoffTo}</span>
                      <span className="font-mono shrink-0">{w.activeFileUpdated || '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {oneDriveSection === 'folder2026' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filtered2026Folders.map((folder) => (
                  <div
                    key={folder.name}
                    className="rounded-xl border border-border/75 bg-card/65 px-3.5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">
                        {folder.name}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                        แก้ไขล่าสุด: {folder.lastModified}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-muted text-foreground font-mono text-xs font-bold shrink-0 tabular-nums">
                      {folder.fileCount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AGGREGATE WORK AUDIT 2569 (ZERO-PII) */}
        {activeTab === 'audit' && audit && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 overflow-x-auto rounded-2xl border border-border/80 bg-card/70">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/65 text-muted-foreground border-b border-border/80">
                  <tr>
                    <th className="px-4 py-3 font-semibold">เดือน (พ.ศ. 2569)</th>
                    <th className="px-3 py-3 font-semibold text-center">ทั้งหมด</th>
                    <th className="px-3 py-3 font-semibold text-center">เสร็จแล้ว</th>
                    <th className="px-3 py-3 font-semibold text-center">รอดำเนินการ</th>
                    <th className="px-4 py-3 font-semibold text-right">ความคืบหน้า</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {monthlyEntries.map(([month, m]) => {
                    const pct = m.total > 0 ? Math.round((m.completed / m.total) * 100) : 100;
                    return (
                      <tr key={month} className="hover:bg-muted/35">
                        <td className="px-4 py-2.5 font-semibold text-foreground">{month}</td>
                        <td className="px-3 py-2.5 text-center font-mono tabular-nums">
                          {m.total}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                          {m.completed}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono tabular-nums">
                          {m.uncompleted > 0 ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold">
                              {m.uncompleted}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/50">0</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">{pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card/70 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <FileSpreadsheet className="h-4 w-4 text-indigo-500" />
                <span>ผลตรวจเทียบงานรอบ พ.ย. 69 (Zero-PII)</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">รายการตรวจทั้งหมด</span>
                  <span className="font-mono font-bold">
                    {audit.novCrosscheck?.total_nov_items ?? 0}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">ตรงกับ WORK 1 (มติครั้งที่ 14)</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {audit.novCrosscheck?.matched_in_work1_meeting_14 ?? 0}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">มติเดิมครั้งที่ 13</span>
                  <span className="font-mono font-bold">
                    {audit.novCrosscheck?.prior_meeting_13 ?? 0}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/50">
                  <span className="text-muted-foreground">ปรับค่างวด / ชะลอรับชำระแล้ว</span>
                  <span className="font-mono font-bold">
                    {(audit.novCrosscheck?.installment_adjustment ?? 0) +
                      (audit.novCrosscheck?.payment_received_hold ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">รอบใหม่รอปิดสถานะ</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    {audit.novCrosscheck?.new_cycle_pending ?? 0}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                แสดงเฉพาะยอดสรุประดับกลุ่มเพื่อความปลอดภัย PDPA — หากต้องการตรวจรายสัญญา ให้เปิดไฟล์ในโฟลเดอร์พักตรวจ #00 บนเครื่อง CMS-2 โดยตรง
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
