import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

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

interface StoredGatewaySession {
  id: string;
  token: string;
  endpointUrl: string;
  endpointHost: string;
  syncedAt: string;
  eventId: string;
  verifiedAt: string;
  expiresAt: number;
}

const GATEWAY_COOKIE_NAME = 'crd_gw_sid';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const gatewaySessions = new Map<string, StoredGatewaySession>();

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      out[key] = val;
    }
  }
  return out;
}

function isSafeGatewayHttpsUrl(rawUrl: string): { valid: boolean; normalized: string; host: string; error?: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, normalized: '', host: '', error: 'กรุณาระบุ Google Apps Script URL (/exec)' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, normalized: '', host: '', error: 'Gateway URL ต้องเป็น HTTPS เท่านั้น' };
    }
    const host = parsed.hostname.toLowerCase();
    // SSRF Guard: block loopback, metadata, private IP ranges, and non-FQDN hosts
    const blockedHostPattern =
      /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[?::1\]?|172\.(1[6-9]|2\d|3[01])\.)/i;
    if (!host.includes('.') || blockedHostPattern.test(host) || host.endsWith('.local') || host.endsWith('.internal')) {
      return { valid: false, normalized: '', host: '', error: 'ไม่อนุญาตให้เชื่อมต่อไปยังโฮสต์ภายในระบบ' };
    }
    return { valid: true, normalized: parsed.toString(), host: parsed.host };
  } catch {
    return { valid: false, normalized: '', host: '', error: 'รูปแบบ URL ไม่ถูกต้อง' };
  }
}

function buildSessionCookieHeader(req: express.Request, sessionId: string, maxAgeSeconds: number): string {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').toLowerCase().includes('https');
  const attrs = [
    `${GATEWAY_COOKIE_NAME}=${encodeURIComponent(sessionId)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    ...(isHttps ? ['Secure'] : []),
  ];
  return attrs.join('; ');
}

function getActiveSession(req: express.Request): StoredGatewaySession | null {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[GATEWAY_COOKIE_NAME];
  if (!sid) return null;
  const session = gatewaySessions.get(sid);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    gatewaySessions.delete(sid);
    return null;
  }
  return session;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // 1. Check remembered HttpOnly gateway session (returns non-secret metadata only)
  app.get('/api/gateway/session', (req, res) => {
    const session = getActiveSession(req);
    if (!session) {
      res.json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      verifiedAt: session.verifiedAt,
      syncedAt: session.syncedAt,
      eventId: session.eventId,
      endpointHost: session.endpointHost,
      endpointUrl: session.endpointUrl,
    });
  });

  // 2. Fail-closed login verification + optional 30-day HttpOnly session cookie
  app.post('/api/gateway/login', async (req, res) => {
    const startedAt = Date.now();
    try {
      const {
        token,
        endpointUrl,
        rememberDevice = true,
        workspaceId = '1RvGehvlDrPTaR9JvQgCcFPqiQbRE8_yn',
        targetManifest = '00_Project_Manifest.json',
      } = req.body || {};

      const cleanToken = String(token || '').trim();
      if (cleanToken.length < 4) {
        res.status(400).json({ error: 'กรุณาใส่โทเคนอย่างน้อย 4 ตัวอักษร' });
        return;
      }

      const urlCheck = isSafeGatewayHttpsUrl(endpointUrl);
      if (!urlCheck.valid) {
        res.status(400).json({ error: urlCheck.error });
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const upstream = await fetch(urlCheck.normalized, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'PING',
          gatewayToken: cleanToken,
          workspaceId,
          targetManifest,
          zeroPii: true,
          aiFinancialMath: false,
          requestedAt: new Date().toISOString(),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const rawText = await upstream.text();
      if (!rawText.trim()) {
        res.status(502).json({ error: `เซิร์ฟเวอร์ตอบกลับค่าว่าง (HTTP ${upstream.status})` });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: `เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON (HTTP ${upstream.status}) กรุณาตรวจสอบลิงก์ /exec หรือสิทธิ์ Anyone`,
        });
        return;
      }

      const statusText = typeof parsed.status === 'string' ? parsed.status.trim().toUpperCase() : '';
      const hasError =
        parsed.success === false ||
        parsed.ok === false ||
        parsed.authorized === false ||
        (typeof parsed.error === 'string' && parsed.error.trim().length > 0);
      const isPingVerified =
        upstream.ok &&
        !hasError &&
        (parsed.success === true ||
          parsed.ok === true ||
          statusText === 'CONNECTED' ||
          statusText === 'ONLINE');

      if (!isPingVerified) {
        res.status(401).json({
          error:
            (typeof parsed.error === 'string' && parsed.error) ||
            (typeof parsed.message === 'string' && parsed.message) ||
            'GAS ปฏิเสธการยืนยันตัวตน (กรุณาตรวจสอบโทเคนหรือสิทธิ์ Deploy ของ /exec)',
        });
        return;
      }

      const syncedAt =
        (typeof parsed.syncedAt === 'string' && parsed.syncedAt.trim()) ||
        (typeof parsed.serverTimeIso === 'string' && parsed.serverTimeIso.trim()) ||
        (typeof parsed.timestamp === 'string' && parsed.timestamp.trim()) ||
        new Date().toISOString();
      const eventId =
        (typeof parsed.eventId === 'string' && parsed.eventId.trim()) ||
        `PING-${Date.now()}`;

      const sid = crypto.randomBytes(32).toString('hex');
      const maxAgeSeconds = rememberDevice ? 30 * 24 * 60 * 60 : 8 * 60 * 60;
      const verifiedAt = new Date().toISOString();
      gatewaySessions.set(sid, {
        id: sid,
        token: cleanToken,
        endpointUrl: urlCheck.normalized,
        endpointHost: urlCheck.host,
        syncedAt,
        eventId,
        verifiedAt,
        expiresAt: Date.now() + (rememberDevice ? THIRTY_DAYS_MS : 8 * 60 * 60 * 1000),
      });

      res.setHeader('Set-Cookie', buildSessionCookieHeader(req, sid, maxAgeSeconds));
      res.json({
        success: true,
        manifestUpdated: true,
        syncedAt,
        eventId,
        latencyMs: Math.max(1, Date.now() - startedAt),
        endpointHost: urlCheck.host,
        raw: parsed,
      });
    } catch (err: any) {
      res.status(502).json({
        error:
          err?.name === 'AbortError'
            ? 'หมดเวลารอการตอบกลับจาก GAS Gateway (/exec)'
            : err?.message || 'เชื่อมต่อ GAS Gateway ไม่สำเร็จ',
      });
    }
  });

  // 3. Logout & clear HttpOnly session cookie
  app.post('/api/gateway/logout', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const sid = cookies[GATEWAY_COOKIE_NAME];
    if (sid) gatewaySessions.delete(sid);
    res.setHeader('Set-Cookie', buildSessionCookieHeader(req, '', 0));
    res.json({ ok: true });
  });

  // 4. Authenticated Work Dispatch using server-held token (never exposes raw token to browser)
  app.post('/api/gateway/dispatch', async (req, res) => {
    const startedAt = Date.now();
    const session = getActiveSession(req);
    if (!session) {
      res.status(401).json({ error: 'เซสชันหมดอายุ กรุณายืนยันโทเคนใหม่' });
      return;
    }

    try {
      const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const upstream = await fetch(session.endpointUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          ...payload,
          gatewayToken: session.token,
          zeroPii: true,
          aiFinancialMath: false,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const rawText = await upstream.text();
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: `เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${upstream.status})` });
        return;
      }

      const hasError =
        parsed.success === false ||
        parsed.ok === false ||
        parsed.manifestUpdated === false ||
        (typeof parsed.error === 'string' && parsed.error.trim().length > 0);
      const isAckOk = upstream.ok && !hasError && (parsed.success === true || parsed.ok === true);

      if (!isAckOk) {
        res.status(502).json({
          error:
            (typeof parsed.error === 'string' && parsed.error) ||
            (typeof parsed.message === 'string' && parsed.message) ||
            'GAS ไม่ได้ยืนยันผลสำเร็จของคำสั่ง (Fail-Closed)',
        });
        return;
      }

      const syncedAt =
        (typeof parsed.syncedAt === 'string' && parsed.syncedAt.trim()) ||
        (typeof parsed.serverTimeIso === 'string' && parsed.serverTimeIso.trim()) ||
        (typeof parsed.timestamp === 'string' && parsed.timestamp.trim()) ||
        new Date().toISOString();
      const eventId =
        (typeof parsed.eventId === 'string' && parsed.eventId.trim()) ||
        `EVT-${Date.now()}`;

      res.json({
        success: true,
        manifestUpdated: true,
        syncedAt,
        eventId,
        latencyMs: Math.max(1, Date.now() - startedAt),
        endpointHost: session.endpointHost,
        raw: parsed,
      });
    } catch (err: any) {
      res.status(502).json({
        error: err?.message || 'ส่งคำสั่งไปยัง GAS Gateway ไม่สำเร็จ',
      });
    }
  });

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
