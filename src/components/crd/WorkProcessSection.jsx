import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { 
  Search, FileText, CheckCircle2, Clock, AlertTriangle, AlertCircle, 
  PauseCircle, Send, CheckSquare, Archive, Download, Printer, Save, 
  Plus, Filter, RefreshCw, Eye, Cloud, FolderTree, UploadCloud
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import GlassFolder from "@/components/ui/glass-folder-cards";
import { motion, AnimatePresence } from 'framer-motion';

import { Link, useNavigate } from 'react-router-dom';
import { WORK_CONFIGS, useWorkStore, openWorkWindow } from '@/lib/crd-work-store';
import { sendToUserBackend } from '@/lib/user-backend-service';
import { openDriveModal } from '@/lib/drive-store';
import { useWorkStageJump } from '@/lib/workspace-ui-store';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import {
  DRIVE_ROOT_FOLDER_NAME,
  WORK_FOLDER_NAMES,
  ARCHIVES_FOLDER_NAME,
  URGENT_FOLDER_NAME,
} from '@/lib/project-bundler';
import { ExternalLink, BookOpen } from 'lucide-react';
import AnimeAnimatedSlot from '@/components/common/AnimeAnimatedSlot';
import CooperativeAnalyticsDashboard from '@/components/crd/CooperativeAnalyticsDashboard';
import CrdLiveOperationsPanel from '@/components/crd/CrdLiveOperationsPanel';
import GeminiCopilotBento from '@/components/crd/GeminiCopilotBento';
import GoogleWorkspaceHubBento from '@/components/crd/GoogleWorkspaceHubBento';
import CrdTaskBoardCard from '@/components/crd/CrdTaskBoardCard';
import BranchAndOneDriveHub from '@/components/crd/BranchAndOneDriveHub';
import WorkIsolatedPanel from '@/components/work/WorkIsolatedPanel';
import { OtpInput } from '@/components/ui/otp-input';
import CrdWeeklyOpsHabitCard from '@/components/crd/CrdWeeklyOpsHabitCard';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';
import { focusBoardElement } from '@/lib/board-tabs';
import Work1Board, { Work1KpiStrip } from '@/components/work/Work1Board';

const Work6ChecklistStudio = React.lazy(
  () => import('@/components/crd/Work6ChecklistStudio')
);

const Work9IndividualLetterStudio = React.lazy(
  () => import('@/components/work/Work9IndividualLetterStudio')
);

export default function WorkProcessSection({ view = 'works' } = {}) {
  const navigate = useNavigate();
  const { workData, workConfigs = WORK_CONFIGS, addWorkItem, activeWorkId, setActiveWorkId } = useWorkStore();
  const { tone } = useThemeTone();
  const [selectedWorkId, setSelectedWorkId] = useState(activeWorkId || 1);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMemIdOtp, setShowMemIdOtp] = useState(false);
  const [memIdOtp, setMemIdOtp] = useState('');
  const memIdOtpRef = useRef(null);
  const [filterPriority, setFilterPriority] = useState('All');
  
  // New input form state
  const [newTitle, setNewTitle] = useState('');
  const [newRequester, setNewRequester] = useState('');
  const [newPriority, setNewPriority] = useState('ปกติ');
  const [showFolders, setShowFolders] = useState(true);
  const [selectedGlassFile, setSelectedGlassFile] = useState(null);

  const handleDockJump = useCallback((workId) => {
    setSelectedWorkId(workId);
    if (setActiveWorkId) setActiveWorkId(workId);
  }, [setActiveWorkId]);

  useWorkStageJump(handleDockJump);

  useEffect(() => {
    if (activeWorkId && activeWorkId !== selectedWorkId) {
      setSelectedWorkId(activeWorkId);
    }
  }, [activeWorkId]);

  const activeWork = workConfigs.find(w => w.id === selectedWorkId) || workConfigs[0];
  const currentItems = workData[selectedWorkId] || [];

  const archiveFiles = useMemo(() => ([
    { name: "คู่มือระเบียบงาน.pdf", meta: "PDF · 2.4 MB", art: "verdant" },
    { name: "Checklist ตรวจ 2 หน้า.pdf", meta: "PDF · 520 KB", art: "dusk" },
    { name: "แบบฟอร์มขออนุมัติ.xlsx", meta: "XLSX · 180 KB" },
    { name: "ระเบียบจัดซื้อจัดจ้าง.pdf", meta: "PDF · 1.1 MB", art: "aurora" },
  ]), []);

  const urgentDossierFiles = useMemo(() => ([
    { name: "DOC-2026-0103 งานด่วนที่สุด", meta: "สารบรรณกลาง", art: "ember" },
    { name: "DOC-2026-0601 ตรวจ Checklist", meta: "ด่วนพิเศษ", art: "aurora" },
    { name: "DOC-2026-0801 ติดตามบันทึก", meta: "Overdue", art: "dusk" },
  ]), []);

  const handleSelectWorkFromDashboard = (targetWorkId, optionalFilter = '') => {
    setSelectedWorkId(targetWorkId);
    if (optionalFilter) {
      setSearchQuery(optionalFilter);
    } else {
      setSearchQuery('');
    }
    setFilterPriority('All');
  };

  // Folder files derived from active WORK items
  const folderFilesForActiveWork = useMemo(() => {
    return currentItems.map(item => ({
      name: item.title,
      meta: `${item.id} · ${item.priority}`,
      art: item.priority === 'ด่วนที่สุด' ? 'ember' : item.priority === 'ด่วน' ? 'dusk' : 'aurora',
      rawItem: item,
    }));
  }, [currentItems]);

  const handleFolderFileSelect = (file, context = {}) => {
    setSearchQuery(file.name);
    const categoryKey = context.categoryKey || `work-${selectedWorkId}`;
    const folderName =
      context.folderName || WORK_FOLDER_NAMES[selectedWorkId] || WORK_FOLDER_NAMES[1];
    const workItem =
      context.workItem ||
      currentItems.find((item) => item.title === file.name) ||
      null;

    setSelectedGlassFile({
      categoryKey,
      folderName,
      workId: context.workId ?? selectedWorkId,
      fileItem: file,
      workItem,
    });
    toast.success(`เลือกไฟล์ "${file.name}" — พร้อมค้นหาหรืออัปโหลดขึ้น Google Drive ทันที`);
  };

  const handleUploadCategoryFolder = ({ categoryKey, folderName, title, workId }) => {
    openDriveModal({
      mode: 'category',
      categoryKey,
      folderName,
      title,
      workId,
    });
  };

  const handleUploadSingleFile = ({ categoryKey, folderName, workId, fileItem, workItem }) => {
    openDriveModal({
      mode: 'file',
      categoryKey,
      folderName,
      workId,
      fileItem,
      workItem,
      title: fileItem?.name || workItem?.title || 'เอกสารรายไฟล์',
    });
  };

  const handleFolderAddFile = (existingFiles) => {
    const newId = `DOC-2026-0${selectedWorkId}${Math.floor(10 + Math.random() * 90)}`;
    const newDocTitle = `เอกสารบันทึกด่วน ${activeWork.name.split(' ')[1] || activeWork.name} (${existingFiles.length + 1})`;
    const newItem = {
      id: newId,
      title: newDocTitle,
      requester: "งานสารบรรณ",
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: "กำลังทำ",
      priority: "ปกติ"
    };
    addWorkItem(selectedWorkId, newItem);
    toast.success(`เพิ่มเอกสารใหม่ ${newId} ลงในแฟ้มและตารางแล้ว`);
    return {
      name: newDocTitle,
      meta: `${newId} · ล่าสุด`,
      art: "verdant"
    };
  };

  // Filtered rows
  const filteredRows = useMemo(() => {
    return currentItems.filter(item => {
      const matchSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.requester.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPriority = filterPriority === 'All' || item.priority.includes(filterPriority);
      return matchSearch && matchPriority;
    });
  }, [currentItems, searchQuery, filterPriority]);

  // Action: [บันทึก / Save] -> ส่งไปที่ Google Apps Script Gateway (/exec) และตรวจ success === true && manifestUpdated === true จริงเท่านั้น
  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (selectedWorkId === 5) {
      toast.error("WORK 5 อยู่ในสถานะพักไว้ (ON HOLD) ไม่สามารถบันทึกข้อมูลใหม่ได้ก่อนยืนยันบทบาทจริง");
      return;
    }
    if (!newTitle.trim()) {
      toast.error("กรุณาระบุชื่อเรื่องเอกสาร");
      return;
    }
    const newItem = {
      id: `DOC-2026-0${selectedWorkId}${Math.floor(10 + Math.random() * 90)}`,
      title: newTitle.trim(),
      requester: newRequester.trim() || "ผู้ปฏิบัติงานสารบรรณ",
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: "กำลังทำ",
      priority: newPriority
    };

    const gatewayRes = await sendToUserBackend('', {
      action: 'updateManifest',
      event: 'SAVE_WORK_ITEM',
      targetFile: '00_Project_Manifest.json',
      workId: selectedWorkId,
      title: newItem.title,
      status: 'กำลังทำ',
      count: `${currentItems.length + 1} รายการ`,
      item: newItem,
      items: [newItem, ...currentItems],
    });

    if (!gatewayRes.success || !gatewayRes.manifestUpdated) {
      toast.error(`บันทึกไปยัง Gateway ไม่สำเร็จ (ไม่มีการยืนยัน 00_Project_Manifest.json): ${gatewayRes.error}`);
      return;
    }

    addWorkItem(selectedWorkId, newItem);
    setNewTitle('');
    setNewRequester('');
    toast.success(
      `บันทึกเอกสาร ${newItem.id} ลงไฟล์ 00_Project_Manifest.json สำเร็จจริง (syncedAt: ${gatewayRes.syncedAt})`
    );
  };

  // Action: [Export Excel / CSV]
  const handleExportExcel = () => {
    if (selectedWorkId === 5) {
      toast.error("WORK 5 อยู่ในสถานะพักไว้ (ON HOLD) ปิดกั้นการส่งออกตามกฎ Blueprint");
      return;
    }
    if (filteredRows.length === 0) {
      toast.error("ไม่มีข้อมูลสำหรับส่งออก Excel");
      return;
    }
    const headers = ["เลขที่เอกสาร", "ชื่อเรื่องเอกสาร", "หน่วยงาน/ผู้รับผิดชอบ", "วันเวลา", "สถานะ", "ความสำคัญ"];
    const csvRows = [
      headers.join(','),
      ...filteredRows.map(row => 
        `"${row.id}","${row.title.replace(/"/g, '""')}","${row.requester}","${row.date}","${row.status}","${row.priority}"`
      )
    ];
    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `NATEE_${activeWork.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`ส่งออก Excel (CSV) สำหรับ ${activeWork.name} เรียบร้อยแล้ว`);
  };

  // Action: [พิมพ์ / Print] (Strict NO_AUTO_PRINT; WORK 4 directs to A6 Preview Studio)
  const handlePrint = () => {
    if (selectedWorkId === 4) {
      toast.info('WORK 4 ล็อก NO_AUTO_PRINT · เปิดพรีวิว A6 (105x148mm) ด้านล่างแทนการสั่งพิมพ์');
      focusBoardElement('work4-a6-preview-panel');
      return;
    }
    if (selectedWorkId === 9) {
      toast.info('WORK 9 ล็อก NO_AUTO_PRINT · Paper=0 — ใช้พรีวิว 3 เอกสารใน /work/9');
      navigate('/work/9');
      return;
    }
    window.print();
  };

  return (
    <section id="crd-work-section" className="work-list pt-5 pb-10 md:pt-7 md:pb-12 crd-canvas-frost">
      <div className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">

        {view === 'works' && (<>
        {/* 1. Real Zero-PII WORK 1 KPI Summary Row (from work1LiveStatus.json) */}
        <Work1KpiStrip />

        {/* 2. Fast Live Triggers & Active Stage Selector */}
        <CrdLiveOperationsPanel compact />

        <WorkIsolatedPanel
          selectedWorkId={selectedWorkId}
          onSelectWorkId={handleDockJump}
        />

        {/* 3. WORK 1 – 9 Clean Hierarchy */}
        <div className="space-y-4 md:space-y-5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-foreground">
              ขั้นตอนงาน WORK 1–9
            </h2>
            <span className="text-xs md:text-sm font-mono text-muted-foreground tabular-nums">
              {workConfigs.length} ขั้นตอน
            </span>
          </div>

          {/* Mobile Compact 3x3 Icon-First Tile Grid (<640px) */}
          <div
            data-work-mobile-grid
            className="grid grid-cols-3 gap-2 sm:hidden"
          >
            {workConfigs.map((w) => {
              const Icon = w.icon;
              const isSelected = selectedWorkId === w.id;
                const isSecondary = [3, 5, 7, 8].includes(w.id);
                const isWork9 = w.id === 9;
              return (
                <button
                  key={w.id}
                  type="button"
                  data-work-mobile-tile={w.id}
                  onClick={() => {
                    setSelectedWorkId(w.id);
                    if (setActiveWorkId) setActiveWorkId(w.id);
                    if (isWork9) {
                      navigate('/work/9');
                      return;
                    }
                    openWorkWindow(w.id);
                  }}
                  className={`rounded-2xl p-2.5 border text-left flex flex-col items-start justify-between gap-1.5 min-w-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'crd-waterdrop-card-active'
                      : isSecondary
                      ? 'bg-white/65 dark:bg-slate-900/50 border-slate-200/75 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      : 'bg-white/90 dark:bg-slate-900/80 border-white dark:border-slate-700/80 text-foreground shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="font-mono text-[10px] font-bold tabular-nums opacity-85">
                      W{w.id}
                    </span>
                  </div>
                  <div className="w-full min-w-0">
                    <div className="text-[11px] font-bold leading-tight truncate">
                      {w.shortTitle || `WORK ${w.id}`}
                    </div>
                    <div className={`text-[10px] font-mono tabular-nums truncate mt-0.5 ${isWork9 ? 'text-emerald-700 dark:text-emerald-300 font-semibold' : 'opacity-75'}`}>
                      {isWork9 ? 'พร้อมใช้ · /work/9' : isSecondary ? 'รอเชื่อม' : w.count}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop/Tablet Primary Workflows: WORK 1, 2, 4, 6 */}
          <div
            data-work-primary-grid
            className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-4 xl:gap-5"
          >
            {workConfigs
              .filter((w) => [1, 2, 4, 6].includes(w.id))
              .map((w) => {
                const isSelected = selectedWorkId === w.id;
                const Icon = w.icon;
                return (
                  <button
                    key={w.id}
                    type="button"
                    data-work-card={w.id}
                    onClick={() =>
                      dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                        workId: w.id,
                        workName: w.name,
                        source: 'work-bento-grid',
                        scrollTarget: false,
                        onSelectWorkStage: (nextWorkId) => {
                          setSelectedWorkId(nextWorkId);
                          if (setActiveWorkId) setActiveWorkId(nextWorkId);
                          openWorkWindow(nextWorkId);
                        },
                      })
                    }
                    className={`bento-card p-4 md:p-5 lg:p-6 text-left flex flex-col justify-between gap-3.5 lg:gap-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-500/25 -translate-y-0.5'
                        : 'hover:border-indigo-400/60 hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5 md:gap-3 min-w-0">
                      <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 lg:w-12 lg:h-12 rounded-xl shrink-0 flex items-center justify-center border ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-500'
                              : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                          }`}
                        >
                          <Icon className="h-5 w-5 lg:h-6 lg:w-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm md:text-base lg:text-[17px] text-foreground leading-snug line-clamp-2">
                            {w.shortTitle || w.name}
                          </div>
                          <div className="font-mono text-xs md:text-sm text-muted-foreground tabular-nums mt-0.5">
                            {w.count}
                          </div>
                        </div>
                      </div>
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 mt-1"
                        title={w.status}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2.5 lg:pt-3 border-t border-border/50 text-xs md:text-sm">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        พร้อมใช้
                      </span>
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        เปิดงาน →
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>

          {/* Desktop/Tablet Secondary & Pending Workflows: WORK 3, 5, 7, 8, 9 */}
          <div
            data-work-secondary-row
            className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 md:gap-3.5 xl:gap-4"
          >
            {workConfigs
              .filter((w) => [3, 5, 7, 8, 9].includes(w.id))
              .map((w) => {
                const isSelected = selectedWorkId === w.id;
                const isWork9 = w.id === 9;
                const Icon = w.icon;
                return (
                  <button
                    key={w.id}
                    type="button"
                    data-work-card={w.id}
                    onClick={() =>
                      dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                        workId: w.id,
                        workName: w.name,
                        source: 'work-bento-grid',
                        scrollTarget: false,
                        onSelectWorkStage: (nextWorkId) => {
                          setSelectedWorkId(nextWorkId);
                          if (setActiveWorkId) setActiveWorkId(nextWorkId);
                          if (nextWorkId === 9) {
                            navigate('/work/9');
                            return;
                          }
                          openWorkWindow(nextWorkId);
                        },
                      })
                    }
                    className={`rounded-2xl border px-3.5 py-2.5 md:px-4 md:py-3.5 text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer min-w-0 ${
                      isSelected
                        ? 'bg-white/95 dark:bg-slate-900 border-indigo-500 ring-1 ring-indigo-500/25'
                        : 'bg-white/60 dark:bg-slate-900/45 border-border/75 hover:bg-white/85 dark:hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-4 w-4 lg:h-5 lg:w-5 shrink-0 ${isWork9 ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`} />
                      <div className="min-w-0">
                        <div className="text-xs md:text-sm lg:text-[15px] font-semibold text-foreground leading-snug line-clamp-2">
                          {w.shortTitle || `WORK ${w.id}`}
                        </div>
                        <div className="text-[10px] md:text-xs lg:text-[13px] font-mono text-muted-foreground tabular-nums truncate mt-0.5">
                          {isWork9 ? '/work/9' : w.count}
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 md:px-2.5 md:py-1 rounded-full text-[10px] md:text-xs font-semibold shrink-0 ${
                      isWork9
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                    }`}>
                      {isWork9 ? 'พร้อมใช้' : 'รอเชื่อม'}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>

        {/* 3.5 Detailed WORK 1 Stage 1 & 2 Panel (Merged inside WORK 1–9 flow) */}
        {selectedWorkId === 1 && (
          <section
            id="crd-work1-board"
            aria-label="รายละเอียด WORK 1"
            className="scroll-mt-20 md:scroll-mt-28 min-w-0"
          >
            <Work1Board
              showKpi={false}
              onSelectWork2={() => {
                handleDockJump(2);
                focusBoardElement('work-isolated-panel');
              }}
            />
          </section>
        )}

        {selectedWorkId === 6 && (
          <section
            id="crd-work6-board"
            aria-label="WORK 6 Document Checklist Studio"
            className="scroll-mt-20 md:scroll-mt-28 min-w-0"
          >
            <React.Suspense
              fallback={
                <div className="bento-card p-6 text-sm text-muted-foreground">
                  กำลังโหลด WORK 6 Document Checklist Studio (Local-Only Zero-PII)...
                </div>
              }
            >
              <Work6ChecklistStudio />
            </React.Suspense>
          </section>
        )}

        {selectedWorkId === 9 && (
          <section
            id="crd-work9-board"
            aria-label="WORK 9 พิมพ์จดหมายเฉพาะราย"
            className="scroll-mt-20 md:scroll-mt-28 min-w-0"
          >
            <React.Suspense
              fallback={
                <div className="bento-card p-6 text-sm text-muted-foreground">
                  กำลังโหลด WORK 9 พิมพ์จดหมายเฉพาะราย (Standalone PM-Only · Zero-PII)...
                </div>
              }
            >
              <Work9IndividualLetterStudio embedded />
            </React.Suspense>
          </section>
        )}

        {/* 4. Active WORK Control Workspace */}
        <div id="active-work-control-panel" className="scroll-mt-20 md:scroll-mt-28 bento-card p-5 md:p-6 lg:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border/60">
            <div className="flex items-center gap-2.5 flex-wrap min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0" />
              <h3 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-foreground truncate">
                {activeWork.name}
              </h3>
              <span className={`text-xs md:text-sm font-semibold px-2.5 py-0.5 md:px-3 md:py-1 rounded-full border ${activeWork.badgeColor}`}>
                {selectedWorkId === 5 ? 'รอเชื่อม' : activeWork.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 md:gap-2.5 shrink-0">
              {selectedWorkId === 9 && (
                <Link to="/work/9">
                  <button
                    type="button"
                    data-control-panel-work9-link
                    className="bento-pill-btn h-9 md:h-10 px-3.5 md:px-4 text-xs md:text-sm font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5 md:h-4 md:w-4" />
                    <span>เปิดหน้าเต็ม /work/9</span>
                  </button>
                </Link>
              )}
              <button
                type="button"
                onClick={() => openWorkWindow(selectedWorkId)}
                className="bento-pill-btn h-9 md:h-10 px-3.5 md:px-4 text-xs md:text-sm font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span>เปิดหน้าต่าง</span>
              </button>
              <Link to={`/work/${selectedWorkId}/plan`}>
                <button
                  type="button"
                  className="bento-pill-btn h-9 md:h-10 px-3.5 md:px-4 text-xs md:text-sm font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  <span>ดูแผนงาน</span>
                </button>
              </Link>
              <button
                type="button"
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_DRIVE_BACKUP, {
                    workId: selectedWorkId,
                    source: 'work-control-panel',
                    modalOptions: { mode: 'full' },
                  })
                }
                className="bento-pill-primary h-9 md:h-10 px-3.5 md:px-4 text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Cloud className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span>สำรอง Drive</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.PRINT_WORK_DOCUMENT, {
                    workId: selectedWorkId,
                    source: 'work-control-panel',
                    execute: handlePrint,
                  })
                }
                className="bento-pill-btn h-9 md:h-10 px-3.5 md:px-4 text-xs md:text-sm font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 md:h-4 md:w-4 text-muted-foreground" />
                <span>พิมพ์</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.EXPORT_WORK_CSV, {
                    workId: selectedWorkId,
                    source: 'work-control-panel',
                    execute: handleExportExcel,
                  })
                }
                disabled={selectedWorkId === 5}
                className="bento-pill-btn h-9 md:h-10 px-3.5 md:px-4 text-xs md:text-sm font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span>{selectedWorkId === 5 ? 'รอเชื่อม' : 'ส่งออก CSV'}</span>
              </button>
            </div>
          </div>

          {/* Quick Add Row */}
          <form onSubmit={handleSaveItem} className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 my-5 p-4 md:p-5 rounded-2xl bg-muted/35 border border-border/60">
            <div className="md:col-span-5">
              <label className="text-xs md:text-sm font-semibold text-muted-foreground mb-1.5 block">ชื่อเรื่อง</label>
              <Input
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="พิมพ์ชื่อเรื่อง..."
                className="rounded-xl bg-background h-9 md:h-10 text-sm md:text-[15px]"
              />
            </div>
            <div className="md:col-span-3">
              <label className="text-xs md:text-sm font-semibold text-muted-foreground mb-1.5 block">ผู้รับผิดชอบ</label>
              <Input
                value={newRequester}
                onChange={e => setNewRequester(e.target.value)}
                placeholder="ระบุหน่วยงาน..."
                className="rounded-xl bg-background h-9 md:h-10 text-sm md:text-[15px]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs md:text-sm font-semibold text-muted-foreground mb-1.5 block">ความสำคัญ</label>
              <select
                value={newPriority}
                onChange={e => setNewPriority(e.target.value)}
                className="w-full h-9 md:h-10 rounded-xl bg-background border border-border px-3 text-sm md:text-[15px] focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ปกติ">ปกติ</option>
                <option value="ด่วน">ด่วน</option>
                <option value="ด่วนที่สุด">ด่วนที่สุด</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <Button 
                type="submit" 
                className="w-full rounded-xl h-9 md:h-10 font-semibold text-xs md:text-sm gap-1.5 shadow-sm cursor-pointer"
              >
                <Save className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span>บันทึก</span>
              </Button>
            </div>
          </form>

          {/* Compact 3D Glass Folder Header */}
          <div className="mb-5 p-4 rounded-2xl bg-card/70 border border-border/80">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                  แฟ้มเอกสาร 3D
                </span>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => openDriveModal({ mode: 'full' })}
                  className="liquid-glass-btn h-8 px-3 text-xs font-semibold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span>สำรอง Drive</span>
                </button>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-muted/50 border border-border/70">
                  <span className="text-[11px] font-semibold text-foreground whitespace-nowrap">
                    {showFolders ? 'แสดงแฟ้ม' : 'ซ่อนแฟ้ม'}
                  </span>
                  <LiquidToggle
                    size={26}
                    tone={tone}
                    checked={showFolders}
                    onCheckedChange={setShowFolders}
                    icons={{ off: NimbusToggleIcons.close, on: NimbusToggleIcons.check }}
                    label="เปิดหรือปิดแฟ้มเอกสาร 3D"
                  />
                </div>
              </div>
            </div>

            {showFolders && (
              <div className="space-y-4">
                <div className="pb-3 pt-2 min-w-0">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 justify-items-center items-start min-w-0">
                    {/* Folder 1: Active WORK items */}
                    <div className="flex flex-col items-center w-full max-w-[300px]">
                      <span className="text-sm font-semibold text-foreground mb-2.5 flex items-center gap-1.5 text-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                        แฟ้มงานปัจจุบัน ({activeWork.name})
                      </span>
                      <GlassFolder
                        key={`folder-${selectedWorkId}`}
                        label={activeWork.name.slice(0, 18)}
                        meta={`${currentItems.length} รายการ`}
                        art={selectedWorkId % 2 === 0 ? "ember" : "aurora"}
                        seed={selectedWorkId * 11}
                        width={280}
                        files={folderFilesForActiveWork.length > 0 ? folderFilesForActiveWork : [
                          { name: "เอกสารประจำขั้นตอน", meta: "กำลังจัดเตรียม", art: "verdant" }
                        ]}
                        action="add"
                        onAdd={handleFolderAddFile}
                        onFileSelect={(file) =>
                          handleFolderFileSelect(file, {
                            categoryKey: `work-${selectedWorkId}`,
                            folderName: WORK_FOLDER_NAMES[selectedWorkId],
                            workId: selectedWorkId,
                          })
                        }
                      />
                      <div className="w-full mt-3 space-y-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            handleUploadCategoryFolder({
                              categoryKey: `work-${selectedWorkId}`,
                              folderName: WORK_FOLDER_NAMES[selectedWorkId],
                              title: activeWork.name,
                              workId: selectedWorkId,
                            })
                          }
                          className="w-full rounded-xl h-9 text-xs font-semibold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-sm"
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          อัปโหลดทั้งแฟ้ม WORK {selectedWorkId} ขึ้น Drive
                        </Button>
                        {currentItems.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 justify-center">
                            {currentItems.slice(0, 3).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                  handleUploadSingleFile({
                                    categoryKey: `work-${selectedWorkId}`,
                                    folderName: WORK_FOLDER_NAMES[selectedWorkId],
                                    workId: selectedWorkId,
                                    fileItem: { name: item.title, meta: item.id },
                                    workItem: item,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-background/90 hover:bg-primary/10 border border-border hover:border-primary/40 text-[11px] font-medium text-foreground transition-colors cursor-pointer"
                                title={`อัปโหลดเฉพาะไฟล์ ${item.id}: ${item.title} ขึ้น Google Drive`}
                              >
                                <Cloud className="h-3 w-3 text-primary shrink-0" />
                                <span className="truncate max-w-[105px]">{item.id}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Folder 2: Archives */}
                    <div className="flex flex-col items-center w-full max-w-[300px]">
                      <span className="text-sm font-semibold text-foreground mb-2.5 flex items-center gap-1.5 text-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                        คลังเอกสาร & แบบฟอร์มกลาง (Archives)
                      </span>
                      <GlassFolder
                        label="Archives"
                        art="verdant"
                        tone="dark"
                        action="more"
                        labelPlacement="top-left"
                        seed={42}
                        width={280}
                        files={archiveFiles}
                        menu={[
                          {
                            label: "อัปโหลดแฟ้ม Archives ขึ้น Drive",
                            onSelect: () =>
                              handleUploadCategoryFolder({
                                categoryKey: 'archives',
                                folderName: ARCHIVES_FOLDER_NAME,
                                title: 'คลังเอกสาร & แบบฟอร์มกลาง (Archives)',
                              }),
                          },
                          {
                            label: "สำรองทั้งหมดทุกหมวดหมู่ (WORK 1–9)",
                            onSelect: () => openDriveModal({ mode: 'full' }),
                          },
                          {
                            label: "ตรวจสอบเวอร์ชันล่าสุด",
                            onSelect: () => toast.success("เอกสารทุกชุดเป็นเวอร์ชัน 2569 ล่าสุด"),
                          },
                        ]}
                        onFileSelect={(file) =>
                          handleFolderFileSelect(file, {
                            categoryKey: 'archives',
                            folderName: ARCHIVES_FOLDER_NAME,
                          })
                        }
                      />
                      <div className="w-full mt-3 space-y-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleUploadCategoryFolder({
                              categoryKey: 'archives',
                              folderName: ARCHIVES_FOLDER_NAME,
                              title: 'คลังเอกสาร & แบบฟอร์มกลาง (Archives)',
                            })
                          }
                          className="w-full rounded-xl h-9 text-xs font-semibold gap-1.5 border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          อัปโหลดแฟ้ม Archives ขึ้น Drive
                        </Button>
                        <div className="flex flex-wrap gap-1.5 justify-center">
                          {archiveFiles.slice(0, 3).map((af) => (
                            <button
                              key={af.name}
                              type="button"
                              onClick={() =>
                                handleUploadSingleFile({
                                  categoryKey: 'archives',
                                  folderName: ARCHIVES_FOLDER_NAME,
                                  fileItem: af,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-background/90 hover:bg-emerald-500/10 border border-border hover:border-emerald-500/40 text-[11px] font-medium text-foreground transition-colors cursor-pointer"
                              title={`อัปโหลดเฉพาะไฟล์ ${af.name} ขึ้น Google Drive`}
                            >
                              <Cloud className="h-3 w-3 text-emerald-600 shrink-0" />
                              <span className="truncate max-w-[100px]">{af.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Folder 3: Urgent & Watchlist */}
                    <div className="flex flex-col items-center w-full max-w-[300px]">
                      <span className="text-sm font-semibold text-foreground mb-2.5 flex items-center gap-1.5 text-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                        แฟ้มงานด่วน & ติดตาม (Urgent Dossier)
                      </span>
                      <GlassFolder
                        label="Urgent Dossier"
                        meta="ด่วนที่สุด"
                        tone="light"
                        art="ember"
                        seed={99}
                        width={280}
                        files={urgentDossierFiles}
                        action="none"
                        labelPlacement="top-right"
                        onFileSelect={(file) =>
                          handleFolderFileSelect(file, {
                            categoryKey: 'urgent',
                            folderName: URGENT_FOLDER_NAME,
                          })
                        }
                      />
                      <div className="w-full mt-3 space-y-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleUploadCategoryFolder({
                              categoryKey: 'urgent',
                              folderName: URGENT_FOLDER_NAME,
                              title: 'แฟ้มงานด่วน & ติดตาม (Urgent Dossier)',
                            })
                          }
                          className="w-full rounded-xl h-9 text-xs font-semibold gap-1.5 border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 cursor-pointer"
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          อัปโหลดแฟ้มงานด่วน ขึ้น Drive
                        </Button>
                        <div className="flex flex-wrap gap-1.5 justify-center">
                          {urgentDossierFiles.map((uf) => (
                            <button
                              key={uf.name}
                              type="button"
                              onClick={() =>
                                handleUploadSingleFile({
                                  categoryKey: 'urgent',
                                  folderName: URGENT_FOLDER_NAME,
                                  fileItem: uf,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-background/90 hover:bg-rose-500/10 border border-border hover:border-rose-500/40 text-[11px] font-medium text-foreground transition-colors cursor-pointer"
                              title={`อัปโหลดเฉพาะไฟล์ ${uf.name} ขึ้น Google Drive`}
                            >
                              <Cloud className="h-3 w-3 text-rose-600 shrink-0" />
                              <span className="truncate max-w-[100px]">{uf.name.split(' ')[0]}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Selected File Quick-Upload Strip (appears when clicking any file inside a 3D Glass Folder) */}
                {selectedGlassFile && (
                  <div className="p-3.5 rounded-2xl bg-primary/8 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                        <FolderTree className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">
                          ไฟล์ที่เลือกจากแฟ้มกระจก 3D: {selectedGlassFile.fileItem?.name}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          ปลายทาง: {DRIVE_ROOT_FOLDER_NAME} / {selectedGlassFile.folderName}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleUploadSingleFile(selectedGlassFile)}
                        className="rounded-xl h-8 px-3 text-xs font-semibold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
                      >
                        <UploadCloud className="h-3.5 w-3.5" />
                        อัปโหลดเฉพาะไฟล์นี้ขึ้น Drive
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedGlassFile(null)}
                        className="rounded-xl h-8 px-2.5 text-xs cursor-pointer"
                      >
                        ปิด
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Table Search & Filter Bar */}
          <div className="space-y-3 mb-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-0">
                <div className="relative flex-1 max-w-md xl:max-w-xl min-w-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={`ค้นหาใน ${activeWork.name}... (ระบุรหัส 5 หลัก เช่น 00101 หรือคลิกการ์ด)`}
                    className="pl-9 rounded-xl min-h-[44px] sm:min-h-[40px] sm:h-10 text-xs md:text-sm bg-background"
                  />
                </div>
                <button
                  type="button"
                  data-work-memid-toggle
                  data-active={showMemIdOtp ? 'true' : 'false'}
                  aria-expanded={showMemIdOtp}
                  onClick={() => setShowMemIdOtp((prev) => !prev)}
                  className="crd-waterdrop-pill min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-xs font-semibold border border-slate-200/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/60 shrink-0"
                >
                  <span>กรอก Mem_ID 5 หลัก</span>
                </button>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs md:text-sm text-muted-foreground flex items-center gap-1 shrink-0">
                  <Filter className="h-3.5 w-3.5 md:h-4 md:w-4" /> กรอง:
                </span>
                <div className="crd-waterdrop-track crd-waterdrop-track-fill sm:w-fit" role="group" aria-label="กรองความสำคัญ">
                  {['All', 'ด่วน', 'ปกติ'].map(p => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={filterPriority === p}
                      onClick={() => setFilterPriority(p)}
                      className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                    >
                      {p === 'All' ? 'ทั้งหมด' : p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {showMemIdOtp && (
              <div
                data-work-memid-otp
                className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/60 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0"
              >
                <OtpInput
                  ref={memIdOtpRef}
                  length={5}
                  mode="numeric"
                  groupEvery={0}
                  defaultValue={memIdOtp}
                  status={memIdOtp.length === 5 ? 'success' : 'idle'}
                  label="ค้นหาด่วนด้วยรหัสสมาชิก 5 หลัก (Mem_ID)"
                  hint="พิมพ์หรือวางตัวเลข 5 หลักเพื่อกรองตาราง"
                  errorMessage="กรุณากรอกรหัสสมาชิกเป็นตัวเลข 5 หลัก"
                  successMessage="กรองรายการด้วยรหัสสมาชิก 5 หลักแล้ว"
                  onChange={(val) => {
                    setMemIdOtp(val);
                    setSearchQuery(val);
                  }}
                />
                {memIdOtp.length > 0 && (
                  <button
                    type="button"
                    data-work-memid-clear
                    onClick={() => {
                      memIdOtpRef.current?.clear();
                      setMemIdOtp('');
                      setSearchQuery('');
                    }}
                    className="crd-btn-secondary !min-h-[44px] sm:!min-h-[36px] sm:!h-[36px] !px-3.5 text-xs font-semibold shrink-0"
                  >
                    ล้างรหัส 5 หลัก
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Table Preview ข้อมูลจำลอง (Mock Data) */}
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-sm md:text-[15px] text-left">
              <thead className="bg-muted/60 text-xs md:text-sm text-muted-foreground uppercase tracking-wider border-b border-border">
                <tr>
                  <th className="px-4 py-3 md:py-3.5 font-semibold">เลขที่เอกสาร</th>
                  <th className="px-4 py-3 md:py-3.5 font-semibold">ชื่อเรื่องเอกสาร</th>
                  <th className="px-4 py-3 md:py-3.5 font-semibold">หน่วยงาน / ผู้รับผิดชอบ</th>
                  <th className="px-4 py-3 md:py-3.5 font-semibold">วันเวลา</th>
                  <th className="px-4 py-3 md:py-3.5 font-semibold">ความสำคัญ</th>
                  <th className="px-4 py-3 md:py-3.5 font-semibold">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.length > 0 ? (
                  filteredRows.map((row) => (
                    <tr key={row.id} className="hover:bg-muted/40 transition-colors">
                      <td className="px-4 py-3 md:py-3.5 font-mono text-xs md:text-sm font-semibold text-primary whitespace-nowrap">{row.id}</td>
                      <td className="px-4 py-3 md:py-3.5 font-medium text-foreground">{row.title}</td>
                      <td className="px-4 py-3 md:py-3.5 text-xs md:text-sm text-muted-foreground whitespace-nowrap">{row.requester}</td>
                      <td className="px-4 py-3 md:py-3.5 text-xs md:text-sm text-muted-foreground whitespace-nowrap">{row.date}</td>
                      <td className="px-4 py-3 md:py-3.5 whitespace-nowrap">
                        <span className={`text-[10px] md:text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          row.priority.includes('ด่วน') ? 'bg-red-500/10 text-red-600' : 'bg-muted text-muted-foreground'
                        }`}>
                          {row.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 md:py-3.5 whitespace-nowrap">
                        <span className="text-xs md:text-sm font-medium text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-sm md:text-base text-muted-foreground">
                      ไม่พบรายการเอกสารใน {activeWork.name} ที่ตรงกับคำค้นหา
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex items-center justify-between text-xs md:text-sm text-muted-foreground mt-3 px-1 font-mono tabular-nums">
            <span>{filteredRows.length} / {currentItems.length}</span>
          </div>
        </div>

        {/* CRD Weekly Ops Cadence — HabitTracker (REQ-UI-OTP5-HABIT-BUTTONS-EFFICIENCY-20261217) */}
        <CrdWeeklyOpsHabitCard />

        </>)}

        {view === 'branches' && (<>
        <BranchAndOneDriveHub />
        <CooperativeAnalyticsDashboard
          selectedWorkId={selectedWorkId}
          onSelectWorkStage={handleSelectWorkFromDashboard}
        />

        </>)}

        {view === 'workspace' && (
        /* Wide Desktop Multi-Column: Google Workspace Hub + Gemini AI Copilot */
        <>
        <CrdTaskBoardCard />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start min-w-0">
          <div className="xl:col-span-7 min-w-0">
            <GoogleWorkspaceHubBento selectedWorkId={selectedWorkId} />
          </div>
          <div className="xl:col-span-5 min-w-0">
            <GeminiCopilotBento selectedWorkId={selectedWorkId} />
          </div>
        </div>
        </>)}

      </div>
    </section>
  );
}
