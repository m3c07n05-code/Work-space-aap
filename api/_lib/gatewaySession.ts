import crypto from 'node:crypto';
import { isHttpsRequest, jsonResponse, parseCookies, readJsonObject } from './http.js';
import {
  findZeroPiiViolation,
  looksLikeHtmlOrLoginRedirect,
  validateExternalHttpsUrl,
} from './security.js';

export const GATEWAY_COOKIE_NAME = 'crd_gw_sid';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const EIGHT_HOURS_MS = 8 * 60 * 60 * 1000;

interface GatewaySessionPayload {
  v: 1;
  jti: string;
  token: string;
  endpointUrl: string;
  endpointHost: string;
  syncedAt: string;
  eventId: string;
  verifiedAt: string;
  exp: number;
}

export interface GatewaySessionDeps {
  fetchImpl?: typeof fetch;
  sessionSecret?: string;
  isServerless?: boolean;
}

const revokedJtis = new Set<string>();
let ephemeralDevKey: Buffer | null = null;

function isVercelRuntime(override?: boolean): boolean {
  if (override !== undefined) return override;
  return (
    process.env.VERCEL === '1' ||
    Boolean(process.env.VERCEL_ENV) ||
    process.env.CRD_REQUIRE_SESSION_SECRET === '1'
  );
}

export function getGatewaySessionStatus(deps: GatewaySessionDeps = {}): {
  statelessCookieReady: boolean;
  mode: 'aes-256-gcm-env' | 'ephemeral-dev' | 'fallback-cors-required';
} {
  const configuredSecret = (
    deps.sessionSecret !== undefined
      ? deps.sessionSecret
      : process.env.GATEWAY_SESSION_SECRET || process.env.CRD_SESSION_SECRET || ''
  ).trim();

  if (configuredSecret.length >= 16) {
    return { statelessCookieReady: true, mode: 'aes-256-gcm-env' };
  }

  if (isVercelRuntime(deps.isServerless)) {
    return { statelessCookieReady: false, mode: 'fallback-cors-required' };
  }

  return { statelessCookieReady: true, mode: 'ephemeral-dev' };
}

function resolveCipherKey(deps: GatewaySessionDeps = {}): Buffer | null {
  const configuredSecret = (
    deps.sessionSecret !== undefined
      ? deps.sessionSecret
      : process.env.GATEWAY_SESSION_SECRET || process.env.CRD_SESSION_SECRET || ''
  ).trim();

  if (configuredSecret.length >= 16) {
    return crypto.createHash('sha256').update(configuredSecret, 'utf8').digest();
  }

  if (isVercelRuntime(deps.isServerless)) {
    return null;
  }

  if (!ephemeralDevKey) {
    ephemeralDevKey = crypto.randomBytes(32);
  }
  return ephemeralDevKey;
}

function sealSessionCookie(payload: GatewaySessionPayload, key: Buffer): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

function openSessionCookie(rawCookie: string | undefined, key: Buffer | null): GatewaySessionPayload | null {
  if (!rawCookie || !key) return null;
  const parts = rawCookie.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return null;

  try {
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) return null;

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as GatewaySessionPayload;

    if (
      parsed.v !== 1 ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.token !== 'string' ||
      typeof parsed.endpointUrl !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp ||
      revokedJtis.has(parsed.jti)
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function buildCookieHeader(request: Request, value: string, maxAgeSeconds: number): string {
  const isHttps = isHttpsRequest(request);
  const attrs = [
    `${GATEWAY_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    'SameSite=Lax',
    ...(isHttps ? ['Secure'] : []),
  ];
  return attrs.join('; ');
}

function validateClientUrlWithThaiError(rawUrl: string): {
  valid: boolean;
  normalized: string;
  host: string;
  error?: string;
} {
  const check = validateExternalHttpsUrl(rawUrl);
  if (check.valid) {
    return { valid: true, normalized: check.url, host: check.host };
  }
  switch (check.code) {
    case 'EMPTY':
      return { valid: false, normalized: '', host: '', error: 'กรุณาระบุ Google Apps Script URL (/exec)' };
    case 'NOT_HTTPS':
      return { valid: false, normalized: '', host: '', error: 'Gateway URL ต้องเป็น HTTPS เท่านั้น' };
    case 'INTERNAL_HOST':
      return { valid: false, normalized: '', host: '', error: 'ไม่อนุญาตให้เชื่อมต่อไปยังโฮสต์ภายในระบบ' };
    default:
      return { valid: false, normalized: '', host: '', error: 'รูปแบบ URL ไม่ถูกต้อง' };
  }
}

export async function handleGatewaySessionGet(
  request: Request,
  deps: GatewaySessionDeps = {}
): Promise<Response> {
  const key = resolveCipherKey(deps);
  if (!key) {
    return jsonResponse({
      authenticated: false,
      fallback: true,
      code: 'SESSION_SECRET_UNCONFIGURED',
    });
  }

  const cookies = parseCookies(request.headers.get('cookie'));
  const session = openSessionCookie(cookies[GATEWAY_COOKIE_NAME], key);
  if (!session) {
    return jsonResponse({ authenticated: false });
  }

  return jsonResponse({
    authenticated: true,
    verifiedAt: session.verifiedAt,
    syncedAt: session.syncedAt,
    eventId: session.eventId,
    endpointHost: session.endpointHost,
  });
}

export async function handleGatewayLoginPost(
  request: Request,
  deps: GatewaySessionDeps = {}
): Promise<Response> {
  const startedAt = Date.now();
  const key = resolveCipherKey(deps);
  if (!key) {
    return jsonResponse(
      {
        ok: false,
        fallback: true,
        code: 'SESSION_SECRET_UNCONFIGURED',
        error: 'GATEWAY_SESSION_SECRET is not configured on serverless runtime.',
      },
      503
    );
  }

  const bodyResult = await readJsonObject(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: 'รูปแบบข้อมูลคำขอไม่ถูกต้อง (Invalid JSON)' }, 400);
  }

  const {
    token,
    endpointUrl,
    rememberDevice = true,
    workspaceId = '1RvGehvlDrPTaR9JvQgCcFPqiQbRE8_yn',
    targetManifest = '00_Project_Manifest.json',
  } = bodyResult.data;

  const cleanToken = String(token || '').trim();
  if (cleanToken.length < 4) {
    return jsonResponse({ error: 'กรุณาใส่โทเคนอย่างน้อย 4 ตัวอักษร' }, 400);
  }

  const urlCheck = validateClientUrlWithThaiError(String(endpointUrl || ''));
  if (!urlCheck.valid) {
    return jsonResponse({ error: urlCheck.error || 'รูปแบบ URL ไม่ถูกต้อง' }, 400);
  }

  const fetchImpl = deps.fetchImpl || fetch;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const upstream = await fetchImpl(urlCheck.normalized, {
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

    const contentType = upstream.headers.get('content-type') || '';
    const rawText = await upstream.text();
    if (!rawText.trim()) {
      return jsonResponse({ error: `เซิร์ฟเวอร์ตอบกลับค่าว่าง (HTTP ${upstream.status})` }, 502);
    }

    if (looksLikeHtmlOrLoginRedirect(contentType, rawText)) {
      return jsonResponse(
        {
          error: `เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON (HTTP ${upstream.status}) กรุณาตรวจสอบลิงก์ /exec หรือสิทธิ์ Anyone`,
        },
        502
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return jsonResponse(
        {
          error: `เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON (HTTP ${upstream.status}) กรุณาตรวจสอบลิงก์ /exec หรือสิทธิ์ Anyone`,
        },
        502
      );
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
      return jsonResponse(
        {
          error:
            (typeof parsed.error === 'string' && parsed.error) ||
            (typeof parsed.message === 'string' && parsed.message) ||
            'GAS ปฏิเสธการยืนยันตัวตน (กรุณาตรวจสอบโทเคนหรือสิทธิ์ Deploy ของ /exec)',
        },
        401
      );
    }

    const syncedAt =
      (typeof parsed.syncedAt === 'string' && parsed.syncedAt.trim()) ||
      (typeof parsed.serverTimeIso === 'string' && parsed.serverTimeIso.trim()) ||
      (typeof parsed.timestamp === 'string' && parsed.timestamp.trim()) ||
      new Date().toISOString();
    const eventId =
      (typeof parsed.eventId === 'string' && parsed.eventId.trim()) || `PING-${Date.now()}`;
    const verifiedAt = new Date().toISOString();
    const ttlMs = rememberDevice ? THIRTY_DAYS_MS : EIGHT_HOURS_MS;
    const maxAgeSeconds = Math.floor(ttlMs / 1000);

    const sealed = sealSessionCookie(
      {
        v: 1,
        jti: crypto.randomBytes(16).toString('hex'),
        token: cleanToken,
        endpointUrl: urlCheck.normalized,
        endpointHost: urlCheck.host,
        syncedAt,
        eventId,
        verifiedAt,
        exp: Date.now() + ttlMs,
      },
      key
    );

    if (Buffer.byteLength(sealed, 'utf8') > 3500) {
      return jsonResponse({ error: 'ความยาวโทเคนหรือ URL เกินขนาดคุกกี้ปลอดภัย' }, 400);
    }

    return jsonResponse(
      {
        success: true,
        manifestUpdated: true,
        syncedAt,
        eventId,
        latencyMs: Math.max(1, Date.now() - startedAt),
        endpointHost: urlCheck.host,
        raw: parsed,
      },
      200,
      { 'Set-Cookie': buildCookieHeader(request, sealed, maxAgeSeconds) }
    );
  } catch (err: unknown) {
    return jsonResponse(
      {
        error:
          err instanceof Error && err.name === 'AbortError'
            ? 'หมดเวลารอการตอบกลับจาก GAS Gateway (/exec)'
            : err instanceof Error
              ? err.message
              : 'เชื่อมต่อ GAS Gateway ไม่สำเร็จ',
      },
      502
    );
  }
}

export async function handleGatewayLogoutPost(
  request: Request,
  deps: GatewaySessionDeps = {}
): Promise<Response> {
  const key = resolveCipherKey(deps);
  const cookies = parseCookies(request.headers.get('cookie'));
  const session = openSessionCookie(cookies[GATEWAY_COOKIE_NAME], key);
  if (session) {
    if (revokedJtis.size > 5000) revokedJtis.clear();
    revokedJtis.add(session.jti);
  }

  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildCookieHeader(request, '', 0) }
  );
}

export async function handleGatewayDispatchPost(
  request: Request,
  deps: GatewaySessionDeps = {}
): Promise<Response> {
  const startedAt = Date.now();
  const key = resolveCipherKey(deps);
  if (!key) {
    return jsonResponse(
      {
        ok: false,
        fallback: true,
        code: 'SESSION_SECRET_UNCONFIGURED',
        error: 'GATEWAY_SESSION_SECRET is not configured on serverless runtime.',
      },
      503
    );
  }

  const cookies = parseCookies(request.headers.get('cookie'));
  const session = openSessionCookie(cookies[GATEWAY_COOKIE_NAME], key);
  if (!session) {
    return jsonResponse({ error: 'เซสชันหมดอายุ กรุณายืนยันโทเคนใหม่' }, 401);
  }

  const urlCheck = validateClientUrlWithThaiError(session.endpointUrl);
  if (!urlCheck.valid) {
    return jsonResponse({ error: urlCheck.error || 'Gateway endpoint ไม่ถูกต้อง' }, 400);
  }

  const bodyResult = await readJsonObject(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, 400);
  }

  const payload = bodyResult.data;
  const piiError = findZeroPiiViolation(payload);
  if (piiError) {
    return jsonResponse({ ok: false, code: 'ZERO_PII_VIOLATION', error: piiError }, 400);
  }

  const fetchImpl = deps.fetchImpl || fetch;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const upstream = await fetchImpl(urlCheck.normalized, {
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

    const contentType = upstream.headers.get('content-type') || '';
    const rawText = await upstream.text();
    if (!rawText.trim() || looksLikeHtmlOrLoginRedirect(contentType, rawText)) {
      return jsonResponse(
        { error: `เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${upstream.status})` },
        502
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return jsonResponse(
        { error: `เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${upstream.status})` },
        502
      );
    }

    const hasError =
      parsed.success === false ||
      parsed.ok === false ||
      parsed.manifestUpdated === false ||
      (typeof parsed.error === 'string' && parsed.error.trim().length > 0);
    const isAckOk = upstream.ok && !hasError && (parsed.success === true || parsed.ok === true);

    if (!isAckOk) {
      return jsonResponse(
        {
          error:
            (typeof parsed.error === 'string' && parsed.error) ||
            (typeof parsed.message === 'string' && parsed.message) ||
            'GAS ไม่ได้ยืนยันผลสำเร็จของคำสั่ง (Fail-Closed)',
        },
        502
      );
    }

    const syncedAt =
      (typeof parsed.syncedAt === 'string' && parsed.syncedAt.trim()) ||
      (typeof parsed.serverTimeIso === 'string' && parsed.serverTimeIso.trim()) ||
      (typeof parsed.timestamp === 'string' && parsed.timestamp.trim()) ||
      new Date().toISOString();
    const eventId =
      (typeof parsed.eventId === 'string' && parsed.eventId.trim()) || `EVT-${Date.now()}`;

    return jsonResponse({
      success: true,
      manifestUpdated: true,
      syncedAt,
      eventId,
      latencyMs: Math.max(1, Date.now() - startedAt),
      endpointHost: session.endpointHost,
      raw: parsed,
    });
  } catch (err: unknown) {
    return jsonResponse(
      {
        error: err instanceof Error ? err.message : 'ส่งคำสั่งไปยัง GAS Gateway ไม่สำเร็จ',
      },
      502
    );
  }
}
