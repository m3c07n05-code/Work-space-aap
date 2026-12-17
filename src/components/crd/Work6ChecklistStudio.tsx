import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  HelpCircle,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  MAX_PDF_UPLOAD_BYTES,
  WORK6_OFFICIAL_FORM_TITLE,
  WORK6_PROFESSION_OPTIONS,
  WORK6_SECTION_META,
  WORK6_STEPS,
  ZERO_PII_LOCAL_ONLY,
  buildMinimalSyntheticPdfBytes,
  computeWork6ChecklistSummary,
  createInitialWork6ItemStates,
  createSyntheticDemoPdfPages,
  cycleWork6ItemStatus,
  formatPdfBytesSize,
  getVisibleWork6ChecklistItems,
  parseFirstPageNumber,
  runLocalKeywordAutoMatch,
  type Work6ChecklistItemDef,
  type Work6ChecklistItemState,
  type Work6ChecklistSectionId,
  type Work6ItemStatus,
  type Work6PdfPageText,
  type Work6ProfessionGroup,
  type Work6RequestType,
} from '@/lib/work6-checklist';
import {
  OtpInput,
  type OtpInputHandle,
  type OtpStatus,
} from '@/components/ui/otp-input';

interface LoadedLocalPdfFile {
  id: string;
  name: string;
  sizeBytes: number;
  pageCount: number;
  pdfDoc: PDFDocumentProxy | null;
  pageTexts: Work6PdfPageText[];
}

interface GlobalPdfPagePointer {
  globalPage: number;
  fileId: string;
  fileName: string;
  localPage: number;
  pdfDoc: PDFDocumentProxy | null;
  extractedText: string;
}

const STATUS_BADGE_MAP: Record<
  Work6ItemStatus,
  {
    label: string;
    pillClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  found: {
    label: 'พบ',
    pillClass: 'crd-badge-verified',
    icon: CheckCircle2,
  },
  missing: {
    label: 'ไม่พบ',
    pillClass: 'crd-badge-fail',
    icon: AlertCircle,
  },
  uncertain: {
    label: 'ไม่แน่ใจ',
    pillClass: 'crd-badge-pending',
    icon: HelpCircle,
  },
};

function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function Work6ChecklistStudio(): React.ReactElement {
  // Local-only form state (NEVER persisted to server or cloud)
  const [applicantName, setApplicantName] = useState('');
  const [memberId5, setMemberId5] = useState('');
  const [memberIdStatus, setMemberIdStatus] = useState<OtpStatus>('idle');
  const [requestNumber, setRequestNumber] = useState('');
  const [requestType, setRequestType] = useState<Work6RequestType>('deferral');
  const [checkedDate, setCheckedDate] = useState<string>(getTodayIsoLocal);
  const [officerNotes, setOfficerNotes] = useState('');
  const [activeStep, setActiveStep] = useState<number>(1);
  const memberIdOtpRef = useRef<OtpInputHandle | null>(null);

  // Smart checklist selectors
  const [profession, setProfession] = useState<Work6ProfessionGroup>('salaried');
  const [hasGuarantor, setHasGuarantor] = useState<boolean>(true);
  const [itemStates, setItemStates] = useState<Record<string, Work6ChecklistItemState>>(() =>
    createInitialWork6ItemStates()
  );

  // Mobile 2-tab switcher (รายการ Checklist | ดูหน้า PDF)
  const [mobilePane, setMobilePane] = useState<'checklist' | 'pdf'>('checklist');

  // Local browser memory PDF state
  const [loadedFiles, setLoadedFiles] = useState<LoadedLocalPdfFile[]>([]);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [autoMatchedBanner, setAutoMatchedBanner] = useState<string | null>(null);
  const [aiAdvisory, setAiAdvisory] = useState<string | null>(null);

  // PDF viewer controls
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [isViewerFullscreen, setIsViewerFullscreen] = useState<boolean>(false);
  const [pdfRenderError, setPdfRenderError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewerContainerRef = useRef<HTMLDivElement | null>(null);
  const loadedFilesRef = useRef<LoadedLocalPdfFile[]>([]);

  useEffect(() => {
    loadedFilesRef.current = loadedFiles;
  }, [loadedFiles]);

  useEffect(() => {
    return () => {
      for (const f of loadedFilesRef.current) {
        try {
          void f.pdfDoc?.cleanup(false);
        } catch {
          // Ignore PDF cleanup errors
        }
      }
    };
  }, []);

  const visibleItems = useMemo(
    () => getVisibleWork6ChecklistItems(profession, hasGuarantor),
    [profession, hasGuarantor]
  );

  const sectionBuckets = useMemo(() => {
    const groups: Record<Work6ChecklistSectionId, Work6ChecklistItemDef[]> = {
      section1: [],
      section2: [],
      section3: [],
    };
    for (const item of visibleItems) {
      groups[item.section].push(item);
    }
    return groups;
  }, [visibleItems]);

  const summary = useMemo(
    () => computeWork6ChecklistSummary(visibleItems, itemStates),
    [visibleItems, itemStates]
  );

  const flattenedPages = useMemo<GlobalPdfPagePointer[]>(() => {
    const list: GlobalPdfPagePointer[] = [];
    let cursor = 1;
    for (const file of loadedFiles) {
      for (let i = 0; i < file.pageCount; i += 1) {
        const textObj = file.pageTexts[i];
        list.push({
          globalPage: cursor,
          fileId: file.id,
          fileName: file.name,
          localPage: i + 1,
          pdfDoc: file.pdfDoc,
          extractedText: textObj?.text ?? '',
        });
        cursor += 1;
      }
    }
    return list;
  }, [loadedFiles]);

  const totalPages = flattenedPages.length;
  const safeCurrentPage = totalPages > 0 ? Math.min(Math.max(1, currentPage), totalPages) : 1;
  const activePagePointer = totalPages > 0 ? flattenedPages[safeCurrentPage - 1] ?? null : null;

  const normalizedPagesForMatch = useMemo<Work6PdfPageText[]>(
    () =>
      flattenedPages.map((p) => ({
        pageNumber: p.globalPage,
        fileName: p.fileName,
        text: p.extractedText,
      })),
    [flattenedPages]
  );

  // Dynamic active progress step indicator
  useEffect(() => {
    if (totalPages === 0) {
      setActiveStep(1);
    } else if (summary.foundCount === 0 && summary.uncertainCount === 0) {
      setActiveStep(2);
    } else if (!summary.isComplete) {
      setActiveStep(2);
    } else {
      setActiveStep(3);
    }
  }, [totalPages, summary.foundCount, summary.uncertainCount, summary.isComplete]);

  // Render active PDF page onto local <canvas> via pdfjs-dist
  useEffect(() => {
    const canvas = canvasRef.current;
    const pointer = activePagePointer;
    if (!canvas || !pointer || !pointer.pdfDoc) {
      setPdfRenderError(null);
      return;
    }

    let cancelled = false;
    let renderTask: { cancel?: () => void; promise: Promise<void> } | null = null;

    const renderPage = async () => {
      try {
        setPdfRenderError(null);
        const page = await pointer.pdfDoc!.getPage(pointer.localPage);
        if (cancelled) return;

        const baseScale = zoomPercent / 100;
        const containerWidth = viewerContainerRef.current?.clientWidth || 440;
        const rawViewport = page.getViewport({ scale: 1, rotation: rotationDeg });
        const fitScale = Math.max(0.55, Math.min(1.65, (containerWidth - 28) / rawViewport.width));
        const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
        const viewport = page.getViewport({
          scale: fitScale * baseScale * dpr,
          rotation: rotationDeg,
        });

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        renderTask = page.render({
          canvas,
          viewport,
        }) as unknown as { cancel?: () => void; promise: Promise<void> };

        await renderTask.promise;
      } catch (err: unknown) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : '';
        if (!msg.toLowerCase().includes('cancelled')) {
          setPdfRenderError('ไม่สามารถเรนเดอร์ภาพหน้า PDF ได้ — สามารถตรวจสอบจากข้อความที่ดึงได้ด้านล่าง');
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel?.();
      } catch {
        // Ignore cancellation exception
      }
    };
  }, [activePagePointer, zoomPercent, rotationDeg, mobilePane, isViewerFullscreen]);

  const loadPdfDocumentLocally = useCallback(async (bytes: Uint8Array) => {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    // Clone bytes before passing to PDF.js worker so source buffer is never detached unexpectedly
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes) });
    return loadingTask.promise;
  }, []);

  const handleFilesSelected = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      setUploadError(null);
      setAutoMatchedBanner(null);
      setAiAdvisory(null);
      setIsLoadingPdf(true);

      const added: LoadedLocalPdfFile[] = [];
      try {
        for (const file of Array.from(fileList)) {
          const isPdfMime =
            file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
          if (!isPdfMime) {
            setUploadError(`ไฟล์ "${file.name}" ไม่ใช่ PDF กรุณาเลือกเฉพาะไฟล์ .pdf`);
            continue;
          }
          if (file.size > MAX_PDF_UPLOAD_BYTES) {
            setUploadError(
              `ไฟล์ "${file.name}" มีขนาดเกิน 50 MB (${formatPdfBytesSize(file.size)})`
            );
            continue;
          }

          const arrayBuf = await file.arrayBuffer();
          const uint8 = new Uint8Array(arrayBuf);
          const pdfDoc = await loadPdfDocumentLocally(uint8);
          const pageTexts: Work6PdfPageText[] = [];

          for (let pageIdx = 1; pageIdx <= pdfDoc.numPages; pageIdx += 1) {
            const page = await pdfDoc.getPage(pageIdx);
            const content = await page.getTextContent();
            const textStr = content.items
              .map((it) => ('str' in it && typeof it.str === 'string' ? it.str : ''))
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            pageTexts.push({
              pageNumber: pageIdx,
              fileName: file.name,
              text: textStr,
            });
          }

          added.push({
            id: `local-${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            sizeBytes: file.size,
            pageCount: pdfDoc.numPages,
            pdfDoc,
            pageTexts,
          });
        }

        if (added.length > 0) {
          setLoadedFiles((prev) => [...prev, ...added]);
          setCurrentPage(1);
          setActiveStep(2);
        }
      } catch (err: unknown) {
        setUploadError(
          err instanceof Error
            ? `อ่านไฟล์ PDF ในเบราว์เซอร์ไม่สำเร็จ: ${err.message}`
            : 'ไม่สามารถอ่านไฟล์ PDF ในหน่วยความจำเบราว์เซอร์ได้'
        );
      } finally {
        setIsLoadingPdf(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [loadPdfDocumentLocally]
  );

  const handleLoadSyntheticSamplePdf = useCallback(async () => {
    setUploadError(null);
    setAutoMatchedBanner(null);
    setAiAdvisory(null);
    setIsLoadingPdf(true);
    try {
      const sampleBytes = buildMinimalSyntheticPdfBytes();
      const syntheticPages = createSyntheticDemoPdfPages();
      let pdfDoc: PDFDocumentProxy | null = null;
      try {
        pdfDoc = await loadPdfDocumentLocally(sampleBytes);
      } catch {
        pdfDoc = null;
      }

      const demoFile: LoadedLocalPdfFile = {
        id: `synthetic-sample-${Date.now()}`,
        name: 'SYNTHETIC_WORK6_SAMPLE_2PAGES.pdf',
        sizeBytes: sampleBytes.byteLength,
        pageCount: syntheticPages.length,
        pdfDoc,
        pageTexts: syntheticPages,
      };
      setLoadedFiles([demoFile]);
      setApplicantName('นาย ก. ตัวอย่าง [SAMPLE DATA]');
      setRequestNumber('REQ-SAMPLE-2569-001');
      setCurrentPage(1);
      setActiveStep(2);
    } finally {
      setIsLoadingPdf(false);
    }
  }, [loadPdfDocumentLocally]);

  const handleRemoveFile = useCallback((fileId: string) => {
    setLoadedFiles((prev) => {
      const target = prev.find((f) => f.id === fileId);
      if (target?.pdfDoc) {
        try {
          void target.pdfDoc.cleanup(false);
        } catch {
          // Ignore destroy failure
        }
      }
      const next = prev.filter((f) => f.id !== fileId);
      return next;
    });
    setCurrentPage(1);
    setAutoMatchedBanner(null);
  }, []);

  const handleAutoMatch = useCallback(() => {
    if (normalizedPagesForMatch.length === 0) {
      setUploadError('กรุณาเลือกไฟล์ PDF หรือกดโหลด PDF ตัวอย่างก่อนรันตรวจอัตโนมัติ');
      return;
    }
    setUploadError(null);
    const result = runLocalKeywordAutoMatch(visibleItems, normalizedPagesForMatch, itemStates);
    setItemStates((prev) => ({ ...prev, ...result.nextStates }));

    const nextSummary = computeWork6ChecklistSummary(visibleItems, result.nextStates);
    if (result.scannedPageCount === normalizedPagesForMatch.length) {
      setAutoMatchedBanner(
        `ตรวจข้อความทั้งหมด ${normalizedPagesForMatch.length} หน้าในเครื่องแล้ว — พบว่าเป็นเอกสารสแกนภาพล้วน (ไม่มีชั้นข้อความ) ระบบจึงตั้งสถานะเป็น "ไม่แน่ใจ" เพื่อความปลอดภัย`
      );
    } else {
      setAutoMatchedBanner(
        `ตรวจคำสำคัญภาษาไทยในเครื่องสำเร็จ: พบ ${nextSummary.foundCount} ข้อ · ไม่พบ ${nextSummary.missingCount} ข้อ · ไม่แน่ใจ ${nextSummary.uncertainCount} ข้อ (Zero-PII Local-Only)`
      );
    }
    setActiveStep(2);
  }, [visibleItems, normalizedPagesForMatch, itemStates]);

  const handleFailClosedLocalAiAssist = useCallback(() => {
    if (normalizedPagesForMatch.length === 0) {
      setAiAdvisory(
        'โหมด Local-Only Fail-Closed: ยังไม่ได้โหลดไฟล์ PDF กรุณาเลือกไฟล์จากเครื่อง (ระบบไม่อัปโหลด PDF หรือข้อมูลผู้กู้ขึ้น Cloud AI โดยเด็ดขาด)'
      );
      return;
    }

    const scannedPages = normalizedPagesForMatch
      .filter((p) => p.text.trim().length < 25)
      .map((p) => p.pageNumber);

    if (scannedPages.length === 0) {
      setAiAdvisory(
        `โหมด Local-Only Fail-Closed (Zero Cloud Upload): ทุกหน้า (${normalizedPagesForMatch.length} หน้า) มีชั้นข้อความ OCR ในไฟล์แล้ว สามารถกด "ตรวจอัตโนมัติ (ค้นหาข้อความ)" เพื่อจับคู่เลขหน้าได้ทันที`
      );
    } else {
      setAiAdvisory(
        `โหมด Local-Only Fail-Closed (ห้ามส่ง PII ออก Cloud AI): ตรวจพบหน้าที่ไม่มีชั้นข้อความ (เอกสารสแกนภาพ) จำนวน ${scannedPages.length} หน้า [หน้า ${scannedPages.join(', ')}] กรุณาใช้ปุ่ม Zoom / Rotate ด้านขวาเพื่อตรวจเอกสารด้วยสายตาผู้ปฏิบัติงานแล้วกดเปลี่ยนสถานะรายข้อ`
      );
    }
  }, [normalizedPagesForMatch]);

  const handleResetChecklist = useCallback(() => {
    setItemStates(createInitialWork6ItemStates());
    setApplicantName('');
    setMemberId5('');
    setMemberIdStatus('idle');
    memberIdOtpRef.current?.clear();
    setRequestNumber('');
    setRequestType('deferral');
    setCheckedDate(getTodayIsoLocal());
    setOfficerNotes('');
    setAutoMatchedBanner(null);
    setAiAdvisory(null);
    setUploadError(null);
    setActiveStep(totalPages > 0 ? 2 : 1);
  }, [totalPages]);

  const handleCycleStatus = useCallback((itemId: string) => {
    setItemStates((prev) => {
      const cur = prev[itemId] ?? {
        status: 'missing' as Work6ItemStatus,
        pageNote: '',
        note: '',
        matchedByAuto: false,
      };
      return {
        ...prev,
        [itemId]: {
          ...cur,
          status: cycleWork6ItemStatus(cur.status),
          matchedByAuto: false,
        },
      };
    });
  }, []);

  const handleToggleCheckbox = useCallback((itemId: string, checked: boolean) => {
    setItemStates((prev) => {
      const cur = prev[itemId] ?? {
        status: 'missing' as Work6ItemStatus,
        pageNote: '',
        note: '',
        matchedByAuto: false,
      };
      return {
        ...prev,
        [itemId]: {
          ...cur,
          status: checked ? 'found' : 'missing',
          matchedByAuto: false,
        },
      };
    });
  }, []);

  const handleUpdateField = useCallback(
    (itemId: string, field: 'pageNote' | 'note', value: string) => {
      setItemStates((prev) => {
        const cur = prev[itemId] ?? {
          status: 'missing' as Work6ItemStatus,
          pageNote: '',
          note: '',
          matchedByAuto: false,
        };
        return {
          ...prev,
          [itemId]: {
            ...cur,
            [field]: value,
          },
        };
      });
    },
    []
  );

  const handleJumpToPage = useCallback(
    (pageNote: string) => {
      const parsed = parseFirstPageNumber(pageNote, totalPages);
      const target = parsed ?? 1;
      setCurrentPage(target);
      setMobilePane('pdf');
      setActiveStep(2);
    },
    [totalPages]
  );

  const handlePrintChecklist = useCallback(() => {
    setActiveStep(4);
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }, []);

  return (
    <section
      id="crd-work6-checklist-studio"
      data-zero-pii-local={ZERO_PII_LOCAL_ONLY ? 'true' : 'false'}
      aria-label="WORK 6 Checklist Studio"
      className="bento-card p-4 sm:p-6 lg:p-7 space-y-5 min-w-0 crd-print-surface"
    >
      {/* 1. Header + Privacy Guarantee + 4-Step Progress Bar */}
      <div className="space-y-4 pb-4 border-b border-slate-200/80 dark:border-slate-700/70 min-w-0 crd-print-hide">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3 min-w-0">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                data-local-only-badge
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full crd-badge-verified text-xs font-semibold shrink-0"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Local-Only • Zero-PII (ประมวลผลในเบราว์เซอร์ 100%)</span>
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                ชุดที่ 23 · สูงสุด 50 MB/ไฟล์ · ไม่อัปโหลดขึ้นคลาวด์
              </span>
            </div>

            <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 dark:text-white leading-[1.35]">
              {WORK6_OFFICIAL_FORM_TITLE}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-work6-demo-pdf-btn
              onClick={handleLoadSyntheticSamplePdf}
              disabled={isLoadingPdf}
              className="crd-btn-secondary !min-h-[44px] sm:!min-h-[38px] sm:!h-[38px] !px-3.5 text-xs font-semibold whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span>โหลด PDF ตัวอย่าง (2 หน้า)</span>
            </button>
            <button
              type="button"
              data-work6-print-btn
              onClick={handlePrintChecklist}
              className="crd-btn-primary !min-h-[44px] sm:!min-h-[38px] sm:!h-[38px] !px-4 text-xs font-semibold whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" />
              <span>พิมพ์เอกสาร</span>
            </button>
          </div>
        </div>

        {/* 4-Step Progress Bar (Liquid Water-Drop Style) */}
        <div
          data-work6-steps
          className="crd-waterdrop-track crd-waterdrop-track-fill"
          role="list"
          aria-label="ขั้นตอนตรวจเอกสาร WORK 6"
        >
          {WORK6_STEPS.map((st) => {
            const isCurrent = activeStep === st.step;
            const isDone = activeStep > st.step;
            return (
              <button
                key={st.step}
                type="button"
                role="listitem"
                data-active={isCurrent ? 'true' : 'false'}
                onClick={(e) => {
                  setActiveStep(st.step);
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                className="crd-waterdrop-pill crd-waterdrop-pill-sm tabular-nums"
              >
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-mono font-bold shrink-0 ${
                    isCurrent
                      ? 'bg-sky-500/18 text-indigo-900 dark:text-sky-200 border border-sky-400/50'
                      : isDone
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st.step}
                </span>
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        {/* Upload Zone + Multi-File Chips + Action Buttons */}
        <div className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/75 dark:bg-slate-900/55 p-3.5 sm:p-4 space-y-3 min-w-0">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                multiple
                aria-label="เลือกไฟล์เอกสาร PDF จากเครื่อง"
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                data-work6-upload-btn
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoadingPdf}
                className="crd-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <UploadCloud className="h-4 w-4 text-indigo-600 shrink-0" />
                <span>{isLoadingPdf ? 'กำลังอ่าน PDF ในเครื่อง...' : 'เลือกไฟล์ PDF (สูงสุด 50 MB)'}</span>
              </button>

              <button
                type="button"
                data-work6-auto-check
                onClick={handleAutoMatch}
                className="crd-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <FileSearch className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>ตรวจอัตโนมัติ (ค้นหาข้อความ)</span>
              </button>

              <button
                type="button"
                data-work6-ai-assist
                onClick={handleFailClosedLocalAiAssist}
                className="crd-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
                <span>AI ช่วยตรวจ (กรณีเอกสารสแกน)</span>
              </button>
            </div>

            <button
              type="button"
              data-work6-reset
              onClick={handleResetChecklist}
              className="crd-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 text-xs font-semibold shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>รีเซ็ตผล</span>
            </button>
          </div>

          {loadedFiles.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 min-w-0" data-work6-file-chips>
              {loadedFiles.map((f) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-foreground shadow-2xs max-w-full"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate max-w-[180px] sm:max-w-[260px]">{f.name}</span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums shrink-0">
                    {formatPdfBytesSize(f.sizeBytes)} · {f.pageCount} หน้า
                  </span>
                  <button
                    type="button"
                    aria-label={`ลบไฟล์ ${f.name}`}
                    onClick={() => handleRemoveFile(f.id)}
                    className="w-5 h-5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {uploadError && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-50/80 dark:bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200 font-medium">
              {uploadError}
            </div>
          )}

          {autoMatchedBanner && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/80 dark:bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 font-medium leading-relaxed">
              {autoMatchedBanner}
            </div>
          )}

          {aiAdvisory && (
            <div
              data-work6-ai-advisory
              className="rounded-xl border border-amber-500/40 bg-amber-50/85 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 font-medium leading-relaxed"
            >
              {aiAdvisory}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Tab Switcher: รายการ Checklist | ดูหน้า PDF (Liquid Water-Drop Single Row) */}
      <div
        role="tablist"
        aria-label="สลับมุมมองมือถือ WORK 6"
        className="lg:hidden crd-waterdrop-track crd-waterdrop-track-fill crd-print-hide"
      >
        <button
          type="button"
          role="tab"
          data-work6-mobile-tab="checklist"
          aria-selected={mobilePane === 'checklist'}
          onClick={() => setMobilePane('checklist')}
          className="crd-waterdrop-pill"
        >
          รายการ Checklist ({summary.foundCount}/{summary.totalVisible})
        </button>
        <button
          type="button"
          role="tab"
          data-work6-mobile-tab="pdf"
          aria-selected={mobilePane === 'pdf'}
          onClick={() => setMobilePane('pdf')}
          className="crd-waterdrop-pill"
        >
          ดูหน้า PDF ({totalPages > 0 ? `${safeCurrentPage}/${totalPages}` : '0'})
        </button>
      </div>

      {/* Main Responsive Split Grid: Left (7 cols) Checklist / Right (5 cols) PDF + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start min-w-0">
        {/* LEFT COLUMN: Official 3-Section Checklist & Smart Toggles */}
        <div
          data-work6-pane="checklist"
          className={`lg:col-span-7 space-y-5 min-w-0 ${
            mobilePane === 'checklist' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Local-Only Header Form (Never persisted to cloud) */}
          <div className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/60 p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                ข้อมูลหัวแบบฟอร์ม (Local-Only บนเครื่องเท่านั้น)
              </span>
              <span className="text-[11px] font-mono text-muted-foreground">
                ไม่บันทึกข้อมูลสมาชิกขึ้นระบบ
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <label className="space-y-1 text-xs min-w-0">
                <span className="font-semibold text-muted-foreground block">ชื่อ–สกุลผู้ยื่นคำขอ</span>
                <input
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="ระบุชื่อชั่วคราวบนเครื่อง..."
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </label>

              <label className="space-y-1 text-xs min-w-0">
                <span className="font-semibold text-muted-foreground block">เลขที่คำขอ / อ้างอิง</span>
                <input
                  type="text"
                  value={requestNumber}
                  onChange={(e) => setRequestNumber(e.target.value)}
                  placeholder="เช่น REQ-SAMPLE-2569-001"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </label>

              <div className="space-y-1 text-xs min-w-0">
                <span className="font-semibold text-muted-foreground block">ประเภทงาน</span>
                <div
                  className="crd-waterdrop-track crd-waterdrop-track-fill"
                  role="group"
                  aria-label="ประเภทคำขอ WORK 6"
                >
                  <button
                    type="button"
                    aria-pressed={requestType === 'extend_term'}
                    onClick={() => setRequestType('extend_term')}
                    className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                  >
                    ขอขยายอายุสัญญา
                  </button>
                  <button
                    type="button"
                    aria-pressed={requestType === 'deferral'}
                    onClick={() => setRequestType('deferral')}
                    className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                  >
                    ขอผ่อนผัน
                  </button>
                </div>
              </div>

              <label className="space-y-1 text-xs min-w-0">
                <span className="font-semibold text-muted-foreground block">วันที่ตรวจเอกสาร</span>
                <input
                  type="date"
                  value={checkedDate}
                  onChange={(e) => setCheckedDate(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </label>
            </div>

            <div
              data-work6-memid-otp
              className="pt-3 border-t border-slate-200/75 dark:border-slate-700/65 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0"
            >
              <div className="space-y-1.5 min-w-0 crd-print-hide">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-muted-foreground">
                    รหัสสมาชิก 5 หลัก (Mem_ID — Local-Only)
                  </span>
                  {memberId5 && (
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 tabular-nums">
                      Mem_ID: {memberId5}
                    </span>
                  )}
                </div>
                <OtpInput
                  ref={memberIdOtpRef}
                  length={5}
                  mode="numeric"
                  groupEvery={0}
                  defaultValue=""
                  status={memberIdStatus}
                  label="รหัสสมาชิก 5 หลัก (Mem_ID — เฉพาะหน้าจอ/ใบตรวจนี้)"
                  hint="พิมพ์หรือวางตัวเลข 5 หลัก (ไม่ส่งออกนอกเครื่อง)"
                  errorMessage="กรุณาระบุรหัสสมาชิกเป็นตัวเลข 5 หลัก"
                  successMessage="ระบุรหัสสมาชิก 5 หลักบนหัวใบตรวจครบถ้วน"
                  onChange={(val) => {
                    setMemberId5(val);
                    setMemberIdStatus(val.length === 5 ? 'success' : 'idle');
                  }}
                  onComplete={() => setMemberIdStatus('success')}
                />
              </div>

              {memberId5.length > 0 && (
                <button
                  type="button"
                  data-work6-memid-clear
                  onClick={() => {
                    memberIdOtpRef.current?.clear();
                    setMemberId5('');
                    setMemberIdStatus('idle');
                  }}
                  className="crd-btn-secondary !min-h-[44px] sm:!min-h-[36px] sm:!h-[36px] !px-3.5 text-xs font-semibold shrink-0 crd-print-hide"
                >
                  ล้างรหัสสมาชิก
                </button>
              )}

              <div className="hidden print:flex items-center justify-between gap-4 text-xs w-full">
                <span className="font-semibold">รหัสสมาชิก (Mem_ID):</span>
                <span className="font-mono font-bold tabular-nums">{memberId5 || '-'}</span>
              </div>
            </div>
          </div>

          {/* Smart Controls: Profession Switcher & Guarantor Toggle */}
          <div className="rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/60 p-4 space-y-3.5 min-w-0 crd-print-hide">
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                กลุ่มอาชีพ (แสดงเฉพาะรายการหมวด 2 ที่ตรงเงื่อนไข)
              </div>
              <div
                data-work6-profession-switcher
                className="crd-waterdrop-track crd-waterdrop-track-fill"
                role="tablist"
                aria-label="เลือกกลุ่มอาชีพสำหรับหมวด 2"
              >
                {WORK6_PROFESSION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    data-work6-profession={opt.id}
                    aria-selected={profession === opt.id}
                    onClick={(e) => {
                      setProfession(opt.id);
                      e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                    }}
                    className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                  >
                    <span className="sm:hidden">{opt.shortLabel}</span>
                    <span className="hidden sm:inline">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 min-w-0">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                เงื่อนไขผู้ค้ำประกัน (หมวด 3)
              </span>
              <div
                data-work6-guarantor-toggle
                className="crd-waterdrop-track crd-waterdrop-track-fill sm:w-fit"
                role="group"
                aria-label="เงื่อนไขผู้ค้ำประกัน"
              >
                <button
                  type="button"
                  data-work6-guarantor="yes"
                  aria-pressed={hasGuarantor}
                  onClick={() => setHasGuarantor(true)}
                  className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                >
                  มีผู้ค้ำประกัน
                </button>
                <button
                  type="button"
                  data-work6-guarantor="no"
                  aria-pressed={!hasGuarantor}
                  onClick={() => setHasGuarantor(false)}
                  className="crd-waterdrop-pill crd-waterdrop-pill-sm"
                >
                  ไม่มีผู้ค้ำประกัน
                </button>
              </div>
            </div>
          </div>

          {/* Sections 1, 2, 3 */}
          {(['section1', 'section2', 'section3'] as Work6ChecklistSectionId[]).map((sectionKey) => {
            const items = sectionBuckets[sectionKey];
            const meta = WORK6_SECTION_META[sectionKey];
            const secFoundCount = items.filter(
              (it) => itemStates[it.id]?.status === 'found'
            ).length;

            return (
              <div
                key={sectionKey}
                data-work6-section={sectionKey}
                className="rounded-2xl border border-slate-200/85 dark:border-slate-700/80 bg-white/85 dark:bg-slate-950/60 overflow-hidden min-w-0"
              >
                <div className="px-4 py-3 bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {meta.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground leading-snug mt-0.5">
                      {meta.subtitle}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold tabular-nums shrink-0">
                    {secFoundCount}/{items.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                  {items.map((item) => {
                    const st = itemStates[item.id] ?? {
                      status: 'missing' as Work6ItemStatus,
                      pageNote: '',
                      note: '',
                      matchedByAuto: false,
                    };
                    const badge = STATUS_BADGE_MAP[st.status];
                    const StatusIcon = badge.icon;
                    const isChecked = st.status === 'found';

                    return (
                      <div
                        key={item.id}
                        data-work6-item={item.id}
                        className="p-3.5 sm:p-4 space-y-2.5 hover:bg-slate-50/60 dark:hover:bg-slate-900/45 transition-colors min-w-0"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 min-w-0">
                          <label className="flex items-start gap-3 cursor-pointer min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => handleToggleCheckbox(item.id, e.target.checked)}
                              aria-label={item.title}
                              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0 cursor-pointer"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                                {item.title}
                              </div>
                              <div className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                                {item.subtitle}
                              </div>
                            </div>
                          </label>

                          <button
                            type="button"
                            data-work6-status-pill={item.id}
                            onClick={() => handleCycleStatus(item.id)}
                            title="คลิกเพื่อสลับสถานะ พบ / ไม่พบ / ไม่แน่ใจ"
                            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[32px] px-3 py-1 rounded-full text-xs font-bold cursor-pointer shrink-0 transition-transform active:scale-95 ${badge.pillClass}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5 shrink-0" />
                            <span>{badge.label}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center min-w-0 crd-print-hide">
                          <div className="sm:col-span-3 flex items-center gap-1.5 min-w-0">
                            <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                              หน้า:
                            </span>
                            <input
                              type="text"
                              value={st.pageNote}
                              onChange={(e) => handleUpdateField(item.id, 'pageNote', e.target.value)}
                              aria-label={`เลขหน้าสำหรับ ${item.title}`}
                              placeholder="เช่น 1, 2"
                              className="w-full min-h-[38px] sm:min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                            />
                          </div>

                          <div className="sm:col-span-7 flex items-center gap-1.5 min-w-0">
                            <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                              หมายเหตุ:
                            </span>
                            <input
                              type="text"
                              value={st.note}
                              onChange={(e) => handleUpdateField(item.id, 'note', e.target.value)}
                              aria-label={`หมายเหตุสำหรับ ${item.title}`}
                              placeholder="บันทึกเพิ่มเติม..."
                              className="w-full min-h-[38px] sm:min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                            />
                          </div>

                          <div className="sm:col-span-2 flex justify-end">
                            <button
                              type="button"
                              data-work6-view-page={item.id}
                              onClick={() => handleJumpToPage(st.pageNote)}
                              className="crd-btn-secondary w-full sm:w-auto !min-h-[38px] sm:!min-h-[34px] sm:!h-[34px] !px-2.5 text-xs font-semibold whitespace-nowrap"
                            >
                              <Eye className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                              <span>ดูหน้า</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT COLUMN: Local PDF Viewer + Live Summary Card */}
        <div
          data-work6-pane="pdf"
          className={`lg:col-span-5 space-y-5 min-w-0 lg:sticky lg:top-24 ${
            mobilePane === 'pdf' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Live Summary Card (ผลสรุปการตรวจ) */}
          <div
            data-work6-summary-card
            className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/90 dark:bg-slate-950/75 p-4 sm:p-5 space-y-4 min-w-0"
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                ผลสรุปการตรวจ (เจ้าหน้าที่สินเชื่อ)
              </h3>
              <span
                data-work6-conclusion-badge
                className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                  summary.isComplete ? 'crd-badge-verified' : 'crd-badge-pending'
                }`}
              >
                {summary.conclusionLabel}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 min-w-0">
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 text-center min-w-0">
                <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  เอกสารที่พบ
                </div>
                <div
                  data-work6-count-found
                  className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5"
                >
                  {summary.foundCount}
                </div>
              </div>

              <div className="rounded-2xl border border-rose-500/25 bg-rose-50/70 dark:bg-rose-950/30 p-3 text-center min-w-0">
                <div className="text-[11px] font-semibold text-rose-800 dark:text-rose-300">
                  เอกสารที่ไม่พบ
                </div>
                <div
                  data-work6-count-missing
                  className="font-mono text-xl sm:text-2xl font-bold text-rose-700 dark:text-rose-300 tabular-nums mt-0.5"
                >
                  {summary.missingCount}
                </div>
              </div>

              <div className="rounded-2xl border border-amber-500/25 bg-amber-50/75 dark:bg-amber-950/30 p-3 text-center min-w-0">
                <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  ไม่แน่ใจ
                </div>
                <div
                  data-work6-count-uncertain
                  className="font-mono text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-300 tabular-nums mt-0.5"
                >
                  {summary.uncertainCount}
                </div>
              </div>
            </div>

            <label className="block space-y-1 text-xs min-w-0">
              <span className="font-semibold text-muted-foreground block">
                บันทึกความเห็นเจ้าหน้าที่สินเชื่อ / รายการที่ขอเพิ่มเติม (สำหรับพิมพ์แนบแฟ้ม)
              </span>
              <textarea
                rows={2}
                value={officerNotes}
                onChange={(e) => setOfficerNotes(e.target.value)}
                placeholder="เช่น ขอสำเนาสลิปเงินเดือนเดือนล่าสุดเพิ่มเติม..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs crd-print-hide">
              <span className="font-mono text-muted-foreground tabular-nums">
                ตรวจแล้ว {summary.foundCount}/{summary.totalVisible} รายการ
              </span>
              <button
                type="button"
                onClick={handlePrintChecklist}
                className="crd-btn-secondary !min-h-[38px] !px-3.5 text-xs font-semibold"
              >
                <Printer className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>พิมพ์ใบสรุป</span>
              </button>
            </div>
          </div>

          {/* Local Browser Memory PDF Viewer */}
          <div
            data-work6-pdf-viewer
            className={`rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/90 dark:bg-slate-950/75 overflow-hidden min-w-0 crd-print-hide ${
              isViewerFullscreen
                ? 'fixed inset-3 sm:inset-6 z-[70] shadow-2xl flex flex-col bg-white dark:bg-slate-950'
                : ''
            }`}
          >
            {/* PDF Toolbar */}
            <div className="px-3.5 py-2.5 bg-slate-50/90 dark:bg-slate-900/75 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  aria-label="หน้าก่อนหน้า"
                  disabled={safeCurrentPage <= 1 || totalPages === 0}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-foreground disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span
                  data-work6-page-indicator
                  className="px-2 text-xs font-mono font-bold tabular-nums text-foreground"
                >
                  {totalPages > 0 ? `${safeCurrentPage} / ${totalPages}` : '0 / 0'}
                </span>
                <button
                  type="button"
                  aria-label="หน้าถัดไป"
                  disabled={safeCurrentPage >= totalPages || totalPages === 0}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-foreground disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label="ซูมออก"
                  disabled={zoomPercent <= 60}
                  onClick={() => setZoomPercent((z) => Math.max(60, z - 15))}
                  className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-foreground disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-mono font-bold tabular-nums w-11 text-center">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  aria-label="ซูมเข้า"
                  disabled={zoomPercent >= 200}
                  onClick={() => setZoomPercent((z) => Math.min(200, z + 15))}
                  className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-foreground disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  aria-label="หมุนหน้า 90 องศา"
                  onClick={() => setRotationDeg((deg) => (deg + 90) % 360)}
                  className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-foreground cursor-pointer"
                  title={`หมุน 90° (ปัจจุบัน ${rotationDeg}°)`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  aria-label={isViewerFullscreen ? 'ย่อหน้าต่าง PDF' : 'ขยาย PDF เต็มจอ'}
                  onClick={() => setIsViewerFullscreen((fs) => !fs)}
                  className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-foreground cursor-pointer"
                >
                  {isViewerFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Canvas Stage */}
            <div
              ref={viewerContainerRef}
              className={`p-3 bg-slate-100/80 dark:bg-slate-900/80 overflow-auto flex flex-col items-center justify-start gap-3 ${
                isViewerFullscreen ? 'flex-1 min-h-0' : 'min-h-[340px] max-h-[540px]'
              }`}
            >
              {totalPages === 0 ? (
                <div className="my-auto text-center space-y-2.5 max-w-xs py-10">
                  <FileText className="h-10 w-10 text-indigo-500/70 mx-auto" />
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    พร้อมพรีวิวเอกสาร PDF ในเครื่อง
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    เลือกไฟล์ PDF จากเครื่องของคุณ หรือกด "โหลด PDF ตัวอย่าง (2 หน้า)" เพื่อทดสอบตรวจคำสำคัญและสลับหน้าโดยไม่อัปโหลดขึ้นเซิร์ฟเวอร์
                  </p>
                </div>
              ) : (
                <>
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground px-1">
                    <span className="truncate">{activePagePointer?.fileName}</span>
                    <span className="tabular-nums shrink-0">
                      หน้า {activePagePointer?.localPage} · หมุน {rotationDeg}°
                    </span>
                  </div>

                  {activePagePointer?.pdfDoc && !pdfRenderError ? (
                    <div className="rounded-xl overflow-auto max-w-full shadow-md border border-slate-200 dark:border-slate-700 bg-white">
                      <canvas ref={canvasRef} className="block max-w-full h-auto" />
                    </div>
                  ) : (
                    <div className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-4 text-xs text-foreground space-y-2">
                      <div className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                        {pdfRenderError || 'ข้อความที่สกัดได้จากหน้า PDF ในเบราว์เซอร์:'}
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap break-words">
                        {activePagePointer?.extractedText || '(ไม่พบชั้นข้อความในหน้านี้)'}
                      </p>
                    </div>
                  )}

                  {activePagePointer?.extractedText && (
                    <div className="w-full rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-950/70 px-3 py-2 text-[11px] text-muted-foreground leading-relaxed">
                      <span className="font-semibold text-foreground">Text Layer (หน้า {safeCurrentPage}): </span>
                      <span className="line-clamp-3">{activePagePointer.extractedText}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Print-Only Signature Strip (Zero-PII Cloud Sync — Local Print Attachment Only) */}
      <div className="hidden print:block pt-4 border-t border-slate-300 text-xs space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] pb-2 border-b border-slate-200">
          <div>
            <span className="font-semibold">ผู้ยื่นคำขอ:</span> {applicantName || '-'}
          </div>
          <div className="font-mono">
            <span className="font-sans font-semibold">รหัสสมาชิก (Mem_ID):</span> {memberId5 || '-'}
          </div>
          <div className="font-mono">
            <span className="font-sans font-semibold">เลขที่คำขอ:</span> {requestNumber || '-'}
          </div>
          <div className="font-mono">
            <span className="font-sans font-semibold">วันที่ตรวจ:</span> {checkedDate || '-'}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-6 pt-4">
          <div className="space-y-1">
            <div>ลงชื่อ .................................................... ผู้ส่ง (สมาชิกสัมพันธ์)</div>
            <div>วันที่ ............ / ............ / ................</div>
          </div>
          <div className="space-y-1">
            <div>ลงชื่อ .................................................... ผู้ตรวจสอบ (สินเชื่อ)</div>
            <div>วันที่ ............ / ............ / ................</div>
          </div>
        </div>
      </div>
    </section>
  );
}
