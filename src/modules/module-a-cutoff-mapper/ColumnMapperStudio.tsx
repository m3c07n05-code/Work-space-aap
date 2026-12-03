import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Lock,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import {
  callCrdGateway,
  GatewayFailClosedError,
  getOwnerGateStatus,
  getSessionGatewayToken,
  subscribeOwnerGateStatus,
} from '@/guards/crd-guards';
import { dispatchGatewayCategoryChange } from '@/lib/workspace-ui-store';
import type { ColumnMappingEntry, ColumnMappingStatus, OwnerGateStatus } from '@/types/crd-core';

const TOTAL_REGISTRY_COUNT = 1047;
const SESSION_DRAFT_KEY = 'crd_modular_col_drafts_v1';
const ROW_HEIGHT_PX = 108;
const VIEWPORT_HEIGHT_PX = 440;

const PRIORITY_SEED_COLUMNS: ReadonlyArray<Omit<ColumnMappingEntry, 'confirmedMeaningTh' | 'status' | 'updatedAt'>> = [
  {
    colKey: 'CORE_001_MEM_ID',
    sourceSheet: 'S_Data_Member / WORK 1',
    rawHeader: 'Mem_ID',
    freqRank: 1,
    isCoreKey: true,
    dictHintTh: 'อ้างอิงเลขที่สมาชิก 5 หลักคงศูนย์นำหน้า (GATE-01)',
  },
  {
    colKey: 'CORE_002_NEW_LOAN_ID',
    sourceSheet: 'S_Data_Loan / LateSource',
    rawHeader: 'NewLoanID',
    freqRank: 2,
    isCoreKey: true,
    dictHintTh: 'อ้างอิงรหัสสัญญาหลักระดับสัญญา (GATE-02 Primary)',
  },
  {
    colKey: 'CORE_003_LOAN_ID_DETIAL',
    sourceSheet: 'Detail_Intake / Legacy',
    rawHeader: 'Loan_ID_Detial',
    freqRank: 3,
    isCoreKey: true,
    dictHintTh: 'อ้างอิงคีย์รายละเอียดเดิม (ต้องตรวจ UNRESOLVED_CONTRACT_KEY หากขาด NewLoanID)',
  },
  {
    colKey: 'CORE_004_ARREARS_12',
    sourceSheet: 'LateSource / WORK 2',
    rawHeader: 'ผิดนัด-12',
    freqRank: 4,
    isCoreKey: true,
    dictHintTh: 'อ้างอิงสถานะผิดนัดงวดที่ 12 จากแหล่ง Late (Pass-Through ห้ามคำนวณใหม่)',
  },
  {
    colKey: 'CORE_005_PRINCIPAL_BAL',
    sourceSheet: 'S_Data_Loan / WORK 1',
    rawHeader: 'เงินต้นคงเหลือ',
    freqRank: 5,
    isCoreKey: false,
    dictHintTh: 'อ้างอิงยอดต้นคงเหลือเฉพาะรายสัญญา (OpaqueSourceAmount)',
  },
  {
    colKey: 'CORE_006_SHARE_ACCUM',
    sourceSheet: 'Shares / WORK 1',
    rawHeader: 'หุ้นรวม',
    freqRank: 6,
    isCoreKey: false,
    dictHintTh: 'อ้างอิงทุนเรือนหุ้นระดับสมาชิก (ห้ามรวมซ้ำข้ามสัญญา)',
  },
  {
    colKey: 'CORE_007_INTEREST_RATE_04',
    sourceSheet: 'Ref!BC / Cat04',
    rawHeader: '04_INTEREST_FLAG',
    freqRank: 7,
    isCoreKey: false,
    dictHintTh: 'อ้างอิงหมวด 4 ปรับอัตราดอกเบี้ยผิดนัด',
  },
  {
    colKey: 'CORE_008_TERM_STATUS',
    sourceSheet: 'WORK 1 -> WORK 2',
    rawHeader: 'STATUS_RESOLUTION',
    freqRank: 8,
    isCoreKey: false,
    dictHintTh: 'อ้างอิงสถานะมติพ้นสมาชิกภาพ (มีมติพ้น ≠ พ้นจริง)',
  },
];

function buildInitial1047Registry(): ColumnMappingEntry[] {
  const rows: ColumnMappingEntry[] = PRIORITY_SEED_COLUMNS.map((seed) => ({
    ...seed,
    // STRICT UX GUARD: Never auto-fill confirmedMeaningTh or auto-flip status!
    confirmedMeaningTh: '',
    status: 'รอระบุ',
    updatedAt: null,
  }));

  for (let rank = rows.length + 1; rank <= TOTAL_REGISTRY_COUNT; rank += 1) {
    const padded = String(rank).padStart(4, '0');
    rows.push({
      colKey: `REG_${padded}`,
      sourceSheet: rank <= 120 ? 'S_Data_Loan' : rank <= 450 ? 'WORK1_9_Sheet' : 'Archive_Raw',
      rawHeader: `COL_${padded}`,
      freqRank: rank,
      isCoreKey: false,
      dictHintTh: `คำอธิบายอ้างอิงลำดับ #${rank} (รอผู้ดูแลระบบตรวจสอบจากหัวคอลัมน์จริง)`,
      confirmedMeaningTh: '',
      status: 'รอระบุ',
      updatedAt: null,
    });
  }
  return rows;
}

function readDraftsFromSession(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(SESSION_DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeDraftsToSession(drafts: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_DRAFT_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota / private mode error
  }
}

export default function ColumnMapperStudio() {
  const [registry, setRegistry] = useState<ColumnMappingEntry[]>(() => buildInitial1047Registry());
  const [draftMeanings, setDraftMeanings] = useState<Record<string, string>>(() =>
    readDraftsFromSession()
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ColumnMappingStatus>('ALL');
  const [scrollTop, setScrollTop] = useState<number>(0);

  const [ownerGate, setOwnerGate] = useState<OwnerGateStatus>(() => getOwnerGateStatus());
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getSessionGatewayToken()));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const refreshAuth = () => {
      setOwnerGate(getOwnerGateStatus());
      setHasToken(Boolean(getSessionGatewayToken()));
    };
    refreshAuth();
    return subscribeOwnerGateStatus(refreshAuth);
  }, []);

  useEffect(() => {
    writeDraftsToSession(draftMeanings);
  }, [draftMeanings]);

  const isWriteAllowed = hasToken && ownerGate === 'APPROVED';

  const handleDraftChange = useCallback((colKey: string, value: string) => {
    setDraftMeanings((prev) => ({
      ...prev,
      [colKey]: value,
    }));
  }, []);

  const handleLoadFromGateway = async () => {
    if (!hasToken) {
      setSyncNotice('โหมด Offline — ยังไม่ได้ตั้ง CRD_GATEWAY_TOKEN ใน Session');
      dispatchGatewayCategoryChange('security', { scrollToWorkspace: false });
      return;
    }

    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const ack = await callCrdGateway<{ rows?: ColumnMappingEntry[]; totalCount?: number }>(
        'READ_COLUMN_REGISTRY',
        { limit: 250, offset: 0 }
      );
      if (Array.isArray(ack.rows) && ack.rows.length > 0) {
        setRegistry((prev) => {
          const byKey = new Map<string, ColumnMappingEntry>();
          for (const item of prev) {
            byKey.set(item.colKey, item);
          }
          for (const remote of ack.rows || []) {
            if (!remote?.colKey) continue;
            const localBase = byKey.get(remote.colKey);
            byKey.set(remote.colKey, {
              colKey: remote.colKey,
              sourceSheet: remote.sourceSheet || localBase?.sourceSheet || 'GAS',
              rawHeader: remote.rawHeader || localBase?.rawHeader || remote.colKey,
              freqRank: Number(remote.freqRank || localBase?.freqRank || 9999),
              isCoreKey: Boolean(localBase?.isCoreKey),
              dictHintTh: localBase?.dictHintTh || remote.dictHintTh || '',
              confirmedMeaningTh: String(remote.confirmedMeaningTh || ''),
              status:
                remote.status === 'ยืนยันแล้ว' && String(remote.confirmedMeaningTh || '').trim()
                  ? 'ยืนยันแล้ว'
                  : 'รอระบุ',
              updatedAt: remote.updatedAt || null,
            });
          }
          return Array.from(byKey.values()).sort((a, b) => {
            if (a.isCoreKey !== b.isCoreKey) return a.isCoreKey ? -1 : 1;
            return a.freqRank - b.freqRank;
          });
        });
      }
      toast.success(`ซิงก์ Registry สำเร็จ (${ack.ackId})`);
    } catch (err: unknown) {
      const msg =
        err instanceof GatewayFailClosedError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'ไม่สามารถดึง Registry ได้';
      setSyncNotice(msg);
      setHasToken(Boolean(getSessionGatewayToken()));
      toast.info('คง Draft ทั้งหมดไว้ใน Session (Fail-Closed)');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConfirmEntries = async (targetKeys: string[]) => {
    if (!isWriteAllowed) {
      dispatchGatewayCategoryChange('security', { scrollToWorkspace: false });
      return;
    }

    const entriesToSave = targetKeys
      .map((colKey) => {
        const entry = registry.find((r) => r.colKey === colKey);
        if (!entry) return null;
        const nextMeaning = String(draftMeanings[colKey] ?? entry.confirmedMeaningTh ?? '').trim();
        if (!nextMeaning) return null;
        return {
          ...entry,
          confirmedMeaningTh: nextMeaning,
          status: 'ยืนยันแล้ว' as ColumnMappingStatus,
        };
      })
      .filter((item): item is ColumnMappingEntry => item !== null);

    if (entriesToSave.length === 0) {
      toast.error('กรุณาพิมพ์ความหมายที่ยืนยันก่อนกดบันทึก (ห้ามใช้ Hint อัตโนมัติ)');
      return;
    }

    setIsSaving(true);
    setSyncNotice(null);
    try {
      const ack = await callCrdGateway<{ updatedCount?: number }>('UPSERT_COLUMN_MAPPING', {
        entries: entriesToSave.map((item) => ({
          colKey: item.colKey,
          sourceSheet: item.sourceSheet,
          rawHeader: item.rawHeader,
          freqRank: item.freqRank,
          confirmedMeaningTh: item.confirmedMeaningTh,
          status: 'ยืนยันแล้ว',
          dictHintTh: item.dictHintTh,
        })),
      });

      const savedAt = new Date().toISOString();
      const savedMap = new Map(entriesToSave.map((e) => [e.colKey, e.confirmedMeaningTh]));

      setRegistry((prev) =>
        prev.map((row) => {
          const confirmedVal = savedMap.get(row.colKey);
          if (confirmedVal === undefined) return row;
          return {
            ...row,
            confirmedMeaningTh: confirmedVal,
            status: 'ยืนยันแล้ว',
            updatedAt: savedAt,
          };
        })
      );

      setDraftMeanings((prev) => {
        const next = { ...prev };
        for (const k of savedMap.keys()) {
          delete next[k];
        }
        return next;
      });

      toast.success(`บันทึกยืนยัน ${entriesToSave.length} คอลัมน์ (${ack.ackId})`);
    } catch (err: unknown) {
      const msg =
        err instanceof GatewayFailClosedError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'บันทึกไม่สำเร็จ';
      // Unsaved drafts remain preserved in state & sessionStorage!
      setSyncNotice(msg);
      setHasToken(Boolean(getSessionGatewayToken()));
      toast.error('บันทึกไม่สำเร็จ — เก็บ Draft ที่พิมพ์ไว้ครบใน Session แล้ว');
    } finally {
      setIsSaving(false);
    }
  };

  const sortedAndFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registry
      .filter((row) => {
        if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
        if (!q) return true;
        const draftVal = draftMeanings[row.colKey] || '';
        return (
          row.rawHeader.toLowerCase().includes(q) ||
          row.colKey.toLowerCase().includes(q) ||
          row.sourceSheet.toLowerCase().includes(q) ||
          row.confirmedMeaningTh.toLowerCase().includes(q) ||
          draftVal.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.isCoreKey !== b.isCoreKey) return a.isCoreKey ? -1 : 1;
        return a.freqRank - b.freqRank;
      });
  }, [registry, searchQuery, statusFilter, draftMeanings]);

  const confirmedCount = useMemo(
    () => registry.filter((r) => r.status === 'ยืนยันแล้ว').length,
    [registry]
  );
  const pendingDraftKeys = useMemo(
    () =>
      Object.entries(draftMeanings)
        .filter(([, text]) => text.trim().length > 0)
        .map(([k]) => k),
    [draftMeanings]
  );

  // Virtual window slice
  const totalHeight = sortedAndFiltered.length * ROW_HEIGHT_PX;
  const visibleCount = Math.ceil(VIEWPORT_HEIGHT_PX / ROW_HEIGHT_PX) + 3;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT_PX) - 1);
  const endIndex = Math.min(sortedAndFiltered.length, startIndex + visibleCount);
  const visibleRows = sortedAndFiltered.slice(startIndex, endIndex);

  return (
    <section
      id="module-a-column-mapper"
      data-module-a-mapper
      className="bento-card rounded-2xl p-4 sm:p-6 space-y-4 min-w-0"
    >
      {/* Header & Gate Lock Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border/60 pb-3.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Database className="h-4 w-4" />
          </div>
          <h3 className="font-display text-base sm:text-lg font-bold text-foreground truncate">
            Column Registry Mapper
          </h3>
          <span
            data-mapper-total-badge
            className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 tabular-nums"
          >
            {confirmedCount} / {registry.length} ยืนยันแล้ว
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isWriteAllowed && (
            <button
              type="button"
              data-mapper-lock-badge
              onClick={() => dispatchGatewayCategoryChange('security', { scrollToWorkspace: false })}
              className="bento-pill-btn h-8 px-3 text-[11px] font-semibold text-amber-700 dark:text-amber-300 border-amber-500/35 bg-amber-500/10 inline-flex items-center gap-1 cursor-pointer"
            >
              <Lock className="h-3 w-3" />
              <span>
                {!hasToken ? 'ตั้ง Session Token' : `Gate: ${ownerGate}`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLoadFromGateway}
            disabled={isSyncing}
            className="bento-pill-btn h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>ดึงข้อมูล</span>
          </button>

          <button
            type="button"
            data-mapper-bulk-save
            disabled={!isWriteAllowed || isSaving || pendingDraftKeys.length === 0}
            onClick={() => void handleConfirmEntries(pendingDraftKeys)}
            className="bento-pill-primary h-8 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" />
            <span>บันทึก Draft ({pendingDraftKeys.length})</span>
          </button>
        </div>
      </div>

      {/* Offline / Session Notice */}
      {(!hasToken || syncNotice) && (
        <div className="px-3.5 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/8 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="min-w-0">
            {syncNotice ||
              'โหมด Offline (Fail-Closed): แสดง Registry 1,047 แถวพร้อมเก็บ Draft ใน Session — ตั้ง Token และสลับ Gate เป็น APPROVED บน Security & Gateway เพื่อบันทึก'}
          </div>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setScrollTop(0);
              if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
            }}
            placeholder="ค้นหาชื่อคอลัมน์ (Mem_ID, NewLoanID, Loan_ID_Detial, ผิดนัด-12...)"
            className="w-full h-9 pl-8 pr-3 rounded-xl border border-border bg-white/90 dark:bg-slate-900/80 text-xs text-foreground"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-border/70 shrink-0 self-start sm:self-auto">
          {(['ALL', 'รอระบุ', 'ยืนยันแล้ว'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setStatusFilter(tab);
                setScrollTop(0);
                if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
              }}
              className={`h-7 px-3 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab === 'ALL' ? `ทั้งหมด (${registry.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Virtualized Scroll Viewport */}
      <div
        ref={scrollContainerRef}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        style={{ height: `${VIEWPORT_HEIGHT_PX}px` }}
        className="overflow-y-auto overflow-x-hidden rounded-2xl border border-border/80 bg-white/60 dark:bg-slate-950/40 relative min-w-0"
      >
        <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
          {visibleRows.map((row, idx) => {
            const absoluteIdx = startIndex + idx;
            const draftValue = draftMeanings[row.colKey];
            const inputValue = draftValue !== undefined ? draftValue : row.confirmedMeaningTh;
            const canSaveRow = isWriteAllowed && inputValue.trim().length > 0;

            return (
              <div
                key={row.colKey}
                data-mapper-row={row.colKey}
                style={{
                  position: 'absolute',
                  top: `${absoluteIdx * ROW_HEIGHT_PX}px`,
                  left: 0,
                  right: 0,
                  height: `${ROW_HEIGHT_PX}px`,
                }}
                className="px-3 py-2 border-b border-border/60 flex flex-col justify-between gap-1.5 min-w-0 bg-white/80 dark:bg-slate-900/65"
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono text-muted-foreground tabular-nums shrink-0">
                      #{row.freqRank}
                    </span>
                    <span className="font-mono text-xs font-bold text-foreground truncate">
                      {row.rawHeader}
                    </span>
                    {row.isCoreKey && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 text-[10px] font-mono font-bold shrink-0">
                        CORE
                      </span>
                    )}
                    <span className="hidden md:inline text-[11px] font-mono text-muted-foreground truncate">
                      {row.sourceSheet}
                    </span>
                  </div>

                  <span
                    data-mapper-row-status={row.colKey}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                      row.status === 'ยืนยันแล้ว'
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {row.status === 'ยืนยันแล้ว' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <ShieldCheck className="h-3 w-3" />
                    )}
                    <span>{row.status}</span>
                  </span>
                </div>

                {/* Read-Only Hint Pill (Strictly non-auto-filling) */}
                <div
                  data-mapper-readonly-hint={row.colKey}
                  className="text-[11px] text-muted-foreground truncate select-text"
                >
                  Hint (Read-Only): {row.dictHintTh}
                </div>

                {/* Explicit Operator Meaning Input & Row Confirm */}
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    aria-label={`ความหมายคอลัมน์ ${row.rawHeader}`}
                    data-mapper-meaning-input={row.colKey}
                    value={inputValue}
                    onChange={(e) => handleDraftChange(row.colKey, e.target.value)}
                    placeholder="ระบุความหมายยืนยันด้วยตนเอง..."
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-border bg-white dark:bg-slate-950 text-xs text-foreground"
                  />
                  <button
                    type="button"
                    data-mapper-save-btn={row.colKey}
                    disabled={!canSaveRow || isSaving}
                    onClick={() => void handleConfirmEntries([row.colKey])}
                    className="h-8 px-3 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold shrink-0 cursor-pointer disabled:opacity-40 hover:bg-indigo-700"
                  >
                    ยืนยัน
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
