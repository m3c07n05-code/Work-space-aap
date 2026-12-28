import React, { useState, useMemo, useEffect } from 'react';
import { focusBoardElement } from '@/lib/board-tabs';
import { Link } from 'react-router-dom';
import {
  X,
  Search,
  Save,
  Download,
  Printer,
  CheckCircle2,
  Info,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import GlassFolder from '@/components/ui/glass-folder-cards';
import { WORK_CONFIGS, useWorkStore } from '@/lib/crd-work-store';
import { motion, AnimatePresence } from 'framer-motion';

const MODAL_STEPS = [
  { key: 'round', label: '1. รอบงาน' },
  { key: 'verify', label: '2. ตรวจข้อมูล' },
  { key: 'check', label: '3. เช็กช่อง' },
  { key: 'export', label: '4. ส่งออก' },
];

export default function WorkWindowModal() {
  const {
    isOpen,
    activeWorkId,
    workData,
    closeWorkWindow,
    setActiveWorkId,
    addWorkItem,
  } = useWorkStore();

  const [activeStep, setActiveStep] = useState('round');
  const [showOriginInfo, setShowOriginInfo] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('All');

  const [newTitle, setNewTitle] = useState('');
  const [newRequester, setNewRequester] = useState('');
  const [newPriority, setNewPriority] = useState('ปกติ');

  const activeWork = WORK_CONFIGS.find((w) => w.id === activeWorkId) || WORK_CONFIGS[0];
  const currentItems = workData[activeWorkId] || [];
  const isWork5Hold = activeWorkId === 5;

  useEffect(() => {
    setSearchQuery('');
    setFilterPriority('All');
    setShowOriginInfo(false);
  }, [activeWorkId]);

  useEffect(() => {
    if (isOpen) {
      setActiveStep('round');
      setShowOriginInfo(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') closeWorkWindow();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeWorkWindow]);

  const filteredRows = useMemo(() => {
    return currentItems.filter((item) => {
      const matchSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.requester.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPriority =
        filterPriority === 'All' || item.priority.includes(filterPriority);
      return matchSearch && matchPriority;
    });
  }, [currentItems, searchQuery, filterPriority]);

  const folderFilesForActiveWork = useMemo(() => {
    return currentItems.map((item) => ({
      name: item.title,
      meta: `${item.id} · ${item.priority}`,
      art:
        item.priority === 'ด่วนที่สุด'
          ? 'ember'
          : item.priority === 'ด่วน'
          ? 'dusk'
          : activeWork.artPreset,
    }));
  }, [currentItems, activeWork.artPreset]);

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (isWork5Hold) {
      toast.info('WORK 5 พักชั่วคราว');
      return;
    }
    if (!newTitle.trim()) {
      toast.error('กรุณาระบุชื่อเรื่อง');
      return;
    }
    const newItem = {
      id: `DOC-2026-0${activeWorkId}${Math.floor(10 + Math.random() * 90)}`,
      title: newTitle.trim(),
      requester: newRequester.trim() || 'งานสารบรรณ',
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: 'กำลังทำ',
      priority: newPriority,
    };

    addWorkItem(activeWorkId, newItem);
    setNewTitle('');
    setNewRequester('');
    setActiveStep('verify');
    toast.success(`บันทึก ${newItem.id} สำเร็จ`);
  };

  const handleExportExcel = () => {
    if (isWork5Hold) {
      toast.info('WORK 5 พักชั่วคราว');
      return;
    }
    const headers = ['เลขที่เอกสาร', 'ชื่อเรื่อง', 'ผู้รับผิดชอบ', 'วันเวลา', 'สถานะ', 'ความสำคัญ'];
    const rows = filteredRows.map((row) => [
      `"${row.id}"`,
      `"${row.title.replace(/"/g, '""')}"`,
      `"${row.requester.replace(/"/g, '""')}"`,
      `"${row.date}"`,
      `"${row.status}"`,
      `"${row.priority}"`,
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `NATEE_EXPORT_WORK_${activeWorkId}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`ส่งออก CSV (${filteredRows.length} รายการ)`);
  };

  const handlePrint = () => {
    if (activeWorkId === 4) {
      toast.info('WORK 4 ล็อก NO_AUTO_PRINT · ใช้พรีวิว A6');
      closeWorkWindow();
      focusBoardElement('work4-a6-preview-panel');
      return;
    }
    if (activeWorkId === 9) {
      toast.info('WORK 9 ล็อก NO_AUTO_PRINT · เปิด /work/9');
      return;
    }
    window.print();
  };

  const handleFolderFileSelect = (file) => {
    setSearchQuery(file.name);
    setActiveStep('verify');
    toast.success(`กรองหา: "${file.name}"`);
  };

  const handleFolderAddFile = (existingFiles) => {
    const newId = `DOC-2026-0${activeWorkId}${Math.floor(10 + Math.random() * 90)}`;
    const newDocTitle = `เอกสาร ${activeWorkId} (${existingFiles.length + 1})`;
    const newItem = {
      id: newId,
      title: newDocTitle,
      requester: 'งานสารบรรณ',
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      status: 'กำลังทำ',
      priority: 'ปกติ',
    };
    addWorkItem(activeWorkId, newItem);
    toast.success(`เพิ่ม ${newId} แล้ว`);
    return {
      name: newDocTitle,
      meta: `${newId}`,
      art: activeWork.artPreset,
    };
  };

  const currentStepIdx = MODAL_STEPS.findIndex((s) => s.key === activeStep);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="work-window-modal-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.14 } }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden"
        >
          <div
            onClick={closeWorkWindow}
            className="absolute inset-0 bg-slate-900/35 backdrop-blur-md"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`หน้าต่างปฏิบัติงาน ${activeWork.name}`}
            data-work-window-modal
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex flex-col w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] rounded-3xl bg-white/94 dark:bg-slate-900/94 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_24px_64px_rgba(15,23,42,0.2)] overflow-hidden"
          >
            {/* ZONE 1: Single-line Title + Concise Status Pill + Discreet [ⓘ ที่มา] Toggle */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-border/70 bg-slate-50/75 dark:bg-slate-800/50 flex items-center justify-between gap-2 shrink-0 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-mono text-[11px] font-bold shrink-0 tabular-nums">
                  W{activeWork.id}
                </span>
                <h2 className="font-display font-bold text-sm sm:text-base text-foreground truncate">
                  {activeWork.name}
                </h2>
                <span
                  className={`hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${activeWork.badgeColor}`}
                >
                  {isWork5Hold ? 'รอเชื่อม' : activeWork.status}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-modal-origin-toggle
                  onClick={() => setShowOriginInfo((v) => !v)}
                  aria-expanded={showOriginInfo}
                  className="h-8 px-2.5 rounded-full border border-border/80 bg-white/80 dark:bg-slate-800/80 text-[11px] font-semibold text-foreground inline-flex items-center gap-1 cursor-pointer hover:border-indigo-400"
                >
                  <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                  <span>ที่มา</span>
                </button>
                <button
                  type="button"
                  onClick={closeWorkWindow}
                  aria-label="ปิดหน้าต่าง"
                  className="w-8 h-8 rounded-full border border-border/80 bg-white/80 dark:bg-slate-800/80 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {showOriginInfo && (
              <div
                data-modal-origin-drawer
                className="px-4 sm:px-5 py-2.5 bg-indigo-50/70 dark:bg-indigo-950/40 border-b border-indigo-200/70 dark:border-indigo-800/50 text-xs text-foreground flex flex-wrap items-center justify-between gap-2 shrink-0"
              >
                <span className="font-mono text-[11px] text-muted-foreground">
                  {activeWork.processFlow}
                </span>
                <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-300 tabular-nums">
                  {activeWork.count}
                </span>
              </div>
            )}

            {/* ZONE 2: Compact 4-Step Segmented Pill Bar */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-border/60 bg-muted/25 shrink-0">
              <div
                role="tablist"
                aria-label="ขั้นตอนการทำงาน"
                className="crd-waterdrop-track crd-waterdrop-track-fill"
              >
                {MODAL_STEPS.map((step) => {
                  const active = activeStep === step.key;
                  return (
                    <button
                      key={step.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-modal-step={step.key}
                      onClick={() => setActiveStep(step.key)}
                      className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                    >
                      {step.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ZONE 3: Active Step Canvas ONLY */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 min-h-0">
              {activeStep === 'round' && (
                <div data-modal-pane="round" className="space-y-4">
                  <div className="crd-waterdrop-track crd-waterdrop-track-fill" role="group" aria-label="เลือกขั้นตอนย่อย">
                    {WORK_CONFIGS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        aria-pressed={activeWorkId === w.id}
                        onClick={() => setActiveWorkId(w.id)}
                        className="crd-waterdrop-pill crd-waterdrop-pill-sm font-mono tabular-nums"
                      >
                        W{w.id}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSaveItem}
                    className="rounded-2xl border border-border bg-muted/30 p-3.5 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Input
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder={`ชื่อเรื่องใหม่ (W${activeWorkId})...`}
                        className="rounded-xl bg-background h-9 text-xs"
                      />
                      <Input
                        value={newRequester}
                        onChange={(e) => setNewRequester(e.target.value)}
                        placeholder="ผู้รับผิดชอบ..."
                        className="rounded-xl bg-background h-9 text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={newPriority}
                        onChange={(e) => setNewPriority(e.target.value)}
                        className="h-9 rounded-xl bg-background border border-border px-3 text-xs cursor-pointer"
                      >
                        <option value="ปกติ">ปกติ</option>
                        <option value="ด่วน">ด่วน</option>
                        <option value="ด่วนที่สุด">ด่วนที่สุด</option>
                      </select>

                      <Button
                        type="submit"
                        disabled={isWork5Hold}
                        className="rounded-full h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{isWork5Hold ? 'รอเชื่อม' : 'เพิ่มรายการ'}</span>
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {activeStep === 'verify' && (
                <div data-modal-pane="verify" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ค้นหาเลขที่ / เรื่อง..."
                        className="pl-8 rounded-xl h-9 text-xs bg-background"
                      />
                    </div>
                    <div className="crd-waterdrop-track crd-waterdrop-track-fill sm:w-fit text-[11px]" role="group" aria-label="กรองความสำคัญ">
                      {['All', 'ด่วนที่สุด', 'ด่วน', 'ปกติ'].map((p) => (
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

                  <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-muted/60 text-[11px] text-muted-foreground border-b border-border">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">เลขที่</th>
                          <th className="px-3 py-2.5 font-semibold">ชื่อเรื่อง</th>
                          <th className="px-3 py-2.5 font-semibold">สถานะ</th>
                          <th className="px-3 py-2.5 font-semibold text-right">ความสำคัญ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredRows.length > 0 ? (
                          filteredRows.map((row) => (
                            <tr key={row.id} className="hover:bg-muted/35">
                              <td className="px-3 py-2.5 font-mono text-primary whitespace-nowrap tabular-nums">
                                {row.id}
                              </td>
                              <td className="px-3 py-2.5 font-medium text-foreground">
                                {row.title}
                              </td>
                              <td className="px-3 py-2.5 text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {row.status}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-right whitespace-nowrap font-semibold">
                                {row.priority}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">
                              ไม่พบรายการ
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeStep === 'check' && (
                <div data-modal-pane="check" className="space-y-3">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-5 py-2">
                    <GlassFolder
                      key={`window-folder-${activeWorkId}`}
                      label={`WORK ${activeWork.id}`}
                      meta={`${currentItems.length} รายการ`}
                      art={activeWork.artPreset}
                      seed={activeWorkId * 13}
                      width={240}
                      files={
                        folderFilesForActiveWork.length > 0
                          ? folderFilesForActiveWork
                          : [{ name: 'พร้อมจัดเตรียม', meta: 'ว่าง', art: activeWork.artPreset }]
                      }
                      action="add"
                      onAdd={handleFolderAddFile}
                      onFileSelect={handleFolderFileSelect}
                    />
                  </div>
                </div>
              )}

              {activeStep === 'export' && (
                <div data-modal-pane="export" className="space-y-3">
                  <div className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold text-foreground">ส่งออกข้อมูลจำลอง</div>
                      <div className="font-mono text-muted-foreground tabular-nums">
                        {filteredRows.length} รายการ · Paper = 0
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleExportExcel}
                        disabled={isWork5Hold}
                        className="rounded-full h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{isWork5Hold ? 'รอเชื่อม' : 'ส่งออก CSV'}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={handlePrint}
                        className="rounded-full h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>{activeWorkId === 4 ? 'พรีวิว A6' : 'พิมพ์'}</span>
                      </Button>

                      <Link to={`/work/${activeWorkId}/plan`} onClick={closeWorkWindow}>
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-full h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                          <span>ดูแผนงาน</span>
                        </Button>
                      </Link>

                      {activeWorkId === 9 && (
                        <Link to="/work/9" onClick={closeWorkWindow}>
                          <Button
                            type="button"
                            variant="outline"
                            className="rounded-full h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer border-indigo-300 text-indigo-700"
                          >
                            <Printer className="h-3.5 w-3.5 text-indigo-600" />
                            <span>เปิด WORK 9 (/work/9)</span>
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>

                  {isWork5Hold && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                      <Lock className="h-3.5 w-3.5" />
                      <span>WORK 5 รอยืนยันสิทธิ์</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ZONE 4: Sticky Minimal Action Footer */}
            <div className="px-4 sm:px-5 py-3 border-t border-border/70 bg-muted/25 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentStepIdx <= 0}
                  onClick={() => setActiveStep(MODAL_STEPS[Math.max(0, currentStepIdx - 1)].key)}
                  className="h-8 px-3 rounded-full border border-border bg-card text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>ก่อนหน้า</span>
                </button>
                <button
                  type="button"
                  disabled={currentStepIdx >= MODAL_STEPS.length - 1}
                  onClick={() =>
                    setActiveStep(
                      MODAL_STEPS[Math.min(MODAL_STEPS.length - 1, currentStepIdx + 1)].key
                    )
                  }
                  className="h-8 px-3 rounded-full border border-border bg-card text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <span>ถัดไป</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={closeWorkWindow}
                className="h-8 px-4 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                ปิด
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
