import React, { useState, useMemo, useCallback } from 'react';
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

import { Link } from 'react-router-dom';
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
import WorkBlueprintSimulator from '@/components/crd/WorkBlueprintSimulator';
import CooperativeAnalyticsDashboard from '@/components/crd/CooperativeAnalyticsDashboard';
import CrdLiveOperationsPanel from '@/components/crd/CrdLiveOperationsPanel';
import GeminiCopilotBento from '@/components/crd/GeminiCopilotBento';
import GoogleWorkspaceHubBento from '@/components/crd/GoogleWorkspaceHubBento';

export default function WorkProcessSection() {
  const { workData, workConfigs = WORK_CONFIGS, addWorkItem, activeWorkId, setActiveWorkId } = useWorkStore();
  const [selectedWorkId, setSelectedWorkId] = useState(activeWorkId || 1);
  const [searchQuery, setSearchQuery] = useState('');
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

  // Action: [พิมพ์ / Print]
  const handlePrint = () => {
    window.print();
  };

  return (
    <section id="crd-work-section" className="pt-6 pb-10 md:pt-8 md:pb-12 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        {/* 0. CRD Live Operations (4 Independent Workstream Buttons + AppSheet Mobile Shortcut) */}
        <CrdLiveOperationsPanel compact />

        {/* 1. Cooperative Analytics Dashboard (Top Overview) */}
        <CooperativeAnalyticsDashboard
          selectedWorkId={selectedWorkId}
          onSelectWorkStage={handleSelectWorkFromDashboard}
        />

        {/* 2. WORK 1 – 9 Bento Section Header & Quick Stats */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
          <div>
            <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
              CRD WEB · Operational Workflow Bento Grid
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
              กระบวนการปฏิบัติงาน WORK 1 – 9
            </h2>
            <p className="text-muted-foreground text-sm mt-1">
              เลือกการ์ดขั้นตอนด้านล่างเพื่อจัดการตาราง 13 คอลัมน์, WORK 4 Print Studio, แฟ้มกระจก 3D และส่งออกข้อมูล
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => {
                setFilterPriority('All');
                setSearchQuery('');
                dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
                  targetId: 'active-work-control-panel',
                  source: 'work-stat-today',
                });
              }}
              className="bento-card px-4 py-3 text-left cursor-pointer hover:border-indigo-400/60 transition-colors"
              title="ดูรายการงานทั้งหมดในแผงควบคุม"
            >
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 block">งานวันนี้</span>
              <span className="text-xl font-bold font-mono tabular-nums text-foreground">18 <span className="text-xs font-sans font-medium text-muted-foreground">รายการ</span></span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterPriority('ด่วน');
                setSearchQuery('');
                dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
                  targetId: 'active-work-control-panel',
                  source: 'work-stat-urgent',
                });
              }}
              className="bento-card px-4 py-3 text-left cursor-pointer hover:border-rose-400/60 transition-colors"
              title="กรองเฉพาะงานด่วน"
            >
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 block">งานด่วน</span>
              <span className="text-xl font-bold font-mono tabular-nums text-foreground">4 <span className="text-xs font-sans font-medium text-muted-foreground">รายการ</span></span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleSelectWorkFromDashboard(2, '');
                dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                  workId: 2,
                  source: 'work-stat-backlog',
                  scrollTarget: 'active-work-control-panel',
                });
              }}
              className="bento-card px-4 py-3 text-left cursor-pointer hover:border-amber-400/60 transition-colors"
              title="เปิดแผงควบคุมงานค้างตรวจ (WORK 2)"
            >
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 block">งานค้าง</span>
              <span className="text-xl font-bold font-mono tabular-nums text-foreground">7 <span className="text-xs font-sans font-medium text-muted-foreground">รายการ</span></span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleSelectWorkFromDashboard(3, '');
                dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                  workId: 3,
                  source: 'work-stat-followup',
                  scrollTarget: 'active-work-control-panel',
                });
              }}
              className="bento-card px-4 py-3 text-left cursor-pointer hover:border-emerald-400/60 transition-colors"
              title="เปิดแผงควบคุมงานติดตามระยะยาว (WORK 3)"
            >
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block">งานติดตาม</span>
              <span className="text-xl font-bold font-mono tabular-nums text-foreground">5 <span className="text-xs font-sans font-medium text-muted-foreground">รายการ</span></span>
            </button>
          </div>
        </div>

        {/* 5. WORK 1 – 9 Minimal 3D Bento Grid (Preserving Original Cartoon Illustrations in Minimal Frames) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {workConfigs.map((w) => {
            const isSelected = selectedWorkId === w.id;
            const Icon = w.icon;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                    workId: w.id,
                    workName: w.name,
                    source: 'work-bento-grid',
                    scrollTarget: false,
                    onSelectWorkStage: (nextWorkId) => {
                      setSelectedWorkId(nextWorkId);
                      if (setActiveWorkId) setActiveWorkId(nextWorkId);
                    },
                  })
                }
                className={`bento-card flex items-start justify-between p-4 text-left cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20 -translate-y-0.5'
                    : 'hover:border-indigo-400/50 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {w.image ? (
                    <div className="p-1 rounded-2xl bg-muted/60 border border-border/70 shrink-0">
                      <AnimeAnimatedSlot
                        src={w.image}
                        alt={w.name}
                        id={w.id}
                        size="thumb"
                        isSelected={isSelected}
                      />
                    </div>
                  ) : (
                    <div className={`relative w-14 h-14 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center ${
                      isSelected ? 'bg-indigo-600 text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                      <Icon className="h-6 w-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="font-bold text-sm sm:text-base text-foreground block truncate">
                      {w.name}
                    </span>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                      {w.desc}
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap text-xs">
                      <span className="font-mono font-semibold text-foreground">{w.count}</span>
                      <span aria-hidden="true" className="text-muted-foreground">·</span>
                      <span className={`font-semibold px-2 py-0.5 rounded-full border text-[11px] ${w.badgeColor}`}>
                        {w.status}
                      </span>
                      {w.id === 4 && w.lastSyncedAt && (
                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                          Synced {w.lastSyncedAt}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span className={`text-xs font-semibold px-3 py-1.5 rounded-full shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {isSelected ? 'กำลังเลือก' : 'เปิด →'}
                </span>
              </button>
            );
          })}
        </div>

        {/* 6. Active WORK Control Workspace (Bento Card · Deduplicated Actions) */}
        <div id="active-work-control-panel" className="bento-card p-5 md:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-border/60">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                <h3 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                  แผงควบคุม {activeWork.name}
                </h3>
                <span className={`text-xs font-semibold px-3 py-0.5 rounded-full border ${activeWork.badgeColor}`}>
                  {activeWork.status}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                {activeWork.desc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_WORK_WINDOW, {
                    workId: selectedWorkId,
                    source: 'work-control-panel',
                  })
                }
                className="bento-pill-btn h-10 px-4 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                title={`เปิดหน้าต่างปฏิบัติงาน WORK ${selectedWorkId} เต็มรูปแบบ`}
              >
                <Eye className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>หน้าต่างเลเยอร์ WORK {selectedWorkId}</span>
              </button>
              <Link to={`/work/${selectedWorkId}/plan`}>
                <button
                  type="button"
                  className="bento-pill-btn h-10 px-4 text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>ดูแผนงาน WORK {selectedWorkId}</span>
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
                className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                title="สร้างโฟลเดอร์แยกหมวดหมู่ CRD_WORK1_9_BACKUP และส่งออกแยกหมวดหมู่"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>สำรอง 16 โฟลเดอร์</span>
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
                className="bento-pill-btn h-10 px-4 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 text-muted-foreground" />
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
                className="bento-pill-btn h-10 px-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{selectedWorkId === 5 ? 'ON HOLD: งดส่งออก' : 'Export ข้อมูลจำลอง'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Blueprint Function Simulator per WORK */}
          <WorkBlueprintSimulator
            workId={selectedWorkId}
            onSwitchWork={(nextId) =>
              dispatchCrdJob(CRD_JOB_ACTIONS.RUN_WORK_SIMULATOR_SWITCH, {
                workId: nextId,
                source: 'work-blueprint-simulator',
                scrollTarget: false,
                onSelectWorkStage: (id) => setSelectedWorkId(id),
              })
            }
          />

          {/* Anime Workflow Comic Banner with Live Motion */}
          {activeWork.image && (
            <div className="flex flex-col md:flex-row items-center gap-5 my-6 p-5 rounded-2xl bg-muted/40 border border-border/70 overflow-hidden">
              <AnimeAnimatedSlot
                src={activeWork.image}
                alt={activeWork.name}
                id={activeWork.id}
                size="banner"
                isSelected={true}
                badgeText={`WORK ${activeWork.id} · LIVE`}
              />
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> ภาพประกอบขั้นตอนปฏิบัติงานจริง (สไตล์การ์ตูนคอมมิค)
                </div>
                <h4 className="font-display text-xl md:text-2xl font-bold text-foreground truncate">{activeWork.name}</h4>
                <p className="text-sm md:text-base text-muted-foreground mt-1.5 leading-relaxed">{activeWork.desc}</p>
                <div className="flex items-center gap-3 mt-3.5 flex-wrap">
                  <span className={`text-xs sm:text-sm font-semibold px-3 py-1 rounded-full border ${activeWork.badgeColor}`}>
                    สถานะ: {activeWork.status}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">เอกสารในระบบ: {activeWork.count}</span>
                </div>
              </div>
            </div>
          )}

          {/* Form: [ช่องค้นหา / พิมพ์กรอกข้อมูล] */}
          <form onSubmit={handleSaveItem} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 my-6 p-4 md:p-5 rounded-2xl bg-muted/40 border border-border/60">
            <div className="md:col-span-5">
              <label className="text-xs sm:text-sm font-semibold text-muted-foreground mb-1.5 block">ชื่อเรื่องเอกสาร / รายละเอียดงาน</label>
              <Input
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="พิมพ์ชื่อเรื่องที่ต้องการบันทึกในขั้นตอนนี้..."
                className="rounded-xl bg-background h-10 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="text-xs sm:text-sm font-semibold text-muted-foreground mb-1.5 block">หน่วยงาน / ผู้รับผิดชอบ</label>
              <Input
                value={newRequester}
                onChange={e => setNewRequester(e.target.value)}
                placeholder="ระบุชื่อผู้รับผิดชอบ..."
                className="rounded-xl bg-background h-10 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs sm:text-sm font-semibold text-muted-foreground mb-1.5 block">ระดับความสำคัญ</label>
              <select
                value={newPriority}
                onChange={e => setNewPriority(e.target.value)}
                className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ปกติ">ปกติ</option>
                <option value="ด่วน">ด่วน</option>
                <option value="ด่วนที่สุด">ด่วนที่สุด</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <Button 
                type="submit" 
                className="w-full rounded-xl h-10 font-semibold text-xs sm:text-sm gap-1.5 shadow-sm cursor-pointer"
              >
                <Save className="h-4 w-4" />
                [บันทึก/Save]
              </Button>
            </div>
          </form>

          {/* Glass Folder Cards Component — Built right near the Search Bar with Direct Google Drive Sync */}
          <div className="mb-6 p-4 md:p-6 rounded-3xl bg-card/70 border border-border/80 shadow-xs backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-sm font-bold uppercase tracking-wider text-foreground">
                    แฟ้มเอกสารกระจก 3D ข้างแถบค้นหา (Glass Folder Cards)
                  </span>
                  <span className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full font-semibold">
                    อัปโหลดแยกแฟ้มหรือรายไฟล์ตรงขึ้น Google Drive · ไม่รวม ZIP
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                  คลิกเปิดแฟ้มกระจก 3D แล้วเลือกไฟล์เพื่อค้นหาหรือกดอัปโหลดรายไฟล์ตรงไปยัง <code className="px-1 py-0.5 rounded bg-muted font-mono text-xs">{DRIVE_ROOT_FOLDER_NAME}</code> ได้ทันที
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openDriveModal({ mode: 'full' })}
                  className="rounded-xl h-9 px-3.5 text-xs font-semibold border-primary/30 bg-primary/8 hover:bg-primary/15 text-primary gap-1.5 cursor-pointer"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  สำรองทุกแฟ้ม (WORK 1–9)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFolders(!showFolders)}
                  className="rounded-xl h-9 px-3.5 text-xs sm:text-sm font-medium border-border cursor-pointer hover:bg-muted"
                >
                  {showFolders ? 'ย่อแฟ้มเอกสาร' : 'แสดงแฟ้มเอกสาร 3D'}
                </Button>
              </div>
            </div>

            {showFolders && (
              <div className="space-y-4">
                <div className="overflow-x-auto pb-3 pt-2 -mx-2 px-2 scrollbar-hide">
                  <div className="flex flex-nowrap md:grid md:grid-cols-3 gap-6 min-w-[780px] md:min-w-0 justify-items-center items-start">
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
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={`ค้นหาใน ${activeWork.name}... (ระบุรหัส 5 หลัก เช่น 00101 หรือคลิกการ์ด)`}
                className="pl-9 rounded-xl h-9 text-xs bg-background"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" /> กรอง:
              </span>
              {['All', 'ด่วน', 'ปกติ'].map(p => (
                <button
                  key={p}
                  onClick={() => setFilterPriority(p)}
                  className={`px-2.5 py-1 text-xs rounded-lg transition-colors cursor-pointer ${
                    filterPriority === p ? 'bg-primary text-primary-foreground font-medium' : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p === 'All' ? 'ทั้งหมด' : p}
                </button>
              ))}
            </div>
          </div>

          {/* Table Preview ข้อมูลจำลอง (Mock Data) */}
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/60 text-xs text-muted-foreground uppercase tracking-wider border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-semibold">เลขที่เอกสาร</th>
                  <th className="px-4 py-3 font-semibold">ชื่อเรื่องเอกสาร</th>
                  <th className="px-4 py-3 font-semibold">หน่วยงาน / ผู้รับผิดชอบ</th>
                  <th className="px-4 py-3 font-semibold">วันเวลา</th>
                  <th className="px-4 py-3 font-semibold">ความสำคัญ</th>
                  <th className="px-4 py-3 font-semibold">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.length > 0 ? (
                  filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() =>
                        dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_WORK_WINDOW, {
                          workId: selectedWorkId,
                          docId: row.id,
                          source: 'work-table-row',
                        })
                      }
                      title={`คลิกเพื่อเปิดหน้าต่างปฏิบัติงาน WORK ${selectedWorkId} (${row.id})`}
                      className="hover:bg-muted/40 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary whitespace-nowrap">{row.id}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{row.title}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{row.requester}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{row.date}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          row.priority.includes('ด่วน') ? 'bg-red-500/10 text-red-600' : 'bg-muted text-muted-foreground'
                        }`}>
                          {row.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-sm text-muted-foreground">
                      ไม่พบรายการเอกสารใน {activeWork.name} ที่ตรงกับคำค้นหา
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer info */}
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 px-1">
            <span>แสดง {filteredRows.length} จาก {currentItems.length} รายการ</span>
            <span className="flex items-center gap-1.5">
              <RefreshCw className="h-3 w-3 animate-spin text-primary" /> ระบบสำรองข้อมูลจำลองอัตโนมัติ
            </span>
          </div>
        </div>

        {/* 4. Daily Collaboration Suite: 11-App Google Workspace Hub & Gemini AI Copilot */}
        <GoogleWorkspaceHubBento selectedWorkId={selectedWorkId} />
        <GeminiCopilotBento selectedWorkId={selectedWorkId} />

      </div>
    </section>
  );
}
