import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play,
  Square,
  Save,
  RefreshCw,
  Terminal,
  Code2,
  FileCode2,
  ShieldCheck,
  Copy,
  Check,
  Trash2,
  Sparkles,
  BookOpen,
  Download,
  AlertTriangle,
  CheckCircle2,
  Eye,
  FolderSync,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import {
  MANIFEST_FILE_NAME,
  SYNCED_REPO_META,
  sendToUserBackend,
  syncWork4Manifest,
  useBackendGatewayState,
  sanitizeZeroPiiPayload,
} from '@/lib/user-backend-service';

type ScriptMode = 'javascript' | 'html';
type StudioTab = 'runner' | 'saved' | 'spec';

interface ConsoleEntry {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error' | 'result' | 'system';
  time: string;
  text: string;
}

interface ScriptPreset {
  id: string;
  label: string;
  mode: ScriptMode;
  componentId: string;
  title: string;
  summary: string;
  code: string;
}

const MAX_SCRIPT_CHARS = 8000;
const EXECUTION_TIMEOUT_MS = 8000;

const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: 'zero-pii-audit',
    label: 'WORK 1–9 Zero-PII Audit',
    mode: 'javascript',
    componentId: 'CRD-SCRIPT-AUDIT-01',
    title: 'สคริปต์ตรวจโครงสร้าง WORK 1–9 (Zero-PII)',
    summary: 'ตรวจสอบคีย์ Dual-Key (Mem_ID 5 หลัก + สัญญา) และสรุปยอดรวมแบบ Zero-PII',
    code: `// สคริปต์พัฒนาใน Sandbox — รันได้ทันทีโดยไม่เข้าถึง Token หรือข้อมูลสมาชิกจริง
const syntheticSample = [
  { member_id: '00001', contract_no: 'พม.68/00001', table: 'TABLE_1_PM_ONLY' },
  { member_id: '00002', contract_no: 'พม.67/00002', table: 'TABLE_2_MULTI' },
  { member_id: '00002', contract_no: 'สญ.66/00002', table: 'TABLE_2_MULTI' },
  { member_id: '00003', contract_no: 'พม.68/00003', table: 'TABLE_2_MULTI' },
];

const validFiveDigit = syntheticSample.every((r) => /^\\d{5}$/.test(r.member_id));
const table1Count = syntheticSample.filter((r) => r.table === 'TABLE_1_PM_ONLY').length;
const table2Count = syntheticSample.filter((r) => r.table === 'TABLE_2_MULTI').length;

console.info('เริ่มตรวจ Dual-Key Grain (1 แถว = 1 สัญญา)...');
console.log({
  validFiveDigit,
  totalRows: syntheticSample.length,
  table1Count,
  table2Count,
  zeroPiiCompliant: true,
  physicalPaper: 0,
});

return {
  status: validFiveDigit ? 'PASS' : 'FAIL',
  totalRows: syntheticSample.length,
  table1Count,
  table2Count,
};`,
  },
  {
    id: 'work4-dryrun',
    label: 'WORK 4 Dry-Run (Paper = 0)',
    mode: 'javascript',
    componentId: 'CRD-SCRIPT-WORK4-DRYRUN',
    title: 'สคริปต์ตรวจเลข ก.2 & พรีวิว WORK 4 (Paper = 0)',
    summary: 'จำลองการจัดลำดับเลข ก.2 และตรวจรูปแบบวันที่ไทยโดยไม่แก้ค่าต้นฉบับ',
    code: `// WORK 4 Dry-Run: ห้ามแก้ Raw Date และคงกฎ Physical Paper = 0
const batch = [
  { seq: 1, rawDate: '2026-11-21', docCode: 'ก.2/001' },
  { seq: 2, rawDate: '2026-11-21', docCode: 'ก.2/002' },
  { seq: 3, rawDate: '2026-11-21', docCode: 'ก.2/003' },
];

const formatThaiDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return \`\${d}/\${m}/\${y + 543}\`;
};

const previewRows = batch.map((row) => ({
  ...row,
  thaiPrintDate: formatThaiDate(row.rawDate),
  rawDateMutated: false,
}));

console.info('สร้างพรีวิว WORK 4 สำเร็จ (Physical Paper = 0)');
console.log(previewRows);
return { previewCount: previewRows.length, physicalPaper: 0 };`,
  },
  {
    id: 'html-widget',
    label: 'HTML/CSS/JS Bento Widget',
    mode: 'html',
    componentId: 'CRD-SCRIPT-UI-WIDGET',
    title: 'พรีวิววิดเจ็ต HTML/CSS/JS บน Sandbox',
    summary: 'วางโค้ด HTML/CSS/JS เพื่อทดสอบหน้าจอและปุ่มโต้ตอบได้ทันทีในกรอบแยก',
    code: `<div style="font-family: system-ui, sans-serif; padding: 20px; background: #f5f7fa; min-height: 100vh; box-sizing: border-box;">
  <div style="background: #ffffff; border-radius: 20px; padding: 20px; box-shadow: 0 12px 28px rgba(15,23,42,0.08); max-width: 440px;">
    <div style="font-size: 11px; font-weight: 700; color: #4f46e5; letter-spacing: 0.04em;">CRD WEB SANDBOX PREVIEW</div>
    <h3 style="margin: 6px 0 8px; font-size: 18px; color: #0f172a;">เครื่องมือทดสอบสคริปต์พัฒนา</h3>
    <p style="margin: 0 0 14px; font-size: 13px; color: #475569; line-height: 1.5;">
      วางโค้ด HTML/CSS/JS แล้วรันพรีวิวได้ทันที พร้อมบันทึกสเปกลง <code>00_Project_Manifest.json</code>
    </p>
    <button id="demoBtn" style="border: 0; border-radius: 999px; background: #4f46e5; color: #fff; padding: 9px 16px; font-weight: 600; font-size: 12px; cursor: pointer;">
      ทดสอบปุ่ม (คลิก: 0)
    </button>
  </div>
</div>
<script>
  let count = 0;
  const btn = document.getElementById('demoBtn');
  btn.addEventListener('click', () => {
    count += 1;
    btn.textContent = 'ทดสอบปุ่ม (คลิก: ' + count + ')';
    console.log('คลิกปุ่มทดสอบครั้งที่ ' + count);
  });
</script>`,
  },
];

const SYSTEM_SPEC_MARKDOWN = `# Specification: CRD WEB Live Script Runner Studio & 00_Project_Manifest.json Sync

## 1. เป้าหมาย (Objective)
ติดตั้งโมดูล **Live Script Runner Studio** ไว้บนหน้าเว็บ **CRD WEB** เพื่อให้ผู้พัฒนาสามารถวางโค้ดสคริปต์ (JavaScript ES2022 หรือ HTML/CSS/JS) แล้วกด **รันทันที (Run)** ดูผลลัพธ์ Console / Live Preview และกด **บันทึกลง \`00_Project_Manifest.json\`** ผ่าน Google Apps Script Gateway (\`/exec\`) จริงได้ในหน้าเดียว

## 2. สถาปัตยกรรมและความปลอดภัย (Sandboxed Execution & Zero-PII 100%)
- **Isolated Iframe Sandbox**: โค้ดที่วางจะรันภายใน \`<iframe sandbox="allow-scripts">\` (ไม่มี \`allow-same-origin\`, ไม่มีสิทธิ์อ่าน \`localStorage\`, \`window.parent\`, Firebase Auth หรือ OAuth Access Token)
- **Strict Message Verification**: สร้าง \`runId\` เฉพาะรอบการทำงาน ตรวจสอบ \`event.source\` และ \`event.data.runId\` ทุกข้อความจาก Console/Result
- **Execution Timeout & Kill Switch**: ตัดการทำงานอัตโนมัติเมื่อเกิน 8 วินาที พร้อมปุ่ม **หยุดรัน (Stop)** เพื่อทำลายและรีเซ็ต Sandbox ทันที
- **Zero-PII 100% Guard**: ตรวจจับเลขบัตรประชาชน 13 หลัก / เบอร์โทรในโค้ดก่อนส่งออก และกรองฟิลด์ส่วนบุคคลทุกชนิดผ่าน \`sanitizeZeroPiiPayload()\`

## 3. สัญญาเชื่อมต่อ \`00_Project_Manifest.json\` (Code.gs @ ${SYNCED_REPO_META.commit})
- **Action**: \`POST { action: "DEPLOY_EVOLVED_UI_DESIGN", workspaceId, targetManifest: "00_Project_Manifest.json", componentId, spec }\`
- **Transport**: CORS-safe \`Content-Type: text/plain;charset=utf-8\`
- **Verification**: แสดงสถานะสำเร็จเฉพาะเมื่อเซิร์ฟเวอร์ตอบกลับ JSON \`success === true && manifestUpdated === true\` พร้อม \`eventId\` และ \`syncedAt\`
- **Restore**: กด **"โหลดจาก Manifest"** (\`GET_MANIFEST\`) เพื่อดึงโมดูล \`CRD-SCRIPT-*\` ที่บันทึกไว้กลับมาแก้ไขและรันใหม่ได้ทันที

## 4. โครงสร้างข้อมูลที่บันทึกใน \`modules[]\`
\`\`\`json
{
  "componentId": "CRD-SCRIPT-CUSTOM-01",
  "title": "ชื่อสคริปต์พัฒนา",
  "category": "CRD_SCRIPT_RUNNER",
  "gate": "SANDBOX_ZERO_PII",
  "summary": "คำอธิบายสั้น (Zero-PII)",
  "status": "SAVED",
  "result": "PASS",
  "uiPreviewData": {
    "runtimeMode": "javascript | html",
    "scriptSource": "<โค้ดสคริปต์ (ไม่เกิน 8,000 ตัวอักษร)>",
    "lastRunStatus": "PASS | ERROR | IDLE",
    "lastRunDurationMs": 12,
    "zeroPiiVerified": true,
    "physicalPaper": 0
  }
}
\`\`\``;

function detectPotentialPii(source: string): string[] {
  const warnings: string[] = [];
  if (/\b\d{13}\b/.test(source)) {
    warnings.push('ตรวจพบตัวเลข 13 หลักคล้ายเลขบัตรประชาชน');
  }
  if (/\b0[689]\d{8}\b/.test(source)) {
    warnings.push('ตรวจพบหมายเลขโทรศัพท์มือถือ 10 หลัก');
  }
  return warnings;
}

function buildSandboxDocument(mode: ScriptMode, code: string, runId: string): string {
  const safeRunId = JSON.stringify(runId);
  const bridgeScript = `
    (function() {
      const RUN_ID = ${safeRunId};
      let msgCount = 0;
      const send = (type, payload) => {
        if (type === 'console' && ++msgCount > 200) return;
        try {
          window.parent.postMessage({ source: 'crd-script-sandbox', runId: RUN_ID, type, payload }, '*');
        } catch (e) {}
      };
      const formatArg = (arg) => {
        if (arg === undefined) return 'undefined';
        if (arg === null) return 'null';
        if (typeof arg === 'string') return arg;
        try { return JSON.stringify(arg, null, 2); } catch (e) { return String(arg); }
      };
      ['log', 'info', 'warn', 'error'].forEach((level) => {
        const orig = console[level];
        console[level] = function(...args) {
          send('console', { level, text: args.map(formatArg).join(' ') });
          if (orig) orig.apply(console, args);
        };
      });
      window.addEventListener('error', (ev) => {
        send('error', { text: ev.message || 'Runtime error' });
      });
      window.addEventListener('unhandledrejection', (ev) => {
        send('error', { text: String(ev.reason || 'Unhandled promise rejection') });
      });
      window.__CRD_SANDBOX_SEND__ = send;
      window.__CRD_FORMAT_ARG__ = formatArg;
    })();
  `;

  if (mode === 'html') {
    const escapedBridge = bridgeScript.replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script>${escapedBridge}</script>
</head>
<body style="margin:0;">
${code}
<script>
  if (window.__CRD_SANDBOX_SEND__) {
    window.__CRD_SANDBOX_SEND__('done', { result: 'HTML/CSS/JS Preview Rendered' });
  }
</script>
</body>
</html>`;
  }

  const serializedCode = JSON.stringify(code).replace(/<\/script/gi, '<\\/script');
  const escapedBridge = bridgeScript.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <script>${escapedBridge}</script>
</head>
<body>
<script>
  (async function() {
    const send = window.__CRD_SANDBOX_SEND__;
    const fmt = window.__CRD_FORMAT_ARG__;
    const started = performance.now();
    try {
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      const fn = new AsyncFunction('crdMeta', ${serializedCode});
      const result = await fn({
        runtime: 'CRD_WEB_SANDBOX',
        zeroPiiPolicy: 'STRICT_100_PERCENT',
        physicalPaper: 0,
        manifestTarget: '${MANIFEST_FILE_NAME}'
      });
      const durationMs = Math.max(1, Math.round(performance.now() - started));
      send('done', {
        durationMs,
        result: result === undefined ? 'รันสคริปต์เสร็จสิ้น (ไม่มีค่า return)' : fmt(result)
      });
    } catch (err) {
      const durationMs = Math.max(1, Math.round(performance.now() - started));
      send('error', {
        durationMs,
        text: err && err.stack ? String(err.stack) : String(err)
      });
    }
  })();
</script>
</body>
</html>`;
}

export interface LiveScriptExternalDraft {
  key: number;
  mode: ScriptMode;
  intent: 'create' | 'update';
  componentId: string;
  title: string;
  summary: string;
  code: string;
}

export interface LiveScriptRunnerStudioProps {
  startBlank?: boolean;
  externalDraft?: LiveScriptExternalDraft | null;
}

export default function LiveScriptRunnerStudio({
  startBlank = false,
  externalDraft = null,
}: LiveScriptRunnerStudioProps = {}) {
  const { manifestState } = useBackendGatewayState();
  const [activeTab, setActiveTab] = useState<StudioTab>('runner');
  const [mode, setMode] = useState<ScriptMode>('javascript');
  const [componentId, setComponentId] = useState<string>(
    startBlank ? '' : SCRIPT_PRESETS[0].componentId
  );
  const [scriptTitle, setScriptTitle] = useState<string>(
    startBlank ? '' : SCRIPT_PRESETS[0].title
  );
  const [scriptSummary, setScriptSummary] = useState<string>(
    startBlank ? '' : SCRIPT_PRESETS[0].summary
  );
  const [code, setCode] = useState<string>(startBlank ? '' : SCRIPT_PRESETS[0].code);
  const lastDraftKeyRef = useRef<number | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [isSavingManifest, setIsSavingManifest] = useState(false);
  const [isLoadingManifest, setIsLoadingManifest] = useState(false);
  const [lastRunStatus, setLastRunStatus] = useState<'IDLE' | 'PASS' | 'ERROR'>('IDLE');
  const [lastRunDurationMs, setLastRunDurationMs] = useState<number | null>(null);
  const [lastSavedMeta, setLastSavedMeta] = useState<{ syncedAt: string; eventId?: string } | null>(
    null
  );
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [sandboxDoc, setSandboxDoc] = useState<string>('');
  const [sandboxKey, setSandboxKey] = useState<number>(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedSpec, setCopiedSpec] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeRunIdRef = useRef<string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const piiWarnings = detectPotentialPii(code);
  const lineCount = code.split('\n').length;

  const appendLog = useCallback((level: ConsoleEntry['level'], text: string) => {
    const time = new Date().toLocaleTimeString('th-TH', {
      timeZone: 'Asia/Bangkok',
      hour12: false,
    });
    setConsoleLogs((prev) => [
      ...prev.slice(-99),
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        level,
        time,
        text,
      },
    ]);
  }, []);

  const stopExecution = useCallback(
    (reason?: string) => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      activeRunIdRef.current = null;
      setIsRunning(false);
      setSandboxDoc('');
      setSandboxKey((k) => k + 1);
      if (reason) {
        appendLog('warn', reason);
      }
    },
    [appendLog]
  );

  useEffect(() => {
    if (!externalDraft || externalDraft.key === lastDraftKeyRef.current) return;
    lastDraftKeyRef.current = externalDraft.key;
    stopExecution();
    setMode(externalDraft.mode);
    setComponentId(externalDraft.componentId);
    setScriptTitle(externalDraft.title);
    setScriptSummary(externalDraft.summary);
    setCode(externalDraft.code);
    setConsoleLogs([]);
    setLastRunStatus('IDLE');
    setActiveTab('runner');
  }, [externalDraft, stopExecution]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const data = event.data;
      if (!data || data.source !== 'crd-script-sandbox') return;
      if (!activeRunIdRef.current || data.runId !== activeRunIdRef.current) return;

      if (data.type === 'console') {
        const level = ['log', 'info', 'warn', 'error'].includes(data.payload?.level)
          ? data.payload.level
          : 'log';
        appendLog(level, String(data.payload?.text ?? ''));
      } else if (data.type === 'done') {
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setIsRunning(false);
        setLastRunStatus('PASS');
        if (typeof data.payload?.durationMs === 'number') {
          setLastRunDurationMs(data.payload.durationMs);
        }
        appendLog('result', String(data.payload?.result ?? 'เสร็จสิ้น'));
      } else if (data.type === 'error') {
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setIsRunning(false);
        setLastRunStatus('ERROR');
        if (typeof data.payload?.durationMs === 'number') {
          setLastRunDurationMs(data.payload.durationMs);
        }
        appendLog('error', String(data.payload?.text ?? 'เกิดข้อผิดพลาดระหว่างรันสคริปต์'));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [appendLog]);

  const handleRunScript = () => {
    if (!code.trim()) {
      toast.error('กรุณาวางโค้ดสคริปต์ก่อนกดรัน');
      return;
    }

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    activeRunIdRef.current = runId;
    setConsoleLogs([]);
    setLastRunStatus('IDLE');
    setLastRunDurationMs(null);
    setIsRunning(true);
    appendLog(
      'system',
      `เริ่มต้น Sandbox (${mode === 'javascript' ? 'JavaScript ES2022' : 'HTML/CSS/JS Preview'}) · isolated iframe`
    );

    const doc = buildSandboxDocument(mode, code, runId);
    setSandboxKey((k) => k + 1);
    setSandboxDoc(doc);

    if (mode === 'javascript') {
      timeoutRef.current = window.setTimeout(() => {
        setLastRunStatus('ERROR');
        stopExecution(
          `หยุดการทำงานอัตโนมัติ: สคริปต์ใช้เวลาเกิน ${EXECUTION_TIMEOUT_MS / 1000} วินาที`
        );
        toast.error('สคริปต์ทำงานเกินเวลาที่กำหนด (8 วินาที) ระบบตัดการทำงานอัตโนมัติแล้ว');
      }, EXECUTION_TIMEOUT_MS);
    }
  };

  const handleApplyPreset = (preset: ScriptPreset) => {
    stopExecution();
    setMode(preset.mode);
    setComponentId(preset.componentId);
    setScriptTitle(preset.title);
    setScriptSummary(preset.summary);
    setCode(preset.code);
    setConsoleLogs([]);
    setLastRunStatus('IDLE');
    setActiveTab('runner');
    toast.info(`โหลดแม่แบบ "${preset.label}" พร้อมรันแล้ว`);
  };

  const handleSaveToManifest = async () => {
    if (!code.trim()) {
      toast.error('กรุณาวางโค้ดสคริปต์ก่อนบันทึก');
      return;
    }
    if (piiWarnings.length > 0) {
      toast.error(`บล็อกการส่งออกตามกฎ Zero-PII 100%: ${piiWarnings.join(' · ')}`);
      return;
    }

    const trimmedCode = code.slice(0, MAX_SCRIPT_CHARS);
    const cleanComponentId =
      componentId
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '-') || `CRD-SCRIPT-${Date.now().toString().slice(-4)}`;

    setIsSavingManifest(true);
    const safeSpec = sanitizeZeroPiiPayload({
      componentId: cleanComponentId,
      title: scriptTitle.trim() || 'สคริปต์พัฒนาบน CRD WEB',
      category: 'CRD_SCRIPT_RUNNER',
      gate: 'SANDBOX_ZERO_PII',
      summary:
        scriptSummary.trim() ||
        `สคริปต์ ${mode.toUpperCase()} (${lineCount} บรรทัด · สถานะรัน: ${lastRunStatus})`,
      rule: 'Isolated Iframe Sandbox · Zero-PII 100% · Physical Paper = 0',
      actionPrompt: trimmedCode,
      status: 'SAVED',
      result: lastRunStatus,
      uiPreviewData: {
        runtimeMode: mode,
        scriptSource: trimmedCode,
        lineCount,
        charCount: trimmedCode.length,
        lastRunStatus,
        lastRunDurationMs,
        zeroPiiVerified: true,
        physicalPaper: 0,
      },
    });

    const res = await sendToUserBackend('', {
      action: 'DEPLOY_EVOLVED_UI_DESIGN',
      event: 'SAVE_LIVE_SCRIPT_MANIFEST',
      componentId: cleanComponentId,
      title: safeSpec.title,
      spec: safeSpec,
    });
    setIsSavingManifest(false);

    if (res.success && res.manifestUpdated) {
      setLastSavedMeta({
        syncedAt: res.syncedAt || '',
        eventId: res.data?.eventId,
      });
      toast.success(
        `บันทึกสคริปต์ ${cleanComponentId} ลง ${MANIFEST_FILE_NAME} สำเร็จจริง (${res.latencyMs}ms)`
      );
    } else {
      toast.error(
        `บันทึกสคริปต์ลง ${MANIFEST_FILE_NAME} ไม่สำเร็จ: ${res.error || 'เซิร์ฟเวอร์ไม่ยืนยัน manifestUpdated'}`
      );
    }
  };

  const handleLoadFromManifest = async () => {
    setIsLoadingManifest(true);
    const res = await syncWork4Manifest();
    setIsLoadingManifest(false);
    if (res.success) {
      setActiveTab('saved');
      toast.success(
        `โหลดรายการโมดูลจาก ${MANIFEST_FILE_NAME} สำเร็จ (${res.manifestState?.modulesCount ?? 0} รายการ)`
      );
    } else {
      toast.error(`โหลด ${MANIFEST_FILE_NAME} ไม่สำเร็จ: ${res.error}`);
    }
  };

  const handleRestoreSavedModule = (mod: {
    componentId: string;
    title: string;
    summary?: string;
    uiPreviewData?: Record<string, unknown> | null;
  }) => {
    const preview = (mod.uiPreviewData || {}) as Record<string, unknown>;
    const restoredSource =
      typeof preview.scriptSource === 'string' && preview.scriptSource.trim()
        ? preview.scriptSource
        : `// โมดูลจาก ${MANIFEST_FILE_NAME}: ${mod.componentId}\nconsole.log(${JSON.stringify({
            componentId: mod.componentId,
            title: mod.title,
            summary: mod.summary || '',
          })});`;
    const restoredMode: ScriptMode = preview.runtimeMode === 'html' ? 'html' : 'javascript';

    stopExecution();
    setComponentId(mod.componentId);
    setScriptTitle(mod.title || mod.componentId);
    setScriptSummary(mod.summary || '');
    setMode(restoredMode);
    setCode(restoredSource);
    setActiveTab('runner');
    toast.success(`ดึงสคริปต์ ${mod.componentId} เข้าตัวแก้ไขพร้อมรันแล้ว`);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success('คัดลอกโค้ดสคริปต์แล้ว');
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopySpec = () => {
    navigator.clipboard.writeText(SYSTEM_SPEC_MARKDOWN);
    setCopiedSpec(true);
    toast.success('คัดลอกสเปก (Markdown) แล้ว');
    setTimeout(() => setCopiedSpec(false), 1800);
  };

  const handleDownloadScript = () => {
    const ext = mode === 'html' ? 'html' : 'js';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${componentId.toLowerCase()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const savedModules: Array<{
    componentId: string;
    title: string;
    category?: string;
    summary?: string;
    status?: string;
    syncedAt?: string | null;
    uiPreviewData?: Record<string, unknown> | null;
  }> = Array.isArray(manifestState?.modulesPreview) ? manifestState.modulesPreview : [];

  return (
    <div id="crd-script-runner" className="bento-card p-5 sm:p-7 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center bg-indigo-500/12 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 shadow-xs">
            <Terminal className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-foreground text-base sm:text-lg">
                Live Script Runner Studio
              </h3>
              <span className="text-[11px] font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                · วางโค้ดแล้วรันทันที + บันทึก {MANIFEST_FILE_NAME}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>รันใน Isolated Sandbox (ไม่แตะ Token/Auth)</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Zero-PII 100% Guard
              </span>
              {lastSavedMeta && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">
                    บันทึกล่าสุด: {lastSavedMeta.syncedAt}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Studio Tab Switch */}
        <div className="inline-flex items-center p-1 rounded-full bg-muted/70 border border-border/80 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('runner')}
            className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'runner'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Code2 className="h-3.5 w-3.5 text-indigo-500" />
            <span>วางโค้ด &amp; รัน</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'saved'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FolderSync className="h-3.5 w-3.5 text-emerald-500" />
            <span>ใน Manifest ({savedModules.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('spec')}
            className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'spec'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-500" />
            <span>สเปกระบบ (Spec)</span>
          </button>
        </div>
      </div>

      {/* TAB 1: RUNNER */}
      {activeTab === 'runner' && (
        <div className="space-y-4">
          {/* Presets & Runtime Selector Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {!startBlank ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> แม่แบบพร้อมรัน:
                </span>
                {SCRIPT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="bento-pill-btn h-8 px-3 text-xs font-medium text-foreground cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span>
                  {externalDraft
                    ? `โหลดจาก Smart First Script (${externalDraft.intent === 'create' ? 'สร้างใหม่' : 'อัปเดตเดิม'})`
                    : 'รอรับร่างโค้ดจาก Smart First Script ด้านบน หรือวางโค้ดของคุณเองโดยตรง'}
                </span>
              </div>
            )}

            <div className="inline-flex items-center p-1 rounded-full bg-muted/60 border border-border/80">
              <button
                type="button"
                onClick={() => {
                  stopExecution();
                  setMode('javascript');
                }}
                className={`h-7 px-3 rounded-full text-xs font-mono font-semibold cursor-pointer ${
                  mode === 'javascript'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                JavaScript
              </button>
              <button
                type="button"
                onClick={() => {
                  stopExecution();
                  setMode('html');
                }}
                className={`h-7 px-3 rounded-full text-xs font-mono font-semibold cursor-pointer ${
                  mode === 'html'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                HTML / CSS / JS
              </button>
            </div>
          </div>

          {/* Script Metadata Row (saved to 00_Project_Manifest.json) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground block">
                รหัสโมดูล (componentId)
              </label>
              <input
                type="text"
                value={componentId}
                onChange={(e) => setComponentId(e.target.value)}
                placeholder="CRD-SCRIPT-01"
                className="w-full h-9 px-3 rounded-xl bg-muted/45 border border-border text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground block">
                ชื่อสคริปต์พัฒนา
              </label>
              <input
                type="text"
                value={scriptTitle}
                onChange={(e) => setScriptTitle(e.target.value)}
                placeholder="ตั้งชื่อสคริปต์..."
                className="w-full h-9 px-3 rounded-xl bg-muted/45 border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground block">
                คำอธิบายสั้น (Zero-PII)
              </label>
              <input
                type="text"
                value={scriptSummary}
                onChange={(e) => setScriptSummary(e.target.value)}
                placeholder="สรุปหน้าที่ของสคริปต์..."
                className="w-full h-9 px-3 rounded-xl bg-muted/45 border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          {/* Zero-PII Warning Banner if PII pattern detected */}
          {piiWarnings.length > 0 && (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                <strong>คำเตือน Zero-PII 100%:</strong> {piiWarnings.join(' · ')} —
                ระบบจะบล็อกการบันทึกลง <code>{MANIFEST_FILE_NAME}</code> จนกว่าจะลบหรือปิดบังข้อมูลส่วนบุคคลออก
              </span>
            </div>
          )}

          {/* Split Editor + Output Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Code Editor Pane */}
            <div className="rounded-2xl border border-border/80 bg-[#0b101d] overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-300">
                <div className="flex items-center gap-2 font-mono">
                  <FileCode2 className="h-3.5 w-3.5 text-indigo-400" />
                  <span>{mode === 'javascript' ? 'script.js' : 'preview.html'}</span>
                  <span className="text-slate-500">
                    ({lineCount} บรรทัด · {code.length}/{MAX_SCRIPT_CHARS} ตัวอักษร)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-2 py-1 rounded-lg hover:bg-slate-800 text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                    title="คัดลอกโค้ด"
                  >
                    {copiedCode ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadScript}
                    className="px-2 py-1 rounded-lg hover:bg-slate-800 text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                    title="ดาวน์โหลดไฟล์สคริปต์"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopExecution();
                      setCode('');
                      setConsoleLogs([]);
                    }}
                    className="px-2 py-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                    title="ล้างโค้ด"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                placeholder={
                  mode === 'javascript'
                    ? '// วางโค้ด JavaScript ที่นี่ แล้วกด "รันสคริปต์ทันที"...'
                    : '<!-- วางโค้ด HTML / CSS / JS ที่นี่ แล้วกด "รันสคริปต์ทันที"... -->'
                }
                className="w-full h-72 sm:h-80 p-4 bg-transparent text-slate-100 font-mono text-xs leading-relaxed resize-y focus:outline-none"
              />
            </div>

            {/* Sandbox Preview & Console Output Pane */}
            <div className="rounded-2xl border border-border/80 bg-muted/35 dark:bg-slate-950/60 overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 bg-muted/65 dark:bg-slate-900/80 border-b border-border/75 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  {mode === 'html' ? (
                    <Eye className="h-3.5 w-3.5 text-indigo-500" />
                  ) : (
                    <Terminal className="h-3.5 w-3.5 text-emerald-500" />
                  )}
                  <span>
                    {mode === 'html' ? 'Live Sandbox Preview & Console' : 'Sandbox Console Output'}
                  </span>
                  {lastRunStatus === 'PASS' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      PASS{lastRunDurationMs != null ? ` (${lastRunDurationMs}ms)` : ''}
                    </span>
                  )}
                  {lastRunStatus === 'ERROR' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-rose-600 dark:text-rose-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      ERROR
                    </span>
                  )}
                </div>

                {consoleLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConsoleLogs([])}
                    className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    ล้างผลลัพธ์
                  </button>
                )}
              </div>

              {/* Sandboxed iframe (STRICT: allow-scripts ONLY, never allow-same-origin) */}
              {sandboxDoc && (
                <iframe
                  key={sandboxKey}
                  ref={iframeRef}
                  title="CRD WEB Isolated Script Sandbox"
                  sandbox="allow-scripts"
                  srcDoc={sandboxDoc}
                  className={
                    mode === 'html'
                      ? 'w-full h-48 bg-white border-b border-border/75'
                      : 'hidden'
                  }
                />
              )}

              {/* Console Log Stream (React text nodes only — zero innerHTML) */}
              <div className="flex-1 p-4 font-mono text-xs space-y-2 overflow-y-auto max-h-80 min-h-[18rem] bg-[#0b101d] text-slate-200">
                {consoleLogs.length === 0 ? (
                  <div className="text-slate-400 h-full flex flex-col items-center justify-center text-center py-10 space-y-1.5">
                    <Terminal className="h-5 w-5 text-indigo-400/80" />
                    <p>พร้อมรันโค้ดใน Isolated Sandbox</p>
                    <p className="text-[11px] text-slate-500">
                      กดปุ่ม &quot;รันสคริปต์ทันที&quot; เพื่อทดสอบผลลัพธ์ แล้วกด &quot;บันทึก 00_Project_Manifest.json&quot;
                    </p>
                  </div>
                ) : (
                  consoleLogs.map((entry) => (
                    <div
                      key={entry.id}
                      className={`rounded-lg px-2.5 py-1.5 whitespace-pre-wrap break-words border ${
                        entry.level === 'error'
                          ? 'bg-rose-500/12 border-rose-500/30 text-rose-300'
                          : entry.level === 'warn'
                          ? 'bg-amber-500/12 border-amber-500/30 text-amber-300'
                          : entry.level === 'result'
                          ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
                          : entry.level === 'system'
                          ? 'bg-indigo-500/12 border-indigo-500/25 text-indigo-300'
                          : 'bg-slate-900/70 border-slate-800 text-slate-200'
                      }`}
                    >
                      <span className="text-[10px] opacity-60 mr-2">[{entry.time}]</span>
                      <span className="uppercase text-[10px] font-bold mr-2 opacity-80">
                        {entry.level}
                      </span>
                      <span>{entry.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Primary Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunScript}
                disabled={isRunning}
                className="bento-pill-primary h-10 px-5 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isRunning ? 'กำลังรันใน Sandbox...' : 'รันสคริปต์ทันที'}</span>
              </button>

              {isRunning && (
                <button
                  type="button"
                  onClick={() => stopExecution('ผู้ใช้สั่งหยุดการทำงานของสคริปต์แล้ว')}
                  className="bento-pill-btn h-10 px-4 text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>หยุดรัน</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSaveToManifest}
                disabled={isSavingManifest || piiWarnings.length > 0}
                className="bento-pill-btn h-10 px-4 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {isSavingManifest
                    ? 'กำลังบันทึกลง Manifest...'
                    : `บันทึก ${MANIFEST_FILE_NAME}`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleLoadFromManifest}
                disabled={isLoadingManifest}
                className="bento-pill-btn h-10 px-4 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 ${
                    isLoadingManifest ? 'animate-spin' : ''
                  }`}
                />
                <span>โหลดจาก Manifest</span>
              </button>
            </div>

            <span className="text-[11px] font-mono text-muted-foreground">
              Sandbox: allow-scripts only · Timeout: 8s · Target: {MANIFEST_FILE_NAME}
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: SAVED MODULES IN 00_Project_Manifest.json */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              รายการโมดูลและสคริปต์ที่บันทึกอยู่ใน <code className="font-mono">{MANIFEST_FILE_NAME}</code> — กดดึงเข้าตัวแก้ไขเพื่อรันหรือปรับปรุงต่อได้ทันที
            </p>
            <button
              type="button"
              onClick={handleLoadFromManifest}
              disabled={isLoadingManifest}
              className="bento-pill-btn h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-indigo-500 ${isLoadingManifest ? 'animate-spin' : ''}`}
              />
              <span>ซิงค์รายการล่าสุด</span>
            </button>
          </div>

          {savedModules.length === 0 ? (
            <div className="rounded-2xl border border-border/75 bg-muted/35 p-8 text-center text-xs text-muted-foreground space-y-2">
              <p>ยังไม่มีรายการโมดูลในแคชปัจจุบัน — กด &quot;ซิงค์รายการล่าสุด&quot; เพื่อดึงจาก Google Apps Script Gateway</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {savedModules.map((mod) => (
                <div
                  key={mod.componentId}
                  className="rounded-2xl border border-border/80 bg-muted/30 p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {mod.componentId}
                      </code>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {mod.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-foreground truncate">
                      {mod.title}
                    </div>
                    {mod.summary && (
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {mod.summary}
                      </p>
                    )}
                    {mod.syncedAt && (
                      <div className="text-[10px] font-mono text-muted-foreground">
                        syncedAt: {mod.syncedAt}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreSavedModule(mod)}
                    className="bento-pill-primary h-8 px-3 text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    โหลดมารัน
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FULL SYSTEM SPECIFICATION */}
      {activeTab === 'spec' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              สเปกสถาปัตยกรรม ความปลอดภัย และสัญญาเชื่อมต่อ <code className="font-mono">{MANIFEST_FILE_NAME}</code> (commit <code className="font-mono">{SYNCED_REPO_META.commit}</code>)
            </p>
            <button
              type="button"
              onClick={handleCopySpec}
              className="bento-pill-primary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedSpec ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedSpec ? 'คัดลอกสเปกแล้ว!' : 'คัดลอกสเปก (Markdown)'}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#0b101d] border border-slate-800 p-4 sm:p-5 font-mono text-xs text-slate-200 overflow-x-auto max-h-96 overflow-y-auto">
            <pre className="whitespace-pre-wrap leading-relaxed">{SYSTEM_SPEC_MARKDOWN}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
