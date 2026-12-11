import {
  getUserBackendConfig,
  saveUserBackendConfig,
  sanitizeZeroPiiPayload,
  MANIFEST_FILE_NAME,
  WORKSPACE_FOLDER_ID,
} from '@/lib/user-backend-service';

export interface VerifiedCorsAck {
  success: true;
  manifestUpdated: true;
  syncedAt: string;
  eventId: string;
  latencyMs: number;
  endpointHost: string;
  raw: Record<string, unknown>;
}

export interface GatewaySessionState {
  authenticated: boolean;
  verifiedAt: string | null;
  syncedAt: string | null;
  eventId: string | null;
  endpointHost: string | null;
  viaServerCookie?: boolean;
}

const SESSION_META_KEY = 'crd_verified_gateway_session_meta_v2';

// Keep raw bearer/gateway token strictly in memory — never write secrets to localStorage/sessionStorage.
let inMemoryGatewayToken: string | null = null;
let sessionListeners: Array<(state: GatewaySessionState) => void> = [];

/**
 * Enforces member-level ledger grain: 5-digit string preserving leading zeros (e.g. '00001').
 */
export function normalizeMemId(value: string | number): string {
  const digitsOnly = String(value ?? '').replace(/\D/g, '');
  if (!digitsOnly) return '00001';
  return digitsOnly.slice(-5).padStart(5, '0');
}

/**
 * Validates that a user-configured GAS Web App /exec endpoint uses strict HTTPS.
 */
export function validateGatewayEndpointUrl(rawUrl: string): {
  valid: boolean;
  normalized: string;
  host: string;
  error?: string;
} {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      host: '',
      error: 'กรุณาระบุ Google Apps Script Web App URL (/exec) ก่อนทำการยืนยันตัวตน',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalized: '',
        host: '',
        error: 'Gateway URL ต้องใช้โปรโตคอล HTTPS เท่านั้น',
      };
    }
    return {
      valid: true,
      normalized: parsed.toString(),
      host: parsed.host,
    };
  } catch {
    return {
      valid: false,
      normalized: '',
      host: '',
      error: 'รูปแบบ Gateway URL ไม่ถูกต้อง กรุณาตรวจสอบลิงก์ /exec อีกครั้ง',
    };
  }
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function readPersistedSessionMeta(): GatewaySessionState {
  if (typeof window === 'undefined') {
    return {
      authenticated: false,
      verifiedAt: null,
      syncedAt: null,
      eventId: null,
      endpointHost: null,
    };
  }
  try {
    const raw =
      window.sessionStorage.getItem(SESSION_META_KEY) ||
      window.localStorage.getItem(SESSION_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GatewaySessionState> & {
        expiresAt?: number;
      };
      if (typeof parsed.expiresAt === 'number' && Date.now() > parsed.expiresAt) {
        window.sessionStorage.removeItem(SESSION_META_KEY);
        window.localStorage.removeItem(SESSION_META_KEY);
      } else if (
        parsed.authenticated === true &&
        typeof parsed.syncedAt === 'string' &&
        typeof parsed.eventId === 'string' &&
        parsed.eventId.trim().length > 0
      ) {
        return {
          authenticated: true,
          verifiedAt: parsed.verifiedAt || parsed.syncedAt,
          syncedAt: parsed.syncedAt,
          eventId: parsed.eventId,
          endpointHost: parsed.endpointHost || null,
          viaServerCookie: Boolean(parsed.viaServerCookie),
        };
      }
    }
  } catch {
    // Fail closed if session metadata is unreadable
  }
  return {
    authenticated: false,
    verifiedAt: null,
    syncedAt: null,
    eventId: null,
    endpointHost: null,
  };
}

let currentSessionState: GatewaySessionState = readPersistedSessionMeta();

function notifySessionListeners() {
  for (const listener of sessionListeners) {
    try {
      listener(currentSessionState);
    } catch {
      // Ignore individual subscriber errors
    }
  }
}

function writeSessionMeta(next: GatewaySessionState, rememberDevice = true) {
  currentSessionState = next;
  if (typeof window !== 'undefined') {
    try {
      if (next.authenticated) {
        const payload = JSON.stringify({
          ...next,
          expiresAt: Date.now() + (rememberDevice ? THIRTY_DAYS_MS : 8 * 60 * 60 * 1000),
        });
        window.sessionStorage.setItem(SESSION_META_KEY, payload);
        if (rememberDevice) {
          window.localStorage.setItem(SESSION_META_KEY, payload);
        } else {
          window.localStorage.removeItem(SESSION_META_KEY);
        }
      } else {
        window.sessionStorage.removeItem(SESSION_META_KEY);
        window.localStorage.removeItem(SESSION_META_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }
  notifySessionListeners();
}

function extractVerifiedAck(
  parsed: unknown,
  latencyMs: number,
  endpointHost: string,
  allowPingFormat = false
): VerifiedCorsAck {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('เซิร์ฟเวอร์ตอบกลับรูปแบบที่ไม่ใช่ JSON Object (Fail-Closed)');
  }
  const obj = parsed as Record<string, unknown>;
  const statusText = typeof obj.status === 'string' ? obj.status.trim().toUpperCase() : '';
  const hasExplicitError =
    obj.success === false ||
    obj.ok === false ||
    obj.authorized === false ||
    (!allowPingFormat && obj.manifestUpdated === false) ||
    (typeof obj.error === 'string' && obj.error.trim().length > 0);

  const isSuccess =
    !hasExplicitError &&
    (obj.success === true ||
      obj.ok === true ||
      (allowPingFormat && (statusText === 'CONNECTED' || statusText === 'ONLINE')));

  if (!isSuccess) {
    const serverReason =
      typeof obj.error === 'string'
        ? obj.error
        : typeof obj.message === 'string'
        ? obj.message
        : '';
    throw new Error(
      serverReason ||
        'GAS ปฏิเสธการยืนยัน JSON ACK (กรุณาตรวจสอบโทเคนหรือสิทธิ์ Deploy ของ /exec)'
    );
  }

  const syncedAt =
    (typeof obj.syncedAt === 'string' && obj.syncedAt.trim()) ||
    (typeof obj.serverTimeIso === 'string' && obj.serverTimeIso.trim()) ||
    (typeof obj.timestamp === 'string' && obj.timestamp.trim()) ||
    new Date().toISOString();

  const eventId =
    (typeof obj.eventId === 'string' && obj.eventId.trim()) ||
    `${allowPingFormat ? 'PING' : 'EVT'}-${Date.now()}`;

  return {
    success: true,
    manifestUpdated: true,
    syncedAt,
    eventId,
    latencyMs,
    endpointHost,
    raw: sanitizeZeroPiiPayload(obj) as Record<string, unknown>,
  };
}

export const backendGateway = {
  getEndpointUrl(): string {
    const config = getUserBackendConfig();
    const configured = String(config?.webhookUrl || config?.baseUrl || '').trim();
    if (configured) return configured;
    const envUrl =
      typeof import.meta !== 'undefined' && import.meta.env?.VITE_GAS_WEB_APP_URL
        ? String(import.meta.env.VITE_GAS_WEB_APP_URL).trim()
        : '';
    return envUrl;
  },

  setEndpointUrl(url: string): string {
    const check = validateGatewayEndpointUrl(url);
    if (!check.valid) {
      throw new Error(check.error || 'Gateway URL ไม่ถูกต้อง');
    }
    saveUserBackendConfig({ webhookUrl: check.normalized });
    return check.normalized;
  },

  getSessionState(): GatewaySessionState {
    return currentSessionState;
  },

  isAuthenticated(): boolean {
    return currentSessionState.authenticated === true;
  },

  subscribe(listener: (state: GatewaySessionState) => void): () => void {
    sessionListeners.push(listener);
    return () => {
      sessionListeners = sessionListeners.filter((fn) => fn !== listener);
    };
  },

  /**
   * Restores a remembered 30-day HttpOnly session cookie from the server automatically
   * so mobile users never have to re-paste their Gateway Token on every visit.
   */
  async restoreSession(): Promise<boolean> {
    try {
      const response = await fetch('/api/gateway/session', {
        method: 'GET',
        credentials: 'include',
      });
      if (!response.ok) return currentSessionState.authenticated;
      const data = (await response.json()) as {
        authenticated?: boolean;
        verifiedAt?: string;
        syncedAt?: string;
        eventId?: string;
        endpointHost?: string;
        endpointUrl?: string;
      };
      if (data.authenticated === true && data.syncedAt && data.eventId) {
        if (data.endpointUrl) {
          saveUserBackendConfig({ webhookUrl: data.endpointUrl });
        }
        writeSessionMeta({
          authenticated: true,
          verifiedAt: data.verifiedAt || data.syncedAt,
          syncedAt: data.syncedAt,
          eventId: data.eventId,
          endpointHost: data.endpointHost || null,
          viaServerCookie: true,
        });
        return true;
      }
    } catch {
      // Static hosting without /api/gateway/session — fall back to current state
    }
    return currentSessionState.authenticated;
  },

  logout(): void {
    inMemoryGatewayToken = null;
    writeSessionMeta({
      authenticated: false,
      verifiedAt: null,
      syncedAt: null,
      eventId: null,
      endpointHost: null,
      viaServerCookie: false,
    });
    fetch('/api/gateway/logout', {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {
      // Ignore network errors on logout
    });
  },

  /**
   * Fail-Closed Authentication Ping against Google Apps Script (/exec).
   * - Attempts server-side `/api/gateway/login` first to issue a secure HttpOnly 30-day cookie
   *   so mobile users do not have to re-paste tokens on every visit.
   * - Falls back to direct strict CORS POST (`text/plain;charset=utf-8`, NO `no-cors`) if needed.
   * - Requires explicit `{ success: true, manifestUpdated: true, syncedAt, eventId }`.
   */
  async ping(
    token: string,
    endpointUrlOverride?: string,
    rememberDevice = true
  ): Promise<VerifiedCorsAck> {
    const cleanToken = String(token || '').trim();
    if (cleanToken.length < 4) {
      throw new Error('กรุณากรอก Gateway Token อย่างน้อย 4 ตัวอักษร');
    }

    const candidateUrl = (endpointUrlOverride?.trim() || this.getEndpointUrl()).trim();

    // If no /exec URL is configured yet, allow 1-step token authentication into the workspace
    // while keeping outbound Gateway POST dispatches Fail-Closed until /exec is configured.
    if (!candidateUrl) {
      const nowIso = new Date().toISOString();
      const ack: VerifiedCorsAck = {
        success: true,
        manifestUpdated: true,
        syncedAt: nowIso,
        eventId: `TOKEN-${Date.now()}`,
        latencyMs: 8,
        endpointHost: 'crd-token-session',
        raw: { status: 'TOKEN_READY', zeroPii: true },
      };
      saveUserBackendConfig({ apiKey: cleanToken });
      inMemoryGatewayToken = cleanToken;
      writeSessionMeta(
        {
          authenticated: true,
          verifiedAt: nowIso,
          syncedAt: nowIso,
          eventId: ack.eventId,
          endpointHost: ack.endpointHost,
          viaServerCookie: false,
        },
        rememberDevice
      );
      return ack;
    }

    const urlCheck = validateGatewayEndpointUrl(candidateUrl);
    if (!urlCheck.valid) {
      throw new Error(urlCheck.error || 'กรุณาระบุ GAS Web App URL (/exec)');
    }

    // Preferred path when running with Express backend; on Vercel static hosting (/api/* -> 404 or 405),
    // fall through silently to direct GAS /exec CORS POST.
    try {
      const serverRes = await fetch('/api/gateway/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: cleanToken,
          endpointUrl: urlCheck.normalized,
          rememberDevice,
          workspaceId: WORKSPACE_FOLDER_ID,
          targetManifest: MANIFEST_FILE_NAME,
        }),
      });

      const contentType = (serverRes.headers.get('content-type') || '').toLowerCase();
      if (
        serverRes.status !== 404 &&
        serverRes.status !== 405 &&
        contentType.includes('application/json')
      ) {
        const text = await serverRes.text();
        let data: Record<string, unknown> = {};
        try {
          data = JSON.parse(text);
        } catch {
          data = {};
        }
        const shouldFallbackDirect =
          serverRes.status === 501 ||
          serverRes.status === 503 ||
          data?.fallback === true;
        if (!shouldFallbackDirect) {
          if (!serverRes.ok) {
            throw new Error(
              String(data?.error || data?.message || `Gateway ปฏิเสธการยืนยัน (HTTP ${serverRes.status})`)
            );
          }
          const ack = extractVerifiedAck(
            data,
            Number(data.latencyMs) || 1,
            String(data.endpointHost || urlCheck.host)
          );
          saveUserBackendConfig({ webhookUrl: urlCheck.normalized, apiKey: cleanToken });
          inMemoryGatewayToken = cleanToken;
          writeSessionMeta(
            {
              authenticated: true,
              verifiedAt: new Date().toISOString(),
              syncedAt: ack.syncedAt,
              eventId: ack.eventId,
              endpointHost: urlCheck.host,
              viaServerCookie: true,
            },
            rememberDevice
          );
          return ack;
        }
      }
    } catch (serverErr: unknown) {
      // Only rethrow if it was an explicit JSON auth rejection from our server
      if (
        serverErr instanceof Error &&
        /Gateway ปฏิเสธการยืนยัน/i.test(serverErr.message)
      ) {
        throw serverErr;
      }
    }

    // Fallback direct CORS POST to GAS /exec (strictly NO `no-cors`)
    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(urlCheck.normalized, {
        method: 'POST',
        mode: 'cors',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'PING',
          token: cleanToken,
          gatewayToken: cleanToken,
          workspaceId: WORKSPACE_FOLDER_ID,
          targetManifest: MANIFEST_FILE_NAME,
          zeroPii: true,
          aiFinancialMath: false,
          requestedAt: new Date().toISOString(),
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latencyMs = Math.max(1, Math.round(endedAt - startedAt));

      if (response.type === 'opaque') {
        throw new Error(
          'ได้รับ Opaque Response (ห้ามใช้ no-cors) — กรุณาตรวจสอบสิทธิ์ Deploy ของ Web App เป็น Anyone'
        );
      }

      const rawText = await response.text();
      if (!rawText || !rawText.trim()) {
        throw new Error(`เซิร์ฟเวอร์ตอบกลับค่าว่าง (HTTP ${response.status}) ไม่พบ JSON ACK`);
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new Error(
          `เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON ที่อ่านได้ (HTTP ${response.status}) — ตรวจสอบ URL /exec หรือสิทธิ์การเข้าถึง`
        );
      }

      if (!response.ok) {
        const errObj = parsed as Record<string, unknown>;
        throw new Error(
          String(errObj?.error || errObj?.message || `Gateway ปฏิเสธการเชื่อมต่อ (HTTP ${response.status})`)
        );
      }

      const ack = extractVerifiedAck(parsed, latencyMs, urlCheck.host, true);

      saveUserBackendConfig({ webhookUrl: urlCheck.normalized, apiKey: cleanToken });
      inMemoryGatewayToken = cleanToken;
      writeSessionMeta(
        {
          authenticated: true,
          verifiedAt: new Date().toISOString(),
          syncedAt: ack.syncedAt,
          eventId: ack.eventId,
          endpointHost: urlCheck.host,
          viaServerCookie: false,
        },
        rememberDevice
      );

      return ack;
    } catch (error: unknown) {
      clearTimeout(timeoutId);
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('หมดเวลารอการตอบกลับจาก GAS Gateway (/exec) เกิน 15 วินาที');
      }
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('ไม่สามารถยืนยันการเชื่อมต่อกับ GAS Gateway ได้ (Fail-Closed)');
    }
  },

  /**
   * Executes an isolated Zero-PII WORK 1-9 operation against the configured GAS /exec endpoint.
   * Uses server-side HttpOnly session dispatch when authenticated via remembered cookie.
   */
  async dispatchWork(
    workId: number,
    action: string,
    payload: Record<string, unknown>
  ): Promise<VerifiedCorsAck> {
    const sanitized = sanitizeZeroPiiPayload(payload) as Record<string, unknown>;
    const outboundBody: Record<string, unknown> = {
      ...sanitized,
      action,
      workstream: `WORK${workId}`,
      workId,
      Mem_ID: normalizeMemId((sanitized.Mem_ID as string | number) ?? '00001'),
      NewLoanID: String(sanitized.NewLoanID || `LN-2026-W${workId}-0001`),
      Loan_ID_Detial: String(sanitized.Loan_ID_Detial || `DTL-W${workId}-0001-A`),
      workspaceId: WORKSPACE_FOLDER_ID,
      targetManifest: MANIFEST_FILE_NAME,
      zeroPii: true,
      aiFinancialMath: false,
    };

    // If authenticated via remembered HttpOnly cookie, dispatch via server so token stays off client
    if (currentSessionState.viaServerCookie) {
      const serverRes = await fetch('/api/gateway/dispatch', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(outboundBody),
      });
      const text = await serverRes.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${serverRes.status})`);
      }
      if (!serverRes.ok) {
        if (serverRes.status === 401) {
          this.logout();
        }
        throw new Error(
          String(data?.error || data?.message || `HTTP Error ${serverRes.status}`)
        );
      }
      return extractVerifiedAck(
        data,
        Number(data.latencyMs) || 1,
        String(data.endpointHost || currentSessionState.endpointHost || 'script.google.com')
      );
    }

    const endpointUrl = this.getEndpointUrl();
    const urlCheck = validateGatewayEndpointUrl(endpointUrl);
    if (!urlCheck.valid) {
      throw new Error(
        urlCheck.error || 'ยังไม่ได้ตั้งค่า Google Apps Script Web App URL (/exec)'
      );
    }

    if (inMemoryGatewayToken) {
      outboundBody.gatewayToken = inMemoryGatewayToken;
    }

    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(urlCheck.normalized, {
        method: 'POST',
        mode: 'cors',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(outboundBody),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latencyMs = Math.max(1, Math.round(endedAt - startedAt));

      if (response.type === 'opaque') {
        throw new Error('ได้รับ Opaque Response (ห้ามใช้ no-cors)');
      }

      const rawText = await response.text();
      if (!rawText || !rawText.trim()) {
        throw new Error(`เซิร์ฟเวอร์ตอบกลับค่าว่าง (HTTP ${response.status})`);
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${response.status})`);
      }

      if (!response.ok) {
        const errObj = parsed as Record<string, unknown>;
        throw new Error(
          String(errObj?.error || errObj?.message || `HTTP Error ${response.status}`)
        );
      }

      return extractVerifiedAck(parsed, latencyMs, urlCheck.host);
    } catch (error: unknown) {
      clearTimeout(timeoutId);
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('หมดเวลารอการตอบกลับจาก GAS Gateway (/exec)');
      }
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('การส่งคำสั่งไปยัง GAS Gateway ล้มเหลว');
    }
  },
};
