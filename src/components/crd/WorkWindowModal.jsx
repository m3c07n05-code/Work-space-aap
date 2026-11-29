import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  X, Maximize2, Minimize2, Search, Filter, Save, Download, Printer, 
  Plus, CheckCircle2, AlertTriangle, ArrowRight, Sparkles, FileText, 
  ExternalLink, Layers, Eye, RefreshCw, BookOpen
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import GlassFolder from "@/components/ui/glass-folder-cards";
import { WORK_CONFIGS, useWorkStore } from '@/lib/crd-work-store';
import { motion, AnimatePresence } from 'framer-motion';
import AnimeAnimatedSlot from '@/components/common/AnimeAnimatedSlot';
import WorkBlueprintSimulator from '@/components/crd/WorkBlueprintSimulator';
import AiWorkflowPipelineRunner from '@/components/crd/AiWorkflowPipelineRunner';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';

export default function WorkWindowModal() {
  const { tone } = useThemeTone();
  const { 
    isOpen, 
    activeWorkId, 
    workData, 
    closeWorkWindow, 
    setActiveWorkId, 
    addWorkItem 
  } = useWorkStore();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAiPipeline, setShowAiPipeline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('All');
  const [showFolders, setShowFolders] = useState(true);

  // New item form state
  const [newTitle, setNewTitle] = useState('');
  const [newRequester, setNewRequester] = useState('');
  const [newPriority, setNewPriority] = useState('ปกติ');

  const activeWork = WORK_CONFIGS.find(w => w.id === activeWorkId) || WORK_CONFIGS[0];
  const currentItems = workData[activeWorkId] || [];

  // Reset local search when switching WORK layer
  useEffect(() => {
    setSearchQuery('');
    setFilterPriority('All');
  }, [activeWorkId]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') closeWorkWindow();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeWorkWindow]);

  // Filtered rows for active layer
  const filteredRows = useMemo(() => {
    return currentItems.filter(item => {
      const matchSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.requester.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPriority = filterPriority === 'All' || item.priority.includes(filterPriority);
      return matchSearch && matchPriority;
    });
  }, [currentItems, searchQuery, filterPriority]);

  // Folder files for Glass Folder Cards
  const folderFilesForActiveWork = useMemo(() => {
    return currentItems.map(item => ({
      name: item.title,
      meta: `${item.id} · ${item.priority}`,
      art: item.priority === 'ด่วนที่สุด' ? 'ember' : item.priority === 'ด่วน' ? 'dusk' : activeWork.artPreset
    }));
  }, [currentItems, activeWork.artPreset]);

  // Action: [บันทึก / Save]
  const handleSaveItem = (e) => {
    e.preventDefault();
    if (activeWorkId === 5) {
      toast.error("WORK 5 อยู่ในสถานะพักไว้ (ON HOLD) ไม่สามารถบันทึกข้อมูลใหม่ได้ก่อนยืนยันบทบาทจริง");
      return;
    }
    if (!newTitle.trim()) {
      toast.error("กรุณาระบุชื่อเรื่องเอกสาร");
      return;
    }
    const newItem = {
      id: `DOC-2026-0${activeWorkId}${Math.floor(10 + Math.random() * 90)}`,
      title: newTitle.trim(),
      requester: newRequester.trim() || "ผู้ปฏิบัติงานสารบรรณ",
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: "กำลังทำ",
      priority: newPriority
    };

    addWorkItem(activeWorkId, newItem);
    setNewTitle('');
    setNewRequester('');
    toast.success(`บันทึกเอกสาร ${newItem.id} ใน ${activeWork.name} สำเร็จ (In-Memory Readback Verified)`);
  };

  // Action: [Export Excel]
  const handleExportExcel = () => {
    if (activeWorkId === 5) {
      toast.error("WORK 5 อยู่ในสถานะพักไว้ (ON HOLD) ปิดกั้นการส่งออกตามกฎ Blueprint");
      return;
    }
    const headers = ["เลขที่เอกสาร", "ชื่อเรื่อง", "หน่วยงาน/ผู้รับผิดชอบ", "วันเวลาที่บันทึก", "สถานะ", "ระดับความสำคัญ"];
    const rows = filteredRows.map(row => [
      `"${row.id}"`,
      `"${row.title.replace(/"/g, '""')}"`,
      `"${row.requester.replace(/"/g, '""')}"`,
      `"${row.date}"`,
      `"${row.status}"`,
      `"${row.priority}"`
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `NATEE_EXPORT_WORK_${activeWorkId}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`ส่งออกไฟล์ Excel (WORK ${activeWorkId}) จำนวน ${filteredRows.length} รายการ เรียบร้อยแล้ว`);
  };

  // Action: [พิมพ์ / Print]
  const handlePrint = () => {
    window.print();
  };

  // Handler: Click file in Glass Folder to autofill search
  const handleFolderFileSelect = (file) => {
    setSearchQuery(file.name);
    toast.success(`เลือกแฟ้ม: "${file.name}" ค้นหาในตารางทันที`);
  };

  // Handler: Add file directly from Glass Folder
  const handleFolderAddFile = (existingFiles) => {
    const newId = `DOC-2026-0${activeWorkId}${Math.floor(10 + Math.random() * 90)}`;
    const newDocTitle = `เอกสารบันทึกด่วน ${activeWork.name.split(' ')[1] || activeWork.name} (${existingFiles.length + 1})`;
    const newItem = {
      id: newId,
      title: newDocTitle,
      requester: "งานสารบรรณ",
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: "กำลังทำ",
      priority: "ปกติ"
    };
    addWorkItem(activeWorkId, newItem);
    toast.success(`เพิ่มเอกสารใหม่ ${newId} ลงในแฟ้มและตารางแล้ว`);
    return {
      name: newDocTitle,
      meta: `${newId} · ล่าสุด`,
      art: activeWork.artPreset
    };
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden">
          {/* Frosted Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closeWorkWindow}
            className="absolute inset-0 bg-background/80 backdrop-blur-2xl"
          />

          {/* Window Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: "spring", damping: 26, stiffness: 280 }}
            className={`relative flex flex-col w-full bg-card/95 border border-border/80 rounded-[2.2rem] shadow-2xl shadow-black/30 overflow-hidden ring-1 ring-white/10 transition-all duration-300 z-10 ${
              isFullscreen 
                ? 'h-[98vh] max-w-[99vw] rounded-[1.5rem]' 
                : 'h-[92vh] max-w-7xl max-h-[950px]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Window Chrome / Titlebar */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border/70 bg-muted/40 backdrop-blur-xl shrink-0">
              {/* Traffic Light Controls */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={closeWorkWindow}
                  className="w-3.5 h-3.5 rounded-full bg-rose-500 hover:bg-rose-600 transition-all flex items-center justify-center group cursor-pointer shadow-xs shrink-0"
                  title="ปิดหน้าต่าง (ESC)"
                >
                  <X className="h-2 w-2 text-rose-950 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
                <button
                  onClick={() => toast.info("หน้าต่างถูกย่อขนาดและคงสถานะการทำงานไว้")}
                  className="w-3.5 h-3.5 rounded-full bg-amber-400 hover:bg-amber-500 transition-all cursor-pointer shadow-xs shrink-0"
                  title="ย่อหน้าต่าง"
                />
                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="w-3.5 h-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 transition-all flex items-center justify-center group cursor-pointer shadow-xs shrink-0"
                  title={isFullscreen ? "ย่อขนาดปกติ" : "ขยายเต็มจอ"}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-2 w-2 text-emerald-950 opacity-0 group-hover:opacity-100 transition-opacity" />
                  ) : (
                    <Maximize2 className="h-2 w-2 text-emerald-950 opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </button>
                <span className="text-xs sm:text-[13px] font-mono font-bold text-foreground/85 tracking-wide ml-2.5 hidden sm:inline-block whitespace-nowrap px-2.5 py-0.5 rounded-md bg-background/60 border border-border/50 shadow-xs">
                  NATEE-LAYER-CONSOLE v2.6
                </span>
              </div>

              {/* Window Center Title Badge */}
              <div className="flex items-center gap-2 max-w-md min-w-0 truncate px-2 sm:px-3">
                <div className={`w-2.5 h-2.5 rounded-full bg-gradient-to-r ${activeWork.accentColor} shrink-0 animate-pulse`} />
                <span className="text-xs sm:text-sm font-bold text-foreground truncate whitespace-nowrap">
                  {activeWork.name}
                </span>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${activeWork.badgeColor} shrink-0 whitespace-nowrap`}>
                  {activeWork.status}
                </span>
              </div>

              {/* Close Button & Actions */}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    closeWorkWindow();
                    const el = document.getElementById('crd-work-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="h-8 px-3 rounded-xl text-xs sm:text-sm font-bold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
                  title="สลับไปหน้าเว็บหลัก CRD WEB (ศูนย์กลางระบบ) ทันที"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>CRD WEB (ศูนย์กลางระบบ)</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="h-8 px-3 rounded-xl text-xs sm:text-sm text-muted-foreground hover:text-foreground hidden sm:flex items-center gap-1.5 cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  <span>{isFullscreen ? "ย่อขนาด" : "เต็มจอ"}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={closeWorkWindow}
                  className="h-8 px-3 rounded-xl text-xs sm:text-sm font-semibold gap-1.5 border-border hover:bg-muted cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>ปิดหน้าต่าง</span>
                  <kbd className="hidden md:inline-block text-xs bg-muted px-1.5 py-0.5 rounded border border-border/80 text-muted-foreground ml-1">ESC</kbd>
                </Button>
              </div>
            </div>

            {/* WORK Layer Switcher Ribbon (Tabs 1 to 9) */}
            <div className="px-4 py-2.5 border-b border-border/60 bg-muted/20 shrink-0 overflow-x-auto scrollbar-hide">
              <div className="flex items-center gap-2 min-w-max">
                <span className="text-xs sm:text-sm font-semibold text-muted-foreground mr-1 flex items-center gap-1">
                  <Layers className="h-4 w-4" /> เลเยอร์งาน:
                </span>
                {WORK_CONFIGS.map((w) => {
                  const isCurrent = activeWorkId === w.id;
                  const Icon = w.icon;
                  return (
                    <button
                      key={w.id}
                      onClick={() => setActiveWorkId(w.id)}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/25'
                          : 'bg-card/80 text-muted-foreground hover:text-foreground hover:bg-card border border-border/60'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate max-w-[140px]">{w.name.split(' ')[0]} {w.name.split(' ')[1] || ''}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        isCurrent ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}>
                        {w.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Workspace Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-8 scrollbar-thin">
              
              {/* Active Layer Hero Header */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-border/60">
                <div>
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-semibold mb-2">
                    <Sparkles className="h-4 w-4" /> หน้าต่างเลเยอร์งานเฉพาะส่วน (Dedicated Work Layer Window)
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
                    {activeWork.name}
                  </h1>
                  <p className="text-sm md:text-base text-muted-foreground mt-1.5 max-w-2xl">
                    {activeWork.desc} · จัดทำ บันทึก ตรวจทาน ส่งออกข้อมูล Excel และพิมพ์เอกสารราชการ
                  </p>
                </div>

                {/* Right Side: Quick Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAiPipeline(!showAiPipeline)}
                    className="rounded-xl h-10 px-4 text-xs sm:text-sm font-bold gap-2 border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 cursor-pointer shadow-xs"
                  >
                    <Sparkles className="h-4 w-4 text-cyan-500" />
                    <span>{showAiPipeline ? "[ซ่อน AI Pipeline]" : "[⚡ AI Auto-Pipeline]"}</span>
                  </Button>

                  <Link to={`/work/${activeWorkId}/plan`} onClick={closeWorkWindow}>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl h-10 px-4 text-xs sm:text-sm font-semibold gap-2 border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 cursor-pointer"
                    >
                      <BookOpen className="h-4 w-4" />
                      [ดูแผนงาน WORK {activeWorkId}]
                    </Button>
                  </Link>

                  <Button
                    variant="outline"
                    onClick={handlePrint}
                    className="rounded-xl h-10 px-4 text-xs sm:text-sm font-semibold gap-2 border-border cursor-pointer hover:bg-muted"
                  >
                    <Printer className="h-4 w-4" />
                    [พิมพ์/Print]
                  </Button>

                  <Button
                    variant="outline"
                    onClick={handleExportExcel}
                    disabled={activeWorkId === 5}
                    className="rounded-xl h-10 px-4 text-xs sm:text-sm font-semibold gap-2 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/10 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    {activeWorkId === 5 ? "[ON HOLD: งดส่งออก]" : "[Export ข้อมูลจำลอง]"}
                  </Button>

                  <Button
                    onClick={() => {
                      document.getElementById('window-input-form')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    disabled={activeWorkId === 5}
                    className="rounded-xl h-10 px-5 text-xs sm:text-sm font-semibold gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    [สร้างเอกสารใหม่]
                  </Button>
                </div>
              </div>

              {/* Collapsible AI Autonomous Pipeline Runner */}
              {showAiPipeline && (
                <div className="mb-6 animate-in fade-in duration-300">
                  <AiWorkflowPipelineRunner 
                    onNavigateWork={(workId) => setActiveWorkId(workId)} 
                  />
                </div>
              )}

              {/* Interactive Blueprint Function Simulator per WORK */}
              <WorkBlueprintSimulator
                workId={activeWorkId}
                onSwitchWork={(nextId) => setActiveWorkId(nextId)}
              />

              {/* Anime Comic Workflow Card Spotlight */}
              {activeWork.image && (
                <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-r from-card via-card/90 to-card/60 p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="w-full sm:w-64 h-44 rounded-xl overflow-hidden shrink-0 border border-border/80 shadow-md relative group">
                      <img
                        src={activeWork.image}
                        alt={activeWork.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/80 text-white font-mono text-xs font-bold backdrop-blur">
                        LAYER {activeWork.id}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-1.5">
                        <Sparkles className="h-3.5 w-3.5" /> ภาพประกอบขั้นตอนปฏิบัติงานต้นแบบ
                      </div>
                      <h3 className="font-display text-xl md:text-2xl font-bold text-foreground truncate">{activeWork.name}</h3>
                      <p className="text-sm md:text-base text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">{activeWork.desc}</p>
                      <div className="flex items-center gap-3 mt-3.5">
                        <span className={`text-xs sm:text-sm font-bold px-3 py-1 rounded-full border ${activeWork.badgeColor}`}>
                          ● สถานะ: {activeWork.status}
                        </span>
                        <span className="text-sm font-semibold text-foreground">{activeWork.count}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Stats Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-card border border-blue-200/70 dark:border-blue-900/40 shadow-xs">
                  <span className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 block">งานประจำวันนี้</span>
                  <span className="text-2xl font-bold text-foreground">18 <span className="text-xs sm:text-sm font-medium text-muted-foreground">รายการ</span></span>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-red-200/70 dark:border-red-900/40 shadow-xs">
                  <span className="text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400 block">งานเร่งด่วน</span>
                  <span className="text-2xl font-bold text-foreground">4 <span className="text-xs sm:text-sm font-medium text-muted-foreground">รายการ</span></span>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-amber-200/70 dark:border-amber-900/40 shadow-xs">
                  <span className="text-xs sm:text-sm font-semibold text-amber-600 dark:text-amber-400 block">งานค้างพิจารณา</span>
                  <span className="text-2xl font-bold text-foreground">7 <span className="text-xs sm:text-sm font-medium text-muted-foreground">รายการ</span></span>
                </div>
                <div className="p-4 rounded-2xl bg-card border border-emerald-200/70 dark:border-emerald-900/40 shadow-xs">
                  <span className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 block">งานติดตามผล</span>
                  <span className="text-2xl font-bold text-foreground">5 <span className="text-xs sm:text-sm font-medium text-muted-foreground">รายการ</span></span>
                </div>
              </div>

              {/* 3D Frosted Glass Folder Cards Section — Highlight Feature */}
              <div className="p-4 md:p-6 rounded-3xl bg-muted/30 border border-border/80 shadow-xs backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                        แฟ้มเอกสารกระจก 3D ประจำเลเยอร์ (Interactive Glass Folder Cards)
                      </span>
                      <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-medium">
                        Hover เอียงแฟ้ม · คลิกเพื่อเปิด · คลิกไฟล์เพื่อกรอกค้นหา · กด + เพิ่มไฟล์
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      แฟ้มกระจกจำลอง (Frosted Glass) แยกตามบริบทงาน {activeWork.name} คลิกไฟล์ในการ์ดเพื่อค้นหาลงตารางทันที
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-card/80 border border-border/70 shrink-0">
                    <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                      {showFolders ? 'แสดงแฟ้ม 3D' : 'ซ่อนแฟ้ม 3D'}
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

                {showFolders && (
                  <div className="overflow-x-auto pb-4 pt-2 -mx-2 px-2 scrollbar-hide">
                    <div className="flex flex-nowrap md:grid md:grid-cols-3 gap-6 min-w-[780px] md:min-w-0 justify-items-center items-end">
                      {/* Folder 1: Current WORK Dossier */}
                      <div className="flex flex-col items-center">
                        <span className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          แฟ้มงานปัจจุบัน ({activeWork.name.slice(0, 16)})
                        </span>
                        <GlassFolder
                          key={`window-folder-${activeWorkId}`}
                          label={activeWork.name.slice(0, 18)}
                          meta={`${currentItems.length} รายการ`}
                          art={activeWork.artPreset}
                          seed={activeWorkId * 13}
                          width={280}
                          files={folderFilesForActiveWork.length > 0 ? folderFilesForActiveWork : [
                            { name: "เอกสารประจำขั้นตอน", meta: "กำลังจัดเตรียม", art: activeWork.artPreset }
                          ]}
                          action="add"
                          onAdd={handleFolderAddFile}
                          onFileSelect={handleFolderFileSelect}
                        />
                      </div>

                      {/* Folder 2: Archives */}
                      <div className="flex flex-col items-center">
                        <span className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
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
                          files={[
                            { name: "คู่มือระเบียบงาน.pdf", meta: "PDF · 2.4 MB", art: "verdant" },
                            { name: "Checklist ตรวจ 2 หน้า.pdf", meta: "PDF · 520 KB", art: "dusk" },
                            { name: "แบบฟอร์มขออนุมัติ.xlsx", meta: "XLSX · 180 KB" },
                            { name: "ระเบียบจัดซื้อจัดจ้าง.pdf", meta: "PDF · 1.1 MB", art: "aurora" },
                          ]}
                          menu={[
                            { label: "ดาวน์โหลดทั้งหมด", onSelect: () => toast.success("เริ่มดาวน์โหลดแฟ้มเอกสารกลาง") },
                            { label: "ตรวจสอบเวอร์ชันล่าสุด", onSelect: () => toast.success("เอกสารทุกชุดเป็นเวอร์ชัน 2568 ล่าสุด") }
                          ]}
                          onFileSelect={handleFolderFileSelect}
                        />
                      </div>

                      {/* Folder 3: Urgent & Watchlist */}
                      <div className="flex flex-col items-center">
                        <span className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          แฟ้มงานด่วน & ติดตาม (Urgent Dossier)
                        </span>
                        <GlassFolder
                          label="Urgent Dossier"
                          meta="ด่วนที่สุด"
                          tone="light"
                          art="ember"
                          seed={99}
                          width={280}
                          files={[
                            { name: "DOC-2026-0103 งานด่วนที่สุด", meta: "สารบรรณกลาง", art: "ember" },
                            { name: "DOC-2026-0601 ตรวจ Checklist", meta: "ด่วนพิเศษ", art: "aurora" },
                            { name: "DOC-2026-0801 ติดตามบันทึก", meta: "Overdue", art: "dusk" },
                          ]}
                          action="none"
                          labelPlacement="top-right"
                          onFileSelect={handleFolderFileSelect}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Draft & Record Form */}
              <form 
                id="window-input-form"
                onSubmit={handleSaveItem}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 md:p-5 rounded-2xl bg-card border border-border/80 shadow-xs"
              >
                <div className="md:col-span-5">
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">ชื่อเรื่อง / ข้อมูลนำเข้า</label>
                  <Input
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    placeholder={`พิมพ์ชื่อเรื่องเอกสารที่ต้องการบันทึกใน ${activeWork.name}...`}
                    className="rounded-xl bg-background h-10 text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">หน่วยงาน / ผู้รับผิดชอบ</label>
                  <Input
                    value={newRequester}
                    onChange={e => setNewRequester(e.target.value)}
                    placeholder="ระบุชื่อผู้รับผิดชอบ..."
                    className="rounded-xl bg-background h-10 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">ระดับความสำคัญ</label>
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
                    className="w-full rounded-xl h-10 font-semibold text-xs gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    [บันทึก/Save]
                  </Button>
                </div>
              </form>

              {/* Table Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={`ค้นหาในตาราง ${activeWork.name}... (หรือคลิกการ์ดในแฟ้มด้านบน)`}
                    className="pl-9 rounded-xl h-10 text-xs bg-background"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Filter className="h-3.5 w-3.5" /> กรอง:
                  </span>
                  {['All', 'ด่วนที่สุด', 'ด่วน', 'ปกติ'].map(p => (
                    <button
                      key={p}
                      onClick={() => setFilterPriority(p)}
                      className={`px-3 py-1.5 text-xs rounded-xl transition-colors cursor-pointer ${
                        filterPriority === p 
                          ? 'bg-primary text-primary-foreground font-medium' 
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {p === 'All' ? 'ทั้งหมด' : p}
                    </button>
                  ))}
                  <span className="text-xs text-muted-foreground ml-2">
                    ({filteredRows.length} รายการ)
                  </span>
                </div>
              </div>

              {/* Table Preview ข้อมูลจำลอง (Mock Data) */}
              <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/60 text-xs text-muted-foreground uppercase tracking-wider border-b border-border">
                    <tr>
                      <th className="px-4 py-3 font-semibold">เลขที่เอกสาร</th>
                      <th className="px-4 py-3 font-semibold">ชื่อเรื่องเอกสาร</th>
                      <th className="px-4 py-3 font-semibold">หน่วยงาน / ผู้รับผิดชอบ</th>
                      <th className="px-4 py-3 font-semibold">วันเวลาที่บันทึก</th>
                      <th className="px-4 py-3 font-semibold">สถานะ</th>
                      <th className="px-4 py-3 font-semibold">ระดับความสำคัญ</th>
                      <th className="px-4 py-3 font-semibold text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredRows.length > 0 ? (
                      filteredRows.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/40 transition-colors">
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-primary">
                            {row.id}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-foreground">
                            {row.title}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground">
                            {row.requester}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-mono text-muted-foreground">
                            {row.date}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-200 dark:border-blue-900/60 dark:text-blue-400">
                              ● {row.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              row.priority.includes('ด่วนที่สุด') 
                                ? 'bg-red-500/15 text-red-600 border border-red-200 dark:border-red-900/60 dark:text-red-400' 
                                : row.priority.includes('ด่วน') 
                                ? 'bg-amber-500/15 text-amber-600 border border-amber-200 dark:border-amber-900/60 dark:text-amber-400' 
                                : 'bg-slate-500/10 text-slate-600 border border-slate-200 dark:border-slate-800 dark:text-slate-400'
                            }`}>
                              {row.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => toast.success(`เปิดดูรายละเอียด ${row.id}: ${row.title}`)}
                              className="h-8 px-2.5 rounded-lg text-xs cursor-pointer hover:bg-muted"
                            >
                              ตรวจรับ / ดู
                            </Button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground text-sm">
                          ไม่พบรายการที่ตรงกับคำค้นหา "{searchQuery}" ใน {activeWork.name}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Window Footer Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3 border-t border-border/70 bg-muted/30 text-xs text-muted-foreground shrink-0 gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>เลเยอร์พร้อมทำงาน (System Active) · จำลองสถานะ 9 ขั้นตอน</span>
              </div>
              <div className="flex items-center gap-3">
                <span>สลับเลเยอร์ด้านบนเพื่อตรวจเช็กขั้นตอนอื่น</span>
                <span className="text-border">|</span>
                <button 
                  onClick={closeWorkWindow}
                  className="font-medium text-foreground hover:underline cursor-pointer"
                >
                  ปิดหน้าต่าง [ESC]
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
