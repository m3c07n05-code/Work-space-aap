import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { getVercelOidcToken } from '@vercel/oidc';
import { createGateway, generateText, type ModelMessage } from 'ai';
import { jsonResponse, readJsonObject } from './http.js';

export type GeminiMode = 'auto' | 'fast' | 'smart' | 'deep';
export type ReasoningLevel = 'minimal' | 'medium' | 'high';

export interface ResolvedGeminiRoute {
  resolvedMode: Exclude<GeminiMode, 'auto'>;
  gatewayModel: string;
  gatewayFallbackModels: string[];
  directModel: string;
  reasoning: ReasoningLevel;
  thinkingLevel: ThinkingLevel;
  modeLabel: string;
}

export interface GeminiHandlerDeps {
  generateViaGateway?: (params: {
    route: ResolvedGeminiRoute;
    system: string;
    messages: ModelMessage[];
    apiKey: string;
  }) => Promise<{ text: string; usage?: Record<string, unknown> }>;
  generateViaDirect?: (params: {
    route: ResolvedGeminiRoute;
    system: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    prompt: string;
    apiKey: string;
  }) => Promise<{ text: string }>;
  aiGatewayApiKey?: string;
  oidcToken?: string;
  geminiApiKey?: string;
}

const DEFAULT_GATEWAY_FAST_MODEL = 'google/gemini-3.1-flash-lite';
const DEFAULT_GATEWAY_SMART_MODEL = 'google/gemini-4-hydrogen';

function resolveGatewayModels(): {
  fastModel: string;
  smartModel: string;
  deepModel: string;
  fallbackModels: string[];
} {
  const fastModel = (process.env.AI_GATEWAY_FAST_MODEL || DEFAULT_GATEWAY_FAST_MODEL).trim();
  const smartModel = (
    process.env.AI_GATEWAY_SMART_MODEL ||
    process.env.AI_GATEWAY_MODEL ||
    DEFAULT_GATEWAY_SMART_MODEL
  ).trim();
  const deepModel = (process.env.AI_GATEWAY_DEEP_MODEL || smartModel).trim();
  const rawFallbacks = (process.env.AI_GATEWAY_FALLBACK_MODELS || 'google/gemini-3-flash,google/gemini-2.5-flash')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  return { fastModel, smartModel, deepModel, fallbackModels: rawFallbacks };
}

export function resolveModelAndThinking(mode: GeminiMode, prompt: string): ResolvedGeminiRoute {
  let effectiveMode: Exclude<GeminiMode, 'auto'> = mode === 'auto' ? 'smart' : mode;
  const models = resolveGatewayModels();

  if (mode === 'auto') {
    const text = prompt.trim();
    const deepKeywords =
      /วิเคราะห์|เปรียบเทียบ|ความเสี่ยง|กฎหมาย|ตรวจสอบ|สัญญา|มติ|แผนงาน|โครงสร้าง|เชิงลึก|13\s*คอลัมน์|พ้นสมาชิกภาพ|ก\.2|analyze|compare|audit|reasoning|architecture/i;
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
      gatewayModel: models.fastModel,
      gatewayFallbackModels: models.fallbackModels.filter((m) => m !== models.fastModel),
      directModel: 'gemini-3.1-flash-lite',
      reasoning: 'minimal',
      thinkingLevel: ThinkingLevel.MINIMAL,
      modeLabel: 'Fast Low-Latency (Gemini 3.1 Flash-Lite)',
    };
  }

  if (effectiveMode === 'deep') {
    return {
      resolvedMode: 'deep',
      gatewayModel: models.deepModel,
      gatewayFallbackModels: models.fallbackModels.filter((m) => m !== models.deepModel),
      directModel: 'gemini-4-hydrogen',
      reasoning: 'high',
      thinkingLevel: ThinkingLevel.HIGH,
      modeLabel: 'Deep Reasoning (Gemini 4 Hydrogen · High Thinking)',
    };
  }

  return {
    resolvedMode: 'smart',
    gatewayModel: models.smartModel,
    gatewayFallbackModels: models.fallbackModels.filter((m) => m !== models.smartModel),
    directModel: 'gemini-4-hydrogen',
    reasoning: 'medium',
    thinkingLevel: ThinkingLevel.MEDIUM,
    modeLabel: 'Smart Context Chat (Gemini 4 Hydrogen)',
  };
}

function buildSystemInstruction(
  workContext?: {
    workId?: number;
    workName?: string;
    status?: string;
    rule?: string;
    summary?: string;
  } | null
): string {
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

  return contextLines.join('\n');
}

async function resolveOidcToken(request?: Request, override?: string): Promise<string> {
  if (override !== undefined) return override.trim();
  const headerToken = request?.headers.get('x-vercel-oidc-token') || '';
  if (headerToken.trim()) return headerToken.trim();
  const envToken = process.env.VERCEL_OIDC_TOKEN || '';
  if (envToken.trim()) return envToken.trim();
  try {
    const token = await getVercelOidcToken();
    return String(token || '').trim();
  } catch {
    return '';
  }
}

function normalizeSecretValue(raw: string | undefined): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || /^(MY_GEMINI_API_KEY|MY_APP_URL|YOUR_.*_KEY|PLACEHOLDER)$/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export async function getGeminiCapabilities(
  request?: Request,
  deps: GeminiHandlerDeps = {}
): Promise<{
  aiGatewayConfigured: boolean;
  aiGatewayAuthMode: 'api_key' | 'oidc' | 'unconfigured';
  geminiDirectConfigured: boolean;
  configured: boolean;
  gatewayToken: string;
  directKey: string;
}> {
  const aiGatewayKey = normalizeSecretValue(
    deps.aiGatewayApiKey !== undefined ? deps.aiGatewayApiKey : process.env.AI_GATEWAY_API_KEY
  );
  const oidcToken = aiGatewayKey ? '' : await resolveOidcToken(request, deps.oidcToken);
  const directKey = normalizeSecretValue(
    deps.geminiApiKey !== undefined
      ? deps.geminiApiKey
      : process.env.GEMINI_API_KEY || process.env.API_KEY
  );

  const gatewayToken = aiGatewayKey || oidcToken;
  const aiGatewayAuthMode = aiGatewayKey ? 'api_key' : oidcToken ? 'oidc' : 'unconfigured';

  return {
    aiGatewayConfigured: Boolean(gatewayToken),
    aiGatewayAuthMode,
    geminiDirectConfigured: Boolean(directKey),
    configured: Boolean(gatewayToken || directKey),
    gatewayToken,
    directKey,
  };
}

export async function handleGeminiHealthGet(
  request?: Request,
  deps: GeminiHandlerDeps = {}
): Promise<Response> {
  const caps = await getGeminiCapabilities(request, deps);
  const models = resolveGatewayModels();

  return jsonResponse({
    ok: true,
    configured: caps.configured,
    providers: {
      aiGateway: {
        configured: caps.aiGatewayConfigured,
        authMode: caps.aiGatewayAuthMode,
      },
      geminiDirect: {
        configured: caps.geminiDirectConfigured,
      },
    },
    modes: [
      { id: 'auto', label: 'Auto Smart Routing' },
      { id: 'fast', label: 'Fast Low-Latency', model: models.fastModel },
      { id: 'smart', label: 'Context Chatbot', model: models.smartModel },
      { id: 'deep', label: 'Deep Reasoning', model: `${models.deepModel} (reasoning: high)` },
    ],
  });
}

async function defaultGatewayGenerate(params: {
  route: ResolvedGeminiRoute;
  system: string;
  messages: ModelMessage[];
  apiKey: string;
}): Promise<{ text: string; usage?: Record<string, unknown> }> {
  const gw = createGateway({
    apiKey: params.apiKey,
  });

  const result = await generateText({
    model: gw(params.route.gatewayModel),
    system: params.system,
    messages: params.messages,
    reasoning: params.route.reasoning,
    providerOptions: {
      gateway: {
        ...(params.route.gatewayFallbackModels.length > 0
          ? { models: params.route.gatewayFallbackModels }
          : {}),
        tags: ['crd-web', `mode:${params.route.resolvedMode}`],
      },
    },
    abortSignal: AbortSignal.timeout(25000),
  });

  return {
    text: result.text,
    usage: result.usage as unknown as Record<string, unknown>,
  };
}

async function defaultDirectGenerate(params: {
  route: ResolvedGeminiRoute;
  system: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  prompt: string;
  apiKey: string;
}): Promise<{ text: string }> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const contents = [
    ...params.history.map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content.slice(0, 6000) }],
    })),
    {
      role: 'user',
      parts: [{ text: params.prompt.slice(0, 8000) }],
    },
  ];

  const response = await ai.models.generateContent({
    model: params.route.directModel,
    contents,
    config: {
      systemInstruction: params.system,
      thinkingConfig: {
        thinkingLevel: params.route.thinkingLevel,
      },
    },
  });

  return { text: response.text || '' };
}

export async function handleGeminiChatPost(
  request: Request,
  deps: GeminiHandlerDeps = {}
): Promise<Response> {
  const startedAt = Date.now();
  const bodyResult = await readJsonObject(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, 400);
  }

  const {
    prompt,
    mode = 'auto',
    history = [],
    workContext = null,
  } = bodyResult.data as {
    prompt?: unknown;
    mode?: unknown;
    history?: unknown;
    workContext?: {
      workId?: number;
      workName?: string;
      status?: string;
      rule?: string;
      summary?: string;
    } | null;
  };

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return jsonResponse({ error: 'กรุณาพิมพ์ข้อความคำถามก่อนส่ง' }, 400);
  }

  const caps = await getGeminiCapabilities(request, deps);
  if (!caps.configured) {
    return jsonResponse(
      {
        ok: false,
        code: 'AI_UNCONFIGURED',
        error: 'ยังไม่ได้ตั้งค่า AI_GATEWAY_API_KEY (หรือ Vercel OIDC) / GEMINI_API_KEY บนเซิร์ฟเวอร์',
      },
      503
    );
  }

  const requestedModeRaw = String(mode || 'auto');
  const safeMode: GeminiMode = ['auto', 'fast', 'smart', 'deep'].includes(requestedModeRaw)
    ? (requestedModeRaw as GeminiMode)
    : 'auto';

  const cleanPrompt = prompt.trim().slice(0, 8000);
  const resolved = resolveModelAndThinking(safeMode, cleanPrompt);
  const systemInstruction = buildSystemInstruction(workContext);

  const normalizedHistory: Array<{ role: 'user' | 'assistant'; content: string }> = Array.isArray(history)
    ? history
        .slice(-10)
        .filter(
          (item): item is { role?: string; content: string } =>
            Boolean(item && typeof item === 'object' && typeof (item as { content?: unknown }).content === 'string') &&
            String((item as { content: string }).content).trim().length > 0
        )
        .map((item) => ({
          role: item.role === 'assistant' ? 'assistant' : 'user',
          content: item.content.slice(0, 6000),
        }))
    : [];

  const aiMessages: ModelMessage[] = [
    ...normalizedHistory.map((item) => ({
      role: item.role,
      content: item.content,
    })),
    {
      role: 'user',
      content: cleanPrompt,
    },
  ];

  const runGateway = deps.generateViaGateway || defaultGatewayGenerate;
  const runDirect = deps.generateViaDirect || defaultDirectGenerate;

  let gatewayError: unknown = null;

  if (caps.aiGatewayConfigured) {
    try {
      const gwRes = await runGateway({
        route: resolved,
        system: systemInstruction,
        messages: aiMessages,
        apiKey: caps.gatewayToken,
      });

      const replyText =
        (gwRes.text || '').trim() || 'ไม่สามารถสร้างคำตอบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';

      return jsonResponse({
        ok: true,
        reply: replyText,
        provider: 'vercel-ai-gateway',
        authMode: caps.aiGatewayAuthMode,
        model: resolved.gatewayModel,
        requestedMode: safeMode,
        resolvedMode: resolved.resolvedMode,
        modeLabel: resolved.modeLabel,
        ...(gwRes.usage ? { usage: gwRes.usage } : {}),
        latencyMs: Math.max(1, Date.now() - startedAt),
      });
    } catch (err: unknown) {
      gatewayError = err;
      const errMsg = err instanceof Error ? err.message : 'AI Gateway request failed';
      console.warn(`[/api/gemini/chat] AI Gateway fallback check: ${errMsg}`);
    }
  }

  if (caps.geminiDirectConfigured) {
    try {
      const directRes = await runDirect({
        route: resolved,
        system: systemInstruction,
        history: normalizedHistory,
        prompt: cleanPrompt,
        apiKey: caps.directKey,
      });

      const replyText =
        (directRes.text || '').trim() || 'ไม่สามารถสร้างคำตอบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';

      return jsonResponse({
        ok: true,
        reply: replyText,
        provider: gatewayError ? 'google-genai-failover' : 'google-genai-direct',
        model: resolved.directModel,
        requestedMode: safeMode,
        resolvedMode: resolved.resolvedMode,
        modeLabel: resolved.modeLabel,
        latencyMs: Math.max(1, Date.now() - startedAt),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อ Gemini AI';
      return jsonResponse({ error: message }, 502);
    }
  }

  const finalError =
    gatewayError instanceof Error
      ? gatewayError.message
      : 'เกิดข้อผิดพลาดในการเชื่อมต่อ Vercel AI Gateway';
  return jsonResponse({ error: finalError }, 502);
}
