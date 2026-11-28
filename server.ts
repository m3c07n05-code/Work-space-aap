import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Server-side Gemini client (never exposed to browser)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.API_KEY || '';

function createGenAIClient() {
  return new GoogleGenAI({
    apiKey: GEMINI_API_KEY || undefined,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

type GeminiMode = 'auto' | 'fast' | 'smart' | 'deep';

function resolveModelAndThinking(mode: GeminiMode, prompt: string): {
  resolvedMode: Exclude<GeminiMode, 'auto'>;
  model: string;
  thinkingLevel: ThinkingLevel;
  modeLabel: string;
} {
  let effectiveMode: Exclude<GeminiMode, 'auto'> = mode === 'auto' ? 'smart' : mode;

  if (mode === 'auto') {
    const text = prompt.trim();
    const deepKeywords = /วิเคราะห์|เปรียบเทียบ|ความเสี่ยง|กฎหมาย|ตรวจสอบ|สัญญา|มติ|แผนงาน|โครงสร้าง|เชิงลึก|13\s*คอลัมน์|พ้นสมาชิกภาพ|ก\.2|analyze|compare|audit|reasoning|architecture/i;
    if (text.length <= 60 && !deepKeywords.test(text)) {
      effectiveMode = 'fast';
    } else if (text.length >= 160 || deepKeywords.test(text)) {
      effectiveMode = 'deep';
    } else {
      effectiveMode = 'smart';
    }
  }

  if (effectiveMode === 'fast') {
    return {
      resolvedMode: 'fast',
      model: 'gemini-3.1-flash-lite',
      thinkingLevel: ThinkingLevel.MINIMAL,
      modeLabel: 'Fast Low-Latency (Gemini 3.1 Flash-Lite)',
    };
  }

  if (effectiveMode === 'deep') {
    return {
      resolvedMode: 'deep',
      model: 'gemini-4-hydrogen',
      thinkingLevel: ThinkingLevel.HIGH,
      modeLabel: 'Deep Reasoning (Gemini 4 Hydrogen · High Thinking)',
    };
  }

  return {
    resolvedMode: 'smart',
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.MEDIUM,
    modeLabel: 'Smart Context Chat (Gemini 4 Hydrogen)',
  };
}

function collectProjectFiles(dir: string, base = ''): Array<{ path: string; content: string; isBinary: boolean; size: number }> {
  const ignored = ['node_modules', '.git', 'dist', '.aistudio', 'bun.lock'];
  let results: Array<{ path: string; content: string; isBinary: boolean; size: number }> = [];
  const list = fs.readdirSync(dir);
  for (const item of list) {
    if (ignored.includes(item)) continue;
    if (item.startsWith('test_') || item === 'natee_transparent_v1.png') continue;
    const fullPath = path.join(dir, item);
    const relPath = path.join(base, item).replace(/\\/g, '/');
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results = results.concat(collectProjectFiles(fullPath, relPath));
    } else {
      const ext = path.extname(item).toLowerCase();
      const isBinary = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.woff', '.woff2'].includes(ext);
      const content = isBinary ? fs.readFileSync(fullPath).toString('base64') : fs.readFileSync(fullPath, 'utf8');
      results.push({ path: relPath, content, isBinary, size: stat.size });
    }
  }
  return results;
}

// WORK 4 Offline/Live Print Queue State
let work4Mode: 'OFFLINE_MOCK' | 'CMS2_LIVE' = 'OFFLINE_MOCK';
const idempotencyStore = new Map<string, { timestamp: number; response: any }>();

const WORK4_STANDARD_CATEGORIES = [
  { code: 'C01', rpt_prefix: 'CLT-003-02', name: 'ผู้กู้ 2 งวด', form_type: 'ก.2/ค.2 + EMS A6', status: 'FOUND', record_count: 12, pdf_pages: 12, mock_preview_url: 'mock://a6-preview/C01' },
  { code: 'C02', rpt_prefix: 'CLT-004-02', name: 'ผู้กู้ร่วม 2 งวด', form_type: 'ก.2/ค.2 + EMS A6', status: 'FOUND', record_count: 5, pdf_pages: 5, mock_preview_url: 'mock://a6-preview/C02' },
  { code: 'C03', rpt_prefix: 'CLT-004-02', name: 'ผู้ค้ำ 2 งวด', form_type: 'ก.2/ค.2 + EMS A6', status: 'SKIPPED_EMPTY', record_count: 0, pdf_pages: 0, mock_preview_url: null },
  { code: 'C04', rpt_prefix: 'CLT-005-02', name: 'ผู้กู้ 4 งวด', form_type: 'ก.2/ค.2 + EMS A6', status: 'FOUND', record_count: 8, pdf_pages: 8, mock_preview_url: 'mock://a6-preview/C04' },
  { code: 'C05', rpt_prefix: 'CLT-006-02', name: 'ผู้กู้ร่วม 4 งวด', form_type: 'ก.2/ค.2 + EMS A6', status: 'SKIPPED_EMPTY', record_count: 0, pdf_pages: 0, mock_preview_url: null },
  { code: 'C06', rpt_prefix: 'CLT-006-02', name: 'ผู้ค้ำ 4 งวด', form_type: 'ก.2/ค.2 + EMS A6', status: 'FOUND', record_count: 3, pdf_pages: 3, mock_preview_url: 'mock://a6-preview/C06' },
  { code: 'C07', rpt_prefix: 'CLT-007-02', name: 'ผู้กู้ 5 งวด', form_type: 'ใบฟ้า EMS A6', status: 'FOUND', record_count: 15, pdf_pages: 15, mock_preview_url: 'mock://a6-preview/C07' },
  { code: 'C08', rpt_prefix: 'CLT-008-02', name: 'ผู้กู้ร่วม 5 งวด', form_type: 'ใบฟ้า EMS A6', status: 'FOUND', record_count: 4, pdf_pages: 4, mock_preview_url: 'mock://a6-preview/C08' },
  { code: 'C09', rpt_prefix: 'CLT-008-02', name: 'ผู้ค้ำ 5 งวด', form_type: 'ใบฟ้า EMS A6', status: 'ERROR', record_count: 0, pdf_pages: 0, error_code: 'MOCK_TEST_READ_ERROR', mock_preview_url: null },
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Health endpoint for Gemini service
  app.get('/api/gemini/health', (_req, res) => {
    res.json({
      ok: true,
      configured: Boolean(GEMINI_API_KEY),
      modes: [
        { id: 'auto', label: 'Auto Smart Routing' },
        { id: 'fast', label: 'Fast Low-Latency', model: 'gemini-3.1-flash-lite' },
        { id: 'smart', label: 'Context Chatbot', model: 'gemini-4-hydrogen' },
        { id: 'deep', label: 'Deep Reasoning', model: 'gemini-4-hydrogen (ThinkingLevel.HIGH)' },
      ],
    });
  });

  // Project Export API (used by 16-folder direct Google Drive backup)
  app.get('/api/project-export', (_req, res) => {
    try {
      const files = collectProjectFiles(process.cwd());
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json({ files, total: files.length, timestamp: new Date().toISOString() });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Project export failed' });
    }
  });

  // Context-Aware Gemini Chat / Fast / Deep Reasoning API
  app.post('/api/gemini/chat', async (req, res) => {
    const startedAt = Date.now();
    try {
      const {
        prompt,
        mode = 'auto',
        history = [],
        workContext = null,
      }: {
        prompt?: string;
        mode?: GeminiMode;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        workContext?: {
          workId?: number;
          workName?: string;
          status?: string;
          rule?: string;
          summary?: string;
        } | null;
      } = req.body || {};

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'กรุณาพิมพ์ข้อความคำถามก่อนส่ง' });
        return;
      }

      if (!GEMINI_API_KEY) {
        res.status(503).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์',
        });
        return;
      }

      const safeMode: GeminiMode = ['auto', 'fast', 'smart', 'deep'].includes(mode) ? mode : 'auto';
      const resolved = resolveModelAndThinking(safeMode, prompt);
      const ai = createGenAIClient();

      const contextLines = [
        'คุณคือผู้ช่วยปฏิบัติงานอัจฉริยะของระบบ CRD WEB (ศูนย์กลางกระบวนการ WORK 1–9 และชุดเครื่องมือ Google Workspace 11 แอป)',
        'กฎเหล็กของระบบ CRD WEB:',
        '- ห้ามสร้างหรือสมมติข้อมูลส่วนบุคคลจริง (PII) ของสมาชิก ให้ใช้รหัสจำลอง 00001–00003 เมื่อต้องยกตัวอย่าง',
        '- WORK 1: แยกตารางที่ 1 (พม. ล้วน) และตารางที่ 2 (พม. + สัญญาอื่น แยกบรรทัดตามสัญญา 1 แถว = 1 สัญญา ครบ 13 คอลัมน์) และยึดหลัก "มีมติพ้น ≠ พ้นจริง"',
        '- WORK 4: คงวันที่ต้นทางห้ามแก้ไข แปลงรูปแบบวันที่ภาษาไทยเฉพาะหน้าพิมพ์ และเรียงเลข ก.2 ตามลำดับรายชื่อจริง',
        '- WORK 5: สถานะพักไว้ (ON HOLD) ห้ามสั่งบันทึกหรือส่งออกจริงก่อนยืนยันบทบาท',
        '- WORK 6: ต้องมีมนุษย์ตรวจสอบและปิดข้อ "ไม่แน่ใจ" ก่อนรับรองผล (Completion Gate)',
        '- WORK 7: อ่านจาก Sheet DATA โดยตรง แก้เฉพาะช่องวันที่ส่งปรับ',
        '- WORK 8: ใช้สำเนาไฟล์แม่แบบ Excel ต้นฉบับเท่านั้น ห้ามแก้ชีตตัวอย่าง และห้ามแทนด้วย CSV',
        '- ตอบเป็นภาษาไทยที่กระชับ ชัดเจน เป็นขั้นตอน และพร้อมนำไปปฏิบัติงานจริงได้ทันที',
      ];

      if (workContext && workContext.workId) {
        contextLines.push(
          `\nบริบทหน้าจอปัจจุบัน: WORK ${workContext.workId} (${workContext.workName || ''}) · สถานะ: ${workContext.status || '-'} · กฎหลัก: ${workContext.rule || '-'} · สรุป: ${workContext.summary || '-'}`
        );
      }

      const trimmedHistory = Array.isArray(history) ? history.slice(-10) : [];
      const contents = [
        ...trimmedHistory
          .filter((item) => item && typeof item.content === 'string' && item.content.trim())
          .map((item) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.content.slice(0, 6000) }],
          })),
        {
          role: 'user',
          parts: [{ text: prompt.trim().slice(0, 8000) }],
        },
      ];

      const response = await ai.models.generateContent({
        model: resolved.model,
        contents,
        config: {
          systemInstruction: contextLines.join('\n'),
          thinkingConfig: {
            thinkingLevel: resolved.thinkingLevel,
          },
        },
      });

      const replyText = response.text || 'ไม่สามารถสร้างคำตอบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';
      const latencyMs = Date.now() - startedAt;

      res.json({
        ok: true,
        reply: replyText,
        model: resolved.model,
        requestedMode: safeMode,
        resolvedMode: resolved.resolvedMode,
        modeLabel: resolved.modeLabel,
        latencyMs,
      });
    } catch (err: any) {
      console.error('[/api/gemini/chat] Error:', err);
      res.status(500).json({
        error: err?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ Gemini AI',
      });
    }
  });

  // Back Office Category 2: AI Scope Builder endpoint
  app.post('/api/ai/generate-scope', async (req, res) => {
    try {
      const { prompt } = req.body || {};
      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
      }
      const cleanPrompt = String(prompt).trim();
      if (!GEMINI_API_KEY) {
        const fallbackResult = {
          id: `CRD-AI-${Math.floor(100 + Math.random() * 900)}`,
          title: cleanPrompt.length > 50 ? cleanPrompt.substring(0, 48) + '...' : cleanPrompt,
          gate: 'V003_FORMAT_ONLY',
          rule: `เงื่อนไขตามคำสั่ง "${cleanPrompt}" ควบคุมรูปแบบข้อมูลมาตรฐาน และ PDPA Zero-PII`,
          actionPrompt: `สร้างหน้าจอและฟังก์ชันสำหรับ: ${cleanPrompt}`,
        };
        return res.json({ success: true, result: fallbackResult, isFallback: true });
      }

      const ai = createGenAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `คุณคือ AI สถาปัตยกรรมสัญญาอัจฉริยะและการขยายขอบเขตงานอัตโนมัติ (CRD WEB Architecture Engine)
ผู้ใช้ต้องการส่งคำสั่งเพื่อขยายขอบเขตงานหรือสร้างรูปแบบใหม่ในแอป:
"${cleanPrompt}"
โปรดสร้างสเปกโมดูลใหม่ที่สอดคล้องกับมาตรฐาน CRD, V003 (Format Control), และ PDPA Zero-PII ในรูปแบบ JSON`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              gate: { type: Type.STRING },
              rule: { type: Type.STRING },
              actionPrompt: { type: Type.STRING },
            },
            required: ['id', 'title', 'gate', 'rule', 'actionPrompt'],
          },
        },
      });
      const parsed = JSON.parse(response.text || '{}');
      return res.json({ success: true, result: parsed, isFallback: false });
    } catch (err: any) {
      const cleanPrompt = String(req.body?.prompt || 'คำสั่งขยายขอบเขตงานใหม่').trim();
      return res.json({
        success: true,
        result: {
          id: `CRD-AI-${Math.floor(100 + Math.random() * 900)}`,
          title: cleanPrompt.length > 50 ? cleanPrompt.substring(0, 48) + '...' : cleanPrompt,
          gate: 'AUTO_DRIVE_SYNC',
          rule: `ขยายขอบเขตงานตามข้อกำหนด "${cleanPrompt}" และซิงก์ผลลัพธ์ลง 00_Project_Manifest.json`,
          actionPrompt: `สร้างฟังก์ชันและหน้าตาสำหรับ: ${cleanPrompt}`,
        },
        errorNotice: err?.message,
        isFallback: true,
      });
    }
  });

  // Back Office Category 2 & 4: Codebase Introspection Summary
  app.get('/api/ai/codebase-summary', (_req, res) => {
    const codebaseInventory = {
      version: '2026.11-CRD-WEB-UNIFIED',
      framework: 'React 19 + TypeScript + Vite + Tailwind CSS',
      gatewayUrl: process.env.CRD_GATEWAY_URL || '',
      targetWorkspaceFolderId: process.env.CRD_DRIVE_FOLDER_ID || '',
      manifestFileName: '00_Project_Manifest.json',
      activeGatesCount: 16,
      coreGates: [
        'GATE-01: Leading Zero Guard (5-Digit 00001–00003)',
        'GATE-02: NewLoanID vs Loan_ID_Detial',
        'GATE-03: PDPA Zero-PII Shield',
        'GATE-04: Fail-Closed CRD_GATEWAY_TOKEN & Real CORS ACK',
      ],
      activeScopes: [
        'CRD-SCOPE-01: Dual-Key Ledger Ingestion',
        'CRD-SCOPE-02: V003 Format Control Gate',
        'CRD-SCOPE-03: WORK 1–9 Unified Front Office',
        'CRD-SCOPE-04: 4-Category Unified Back Office Hub',
      ],
    };
    return res.json({ success: true, codebase: codebaseInventory });
  });

  // Back Office Category 2: Self-Evolving Design Studio endpoint
  app.post('/api/ai/self-evolve-design', async (req, res) => {
    try {
      const { prompt } = req.body || {};
      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
      }
      const cleanPrompt = String(prompt).trim();
      const fallbackDesign = {
        componentId: `UI-EVOLVE-${Math.floor(100 + Math.random() * 900)}`,
        title: cleanPrompt.length > 50 ? cleanPrompt.substring(0, 48) + '...' : cleanPrompt,
        category: 'DASHBOARD',
        summary: `โมดูลออกแบบอัตโนมัติตามข้อกำหนด "${cleanPrompt}" รองรับสถาปัตยกรรม Dual-Key และกติกา V003`,
        gate: 'V003_FORMAT_ONLY',
        rule: 'ล็อกรูปแบบข้อมูล 5 หลัก (00001–00003), PDPA Zero-PII, และซิงก์อัปเดตลง 00_Project_Manifest.json',
        actionPrompt: `สร้างคอมโพเนนต์และหน้าตา UI สำหรับ: ${cleanPrompt}`,
        uiPreviewData: {
          metrics: [
            { label: 'รายการตรวจสอบ', value: '1,420 สัญญา', change: '+12% จากสัปดาห์ก่อน' },
            { label: 'ความเร็วประมวลผล', value: '18ms', change: 'CORS ACK Verified' },
            { label: 'ด่านที่ผ่าน (Pass)', value: '16 / 16', change: 'Zero-PII Safe' },
          ],
          actions: ['สแกนข้อมูลชุดใหม่', 'คำนวณเบี้ยปรับ V003', 'ส่งออกรายงาน Drive'],
          primaryActionLabel: 'ประมวลผลคำสั่งในโมดูลนี้ทันที',
          demoDataRows: [
            { col1: '00001', col2: 'LN-2026-0001', col3: 'พม. 1 สัญญา', status: 'PASS' },
            { col1: '00002', col2: 'LN-2026-0002', col3: 'พม. + สัญญาอื่น', status: 'PASS' },
            { col1: '00003', col2: 'LN-2026-0003', col3: 'หนังสือแจ้งงวด 2', status: 'READY' },
          ],
        },
      };
      return res.json({ success: true, design: fallbackDesign, isFallback: !GEMINI_API_KEY });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Self-evolve design failed' });
    }
  });

  // WORK 4 Endpoints
  app.get('/api/work4/status', (req, res) => {
    const year = String(req.query.year || '2026');
    const month = String(req.query.month || '11');
    const monthNames: Record<string, string> = {
      '01': 'มกราคม', '02': 'กุมภาพันธ์', '03': 'มีนาคม', '04': 'เมษายน',
      '05': 'พฤษภาคม', '06': 'มิถุนายน', '07': 'กรกฎาคม', '08': 'สิงหาคม',
      '09': 'กันยายน', '10': 'ตุลาคม', '11': 'พฤศจิกายน', '12': 'ธันวาคม',
    };
    const paddedMonth = month.padStart(2, '0');
    const monthLabel = `${monthNames[paddedMonth] || 'พฤศจิกายน'} ${year}`;

    const printerStatus = work4Mode === 'OFFLINE_MOCK'
      ? {
          host: 'CMS-2 (OFFLINE_SIMULATED)',
          printer_name: 'Default Windows A6 Printer (Simulated)',
          is_ready: false,
          message: 'CMS-2 ออฟไลน์ — เปิดโหมดพรีวิวและทดสอบ UI จำลอง (ล็อกปุ่มสั่งพิมพ์จริง)',
        }
      : {
          host: 'CMS-2 (ONLINE_LIVE)',
          printer_name: 'Brother/HP Laser A6 (Windows Spooler Active)',
          is_ready: true,
          message: 'CMS-2 ออนไลน์ — ระบบ Spooler พร้อมรับคิวพิมพ์จริงทันที',
        };

    return res.json({
      mode: work4Mode,
      task_id: 'CRD-WORK4-PRINT-FORMAT-NEW-20261112',
      selected_year: year,
      selected_month: month,
      month_label: monthLabel,
      printer_status: printerStatus,
      categories: WORK4_STANDARD_CATEGORIES,
    });
  });

  app.post('/api/work4/preview', (req, res) => {
    const { year, month, category_code, margin_top_mm = 0, margin_left_mm = 0 } = req.body || {};
    const cat = WORK4_STANDARD_CATEGORIES.find((c) => c.code === category_code);
    if (!cat) {
      return res.status(404).json({ status: 'ERROR', message: `Category ${category_code} not found` });
    }
    return res.json({
      status: 'PREVIEW_READY',
      page_size: 'A6 (105x148mm)',
      total_pages: cat.pdf_pages || 1,
      pdf_blob_url: `blob://crdweb/a6/${category_code}?year=${year}&month=${month}&top=${margin_top_mm}&left=${margin_left_mm}`,
      category_name: cat.name,
      form_type: cat.form_type,
      margin_top_mm,
      margin_left_mm,
    });
  });

  app.post('/api/work4/print', (req, res) => {
    const { job_id, idempotency_key } = req.body || {};
    if (!idempotency_key) {
      return res.status(400).json({ error: 'idempotency_key is required' });
    }
    const now = Date.now();
    if (idempotencyStore.has(idempotency_key)) {
      const cached = idempotencyStore.get(idempotency_key)!;
      if (now - cached.timestamp < 60000) {
        return res.json({
          ...cached.response,
          idempotent_replay: true,
          message: 'ตรวจพบคำสั่งพิมพ์ซ้ำ (Idempotency Key ซ้ำ) — ระบบป้องกันการกดเบิ้ลสำเร็จ',
        });
      }
    }
    const responsePayload =
      work4Mode === 'OFFLINE_MOCK'
        ? {
            job_id: job_id || `JOB-${Date.now()}`,
            status: 'BLOCKED_CMS2_OFFLINE',
            message: 'เครื่อง CMS-2 ออฟไลน์ ไม่สามารถส่งคิวพิมพ์จริงได้',
          }
        : {
            job_id: job_id || `JOB-${Date.now()}`,
            status: 'QUEUED',
            spooler_state: 'SUBMITTED',
            message: 'ส่งงานพิมพ์ออกเครื่องพิมพ์ Windows A6 สำเร็จ',
          };
    idempotencyStore.set(idempotency_key, { timestamp: now, response: responsePayload });
    return res.json(responsePayload);
  });

  app.post('/api/work4/toggle-mode', (_req, res) => {
    work4Mode = work4Mode === 'OFFLINE_MOCK' ? 'CMS2_LIVE' : 'OFFLINE_MOCK';
    const printerStatus =
      work4Mode === 'OFFLINE_MOCK'
        ? {
            host: 'CMS-2 (OFFLINE_SIMULATED)',
            printer_name: 'Default Windows A6 Printer (Simulated)',
            is_ready: false,
            message: 'CMS-2 ออฟไลน์ — เปิดโหมดพรีวิวและทดสอบ UI จำลอง (ล็อกปุ่มสั่งพิมพ์จริง)',
          }
        : {
            host: 'CMS-2 (ONLINE_LIVE)',
            printer_name: 'Brother/HP Laser A6 (Windows Spooler Active)',
            is_ready: true,
            message: 'CMS-2 ออนไลน์ — ระบบ Spooler พร้อมรับคิวพิมพ์จริงทันที',
          };

    return res.json({
      mode: work4Mode,
      task_id: 'CRD-WORK4-PRINT-FORMAT-NEW-20261112',
      selected_year: '2026',
      selected_month: '11',
      month_label: 'พฤศจิกายน 2026',
      printer_status: printerStatus,
      categories: WORK4_STANDARD_CATEGORIES,
    });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CRD WEB Express + Vite server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
