import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  FilePlus2,
  RefreshCw,
  SearchCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import {
  MANIFEST_FILE_NAME,
  syncWork4Manifest,
  useBackendGatewayState,
} from '@/lib/user-backend-service';

export interface SmartScriptDraft {
  key: number;
  mode: 'javascript' | 'html';
  intent: 'create' | 'update';
  componentId: string;
  title: string;
  summary: string;
  code: string;
}

interface SmartFirstScriptFlowProps {
  onApplyDraft: (draft: SmartScriptDraft) => void;
}

interface AnalysisReport {
  detectedScope: string;
  suggestedComponentId: string;
  suggestedMode: 'javascript' | 'html';
  warnings: string[];
  matchedModules: Array<{
    componentId: string;
    title: string;
    summary?: string;
    uiPreviewData?: Record<string, unknown> | null;
  }>;
  analyzedAt: string;
}

function detectZeroPiiWarnings(text: string): string[] {
  const warnings: string[] = [];
  if (/\b\d{13}\b/.test(text)) {
    warnings.push('ตรวจพบตัวเลข 13 หลักในอินพุต (กรุณาเปลี่ยนเป็นรหัสจำลอง 5 หลัก เช่น 00001)');
  }
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text)) {
    warnings.push('ตรวจพบอีเมลในอินพุต (ห้ามใส่อีเมลจริงตามกฎ Zero-PII & NO_AUTO_SEND)');
  }
  if (/AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|CRD_GATEWAY_TOKEN/i.test(text)) {
    warnings.push('ห้ามฝัง Key/Token ในสคริปต์ — ให้ใช้ Gateway/localStorage เท่านั้น');
  }
  if (/no-cors/i.test(text)) {
    warnings.push('ห้ามใช้ mode: no-cors — ให้ส่งผ่าน CORS JSON ACK (text/plain;charset=utf-8)');
  }
  if (/window\.print\s*\(/i.test(text)) {
    warnings.push('ระวัง window.print() — ต้องเคารพคำสั่งล็อก NO_AUTO_PRINT เสมอ');
  }
  return warnings;
}

function buildStarterCode(
  input: string,
  componentId: string,
  mode: 'javascript' | 'html',
  intent: 'create' | 'update',
  existingSource?: string
): string {
  const cleanGoal = input.trim().replace(/\*\//g, '* /');

  if (intent === 'update' && existingSource && existingSource.trim()) {
    return `${existingSource.trim()}\n\n// --- Smart First Script Update Hook ---\n// Objective: ${cleanGoal.split('\n')[0]}\nconsole.log('UPDATED_MODULE', ${JSON.stringify({
      componentId,
      intent: 'update',
      policy: 'ZERO_PII_NO_AUTO_PRINT_NO_AUTO_SEND',
    })});`;
  }

  if (mode === 'html') {
    return `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: system-ui, sans-serif; background: #141414; color: #ece7dd; padding: 16px; margin: 0; }
    .card { border: 1px solid rgba(236,231,221,0.28); padding: 14px; }
    .tag { font-family: monospace; font-size: 11px; letter-spacing: 0.08em; }
  </style>
</head>
<body>
  <div class="card">
    <div class="tag">${componentId} · ZERO-PII SANDBOX</div>
    <h3>${cleanGoal.split('\n')[0].slice(0, 72) || 'CRD Script View'}</h3>
    <p>สร้างจาก Smart First Script (NO_AUTO_PRINT · NO_AUTO_SEND)</p>
  </div>
</body>
</html>`;
  }

  return `// Smart First Script (${intent.toUpperCase()}) · ${componentId}
// Analyzed Goal: ${cleanGoal.split('\n')[0]}
const syntheticRecords = [
  { memId: '00001', contractKey: 'LN-2026-0001', status: 'READY' },
  { memId: '00002', contractKey: 'LN-2026-0002', status: 'VERIFIED' },
];

const summary = {
  componentId: ${JSON.stringify(componentId)},
  intent: ${JSON.stringify(intent)},
  processedCount: syntheticRecords.length,
  zeroPiiCompliant: true,
  autoPrintBlocked: true,
  autoSendBlocked: true,
};

console.log('SMART_FIRST_SCRIPT_RESULT', summary);
return summary;`;
}

export default function SmartFirstScriptFlow({ onApplyDraft }: SmartFirstScriptFlowProps) {
  const { manifestState } = useBackendGatewayState();
  // Clean initial state — NO hardcoded pre-populated script list on load!
  const [userInput, setUserInput] = useState<string>('');
  const [preferredMode, setPreferredMode] = useState<'javascript' | 'html'>('javascript');
  const [analysis, setAnalysis] = useState<AnalysisReport | null>(null);
  const [selectedExistingId, setSelectedExistingId] = useState<string>('');
  const [manualUpdateCode, setManualUpdateCode] = useState<string>('');
  const [isSyncingManifest, setIsSyncingManifest] = useState(false);

  const manifestModules = useMemo(() => {
    const raw = manifestState?.modulesPreview;
    return Array.isArray(raw)
      ? (raw as Array<{
          componentId: string;
          title: string;
          summary?: string;
          uiPreviewData?: Record<string, unknown> | null;
        }>)
      : [];
  }, [manifestState]);

  const handleAnalyzeInput = () => {
    const trimmed = userInput.trim();
    if (!trimmed) {
      toast.error('กรุณาระบุโจทย์หรือสคริปต์ที่ต้องการวิเคราะห์ก่อน (Smart First Script)');
      return;
    }

    const lower = trimmed.toLowerCase();
    let detectedScope = 'General CRD Script Automation';
    let suggestedComponentId = 'CRD-SMART-SCRIPT';

    if (/work\s*1|00001|dual[- ]?key|พม\.?/.test(lower)) {
      detectedScope = 'WORK 1 Dual-Key & 5-Digit Leading Zero';
      suggestedComponentId = 'CRD-WORK1-DUALKEY';
    } else if (/work\s*4|a6|ems|ก\.?2|ค\.?2/.test(lower)) {
      detectedScope = 'WORK 4 A6 Preview (NO_AUTO_PRINT Locked)';
      suggestedComponentId = 'CRD-WORK4-A6-PREVIEW';
    } else if (/v003|พ\.?ศ\.?|date|format/.test(lower)) {
      detectedScope = 'V003 Format Verification Gate';
      suggestedComponentId = 'CRD-V003-CHECK';
    } else if (/manifest|gateway|gas|drive|backup/.test(lower)) {
      detectedScope = 'Manifest / Drive / Gateway Utility';
      suggestedComponentId = 'CRD-MANIFEST-UTIL';
    }

    const looksLikeHtml = /<html|<div|<style|<!doctype/i.test(trimmed);
    const resolvedMode: 'javascript' | 'html' = looksLikeHtml ? 'html' : preferredMode;
    const warnings = detectZeroPiiWarnings(trimmed);

    const matchedModules = manifestModules.filter((m) => {
      const hay = `${m.componentId} ${m.title} ${m.summary || ''}`.toLowerCase();
      return (
        hay.includes(suggestedComponentId.toLowerCase()) ||
        trimmed
          .toLowerCase()
          .split(/\s+/)
          .some((tok) => tok.length >= 4 && hay.includes(tok))
      );
    });

    if (matchedModules.length > 0 && !selectedExistingId) {
      setSelectedExistingId(matchedModules[0].componentId);
    }

    const report: AnalysisReport = {
      detectedScope,
      suggestedComponentId,
      suggestedMode: resolvedMode,
      warnings,
      matchedModules,
      analyzedAt: new Date().toLocaleTimeString('th-TH', {
        timeZone: 'Asia/Bangkok',
        hour12: false,
      }),
    };
    setAnalysis(report);
    toast.success('วิเคราะห์อินพุตเสร็จสมบูรณ์ — เลือก "สร้างสคริปต์ใหม่" หรือ "อัปเดตสคริปต์เดิม"');
  };

  const handleSyncManifestModules = async () => {
    setIsSyncingManifest(true);
    const res = await syncWork4Manifest();
    setIsSyncingManifest(false);
    if (res.success) {
      toast.success(
        `ดึงโมดูลจริงจาก ${MANIFEST_FILE_NAME} แล้ว (${res.manifestState?.modulesCount ?? 0} รายการ)`
      );
    } else {
      toast.info(`ยังไม่พบ Gateway สด (${res.error || 'กรุณาตั้งค่า Gateway'})`);
    }
  };

  const handleDispatchChoice = (intent: 'create' | 'update') => {
    if (!analysis) {
      toast.error('กรุณากดวิเคราะห์อินพุต (Step 1) ก่อนเลือกคำสั่ง');
      return;
    }

    const existingMod =
      intent === 'update'
        ? manifestModules.find((m) => m.componentId === selectedExistingId) ||
          analysis.matchedModules[0]
        : undefined;

    const previewData = (existingMod?.uiPreviewData || {}) as Record<string, unknown>;
    const existingSource =
      typeof previewData.scriptSource === 'string'
        ? previewData.scriptSource
        : manualUpdateCode;

    const targetId =
      intent === 'update'
        ? existingMod?.componentId || selectedExistingId || analysis.suggestedComponentId
        : analysis.suggestedComponentId;

    const title =
      intent === 'update'
        ? existingMod?.title || `Update: ${userInput.trim().split('\n')[0].slice(0, 48)}`
        : userInput.trim().split('\n')[0].slice(0, 60);

    const isDirectCode =
      /function\s+|const\s+|let\s+|console\.log|<html|<!doctype/i.test(userInput);

    const finalCode =
      isDirectCode && intent === 'create'
        ? userInput.trim()
        : buildStarterCode(
            userInput,
            targetId,
            analysis.suggestedMode,
            intent,
            existingSource
          );

    onApplyDraft({
      key: Date.now(),
      mode: analysis.suggestedMode,
      intent,
      componentId: targetId,
      title,
      summary: `${analysis.detectedScope} · Analyzed at ${analysis.analyzedAt}`,
      code: finalCode,
    });

    toast.success(
      intent === 'create'
        ? `ส่งร่างสคริปต์ใหม่ ${targetId} เข้า Live Script Runner แล้ว`
        : `ส่งแพตช์อัปเดต ${targetId} เข้า Live Script Runner แล้ว`
    );
  };

  return (
    <div id="smart-first-script-flow" className="bento-card p-5 sm:p-7 space-y-5 min-w-0">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border/70">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#141414] text-[#ece7dd]">
              <Sparkles className="h-3 w-3" />
              SMART FIRST SCRIPT WORKFLOW
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              NO HARDCODED SCRIPT LIST ON INIT
            </span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
            วิเคราะห์อินพุตก่อนสร้างหรืออัปเดตสคริปต์ (Analyze Input First)
          </h3>
          <p className="text-xs text-muted-foreground">
            ป้อนโจทย์ความต้องการหรือโค้ดของคุณก่อน -&gt; ตรวจสอบ Zero-PII &amp; Manifest -&gt;
            จากนั้นเลือก &ldquo;สร้างสคริปต์ใหม่&rdquo; หรือ &ldquo;อัปเดตสคริปต์ที่มีอยู่&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncManifestModules}
          disabled={isSyncingManifest}
          className="bento-pill-btn h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start md:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncingManifest ? 'animate-spin' : ''}`} />
          <span>ซิงก์ Manifest ({manifestModules.length})</span>
        </button>
      </div>

      {/* Step 1: Blank Input Area */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="smart-first-script-input"
            className="text-xs font-semibold text-foreground"
          >
            Step 1 · อธิบายงานที่ต้องการหรือวางโค้ดเพื่อตรวจสอบก่อน
          </label>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-muted border border-border text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setPreferredMode('javascript')}
              className={`px-2.5 py-1 rounded-full cursor-pointer ${
                preferredMode === 'javascript'
                  ? 'bg-[#141414] text-[#ece7dd] font-bold'
                  : 'text-muted-foreground'
              }`}
            >
              JavaScript
            </button>
            <button
              type="button"
              onClick={() => setPreferredMode('html')}
              className={`px-2.5 py-1 rounded-full cursor-pointer ${
                preferredMode === 'html'
                  ? 'bg-[#141414] text-[#ece7dd] font-bold'
                  : 'text-muted-foreground'
              }`}
            >
              HTML/UI
            </button>
          </div>
        </div>

        <textarea
          id="smart-first-script-input"
          rows={4}
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          placeholder="เช่น: สร้างฟังก์ชันตรวจรหัสสมาชิก 5 หลักใน WORK 1 พร้อมรายงานผล Zero-PII โดยไม่ Auto-Print..."
          className="w-full rounded-2xl border border-border bg-background/90 px-4 py-3 text-xs sm:text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#141414]/35 min-w-0"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-muted-foreground font-mono">
            เริ่มต้นหน้าจอว่าง (0 pre-populated presets loaded automatically)
          </span>
          <button
            type="button"
            onClick={handleAnalyzeInput}
            className="h-10 px-5 rounded-full bg-[#141414] text-[#ece7dd] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-90"
          >
            <SearchCode className="h-4 w-4" />
            <span>วิเคราะห์อินพุต (Analyze Input)</span>
          </button>
        </div>
      </div>

      {/* Step 2: Analysis Output + Explicit Create vs Update Choice */}
      {analysis && (
        <div className="rounded-2xl border border-border bg-muted/35 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Step 2 · ผลการวิเคราะห์: {analysis.detectedScope}</span>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">
              Suggested ID: {analysis.suggestedComponentId} · Runtime: {analysis.suggestedMode}
            </span>
          </div>

          {analysis.warnings.length > 0 ? (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 space-y-1 text-xs">
              {analysis.warnings.map((w) => (
                <div key={w} className="flex items-start gap-2 text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>ผ่านเกณฑ์ Zero-PII, NO_AUTO_PRINT, NO_AUTO_SEND และ Zero-Secret Check</span>
            </div>
          )}

          {/* Optional Existing Module Selector if synced manifest has modules or user pastes target */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground block">
                เป้าหมายหากเลือกอัปเดตสคริปต์เดิม (componentId)
              </label>
              {manifestModules.length > 0 ? (
                <select
                  value={selectedExistingId}
                  onChange={(e) => setSelectedExistingId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-background border border-border font-mono text-xs"
                >
                  <option value="">-- เลือกโมดูลจาก {MANIFEST_FILE_NAME} --</option>
                  {manifestModules.map((m) => (
                    <option key={m.componentId} value={m.componentId}>
                      {m.componentId} · {m.title}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={selectedExistingId}
                  onChange={(e) => setSelectedExistingId(e.target.value)}
                  placeholder={`ยังไม่ได้ซิงก์โมดูลเดิม (หรือกรอกรหัส เช่น ${analysis.suggestedComponentId})`}
                  className="w-full h-9 px-3 rounded-xl bg-background border border-border font-mono text-xs"
                />
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground block">
                โค้ดเดิมเพิ่มเติม (กรณีอัปเดตแบบ Offline ไม่เชื่อม Manifest)
              </label>
              <input
                type="text"
                value={manualUpdateCode}
                onChange={(e) => setManualUpdateCode(e.target.value)}
                placeholder="วางเฉพาะบรรทัดหรือฟังก์ชันเดิม (ถ้ามี)"
                className="w-full h-9 px-3 rounded-xl bg-background border border-border font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleDispatchChoice('create')}
              className="flex-1 h-10 px-4 rounded-xl bg-[#141414] text-[#ece7dd] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>สร้างสคริปต์ใหม่ (Create New Script)</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handleDispatchChoice('update')}
              className="flex-1 h-10 px-4 rounded-xl border border-border bg-card text-foreground text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/60"
            >
              <Edit3 className="h-4 w-4" />
              <span>อัปเดตสคริปต์ที่มีอยู่ (Update Existing Script)</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
