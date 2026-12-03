declare const process:
  | {
      env?: Record<string, string | undefined>;
    }
  | undefined;

const ALLOWED_ACTIONS = new Set([
  'PING',
  'GET_GATE_STATUS',
  'SET_CONFIRM_GATE',
  'READ_COLUMN_REGISTRY',
  'UPSERT_COLUMN_MAPPING',
]);

const FORBIDDEN_PII_KEY_PATTERN =
  /^(member_?name|full_?name|first_?name|last_?name|national_?id|citizen_?id|id_?card|cid|passport|phone|mobile|tel|email|address|home_?address|bank_?account|account_?no|requester)$/i;

const CANDIDATE_13_DIGIT_ID_REGEX = /(?<!\d)\d(?:[\s-]?\d){12}(?!\d)/g;

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isValidThaiIdMod11(raw: string): boolean {
  const digits = String(raw || '').replace(/[\s-]+/g, '');
  if (!/^\d{13}$/.test(digits) || /^(\d)\1{12}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(digits[12]);
}

function findZeroPiiViolation(node: unknown, depth = 0, path = 'payload'): string | null {
  if (depth > 8 || node === null || node === undefined) return null;

  if (typeof node === 'string') {
    const matches = node.match(CANDIDATE_13_DIGIT_ID_REGEX) || [];
    for (const candidate of matches) {
      if (isValidThaiIdMod11(candidate)) {
        return `GATE-03 ZERO_PII_VIOLATION: Mod-11 Thai ID detected at ${path}`;
      }
    }
    return null;
  }

  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const err = findZeroPiiViolation(node[i], depth + 1, `${path}[${i}]`);
      if (err) return err;
    }
    return null;
  }

  if (typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (
        FORBIDDEN_PII_KEY_PATTERN.test(key) &&
        value !== null &&
        value !== undefined &&
        String(value).trim() !== ''
      ) {
        return `GATE-03 ZERO_PII_VIOLATION: Forbidden PII field "${key}" at ${path}.${key}`;
      }
      const err = findZeroPiiViolation(value, depth + 1, `${path}.${key}`);
      if (err) return err;
    }
  }

  return null;
}

function validateServerGasExecUrl(rawUrl: string | undefined): { valid: boolean; url: string; reason?: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, url: '', reason: 'Server env GAS_EXEC_URL is not configured.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, url: '', reason: 'GAS_EXEC_URL must use HTTPS.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host.includes('.') ||
      /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|172\.(1[6-9]|2\d|3[01])\.)/i.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return { valid: false, url: '', reason: 'GAS_EXEC_URL points to a forbidden internal host.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '', reason: 'GAS_EXEC_URL is not a valid URL.' };
  }
}

function looksLikeHtmlOrLoginRedirect(contentType: string, rawText: string): boolean {
  const lowerCt = contentType.toLowerCase();
  const trimmed = rawText.trimStart();
  if (lowerCt.includes('text/html')) return true;
  if (/^<!doctype\s+html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) return true;
  if (/accounts\.google\.com|ServiceLogin/i.test(rawText.slice(0, 1200))) return true;
  return false;
}

export async function POST(request: Request): Promise<Response> {
  const envUrl =
    typeof process !== 'undefined' && process?.env ? process.env.GAS_EXEC_URL : undefined;
  const gasCheck = validateServerGasExecUrl(envUrl);
  if (!gasCheck.valid) {
    return jsonResponse(
      {
        ok: false,
        code: 'GATEWAY_ENV_UNCONFIGURED',
        error: gasCheck.reason || 'Fail-Closed: GAS_EXEC_URL is missing on server.',
      },
      503
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, code: 'INVALID_REQUEST_JSON', error: 'Invalid JSON request body.' }, 400);
  }

  const headerToken = request.headers.get('x-crd-gateway-token') || '';
  const bodyToken = typeof body?.token === 'string' ? body.token : '';
  const token = (headerToken || bodyToken).trim();

  if (token.length < 4) {
    return jsonResponse(
      {
        ok: false,
        code: 'TOKEN_REQUIRED',
        error: 'Fail-Closed: Missing or short CRD_GATEWAY_TOKEN in session header.',
      },
      401
    );
  }

  const action = String(body?.action || '').trim().toUpperCase();
  if (!ALLOWED_ACTIONS.has(action)) {
    return jsonResponse(
      {
        ok: false,
        code: 'UNSUPPORTED_ACTION',
        error: `Unsupported gateway action "${action}".`,
      },
      400
    );
  }

  const payloadObj =
    body?.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
      ? (body.payload as Record<string, unknown>)
      : {};

  const piiError = findZeroPiiViolation(payloadObj);
  if (piiError) {
    return jsonResponse({ ok: false, code: 'ZERO_PII_VIOLATION', error: piiError }, 400);
  }

  const upstreamBody = {
    ...payloadObj,
    action,
    token,
    zeroPiiPolicy: 'STRICT_100_PERCENT',
    proxiedAtIso: new Date().toISOString(),
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 18000);
    const upstream = await fetch(gasCheck.url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(upstreamBody),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const contentType = upstream.headers.get('content-type') || '';
    const rawText = await upstream.text();

    if (!rawText.trim() || looksLikeHtmlOrLoginRedirect(contentType, rawText)) {
      return jsonResponse(
        {
          ok: false,
          code: 'UPSTREAM_NON_JSON_HTML',
          error: `Fail-Closed: Upstream GAS returned HTML login redirect or non-JSON content (HTTP ${upstream.status}).`,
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
          ok: false,
          code: 'UPSTREAM_INVALID_JSON',
          error: `Fail-Closed: Upstream GAS payload is not valid JSON (HTTP ${upstream.status}).`,
        },
        502
      );
    }

    if (parsed.ok !== true) {
      const msg = String(parsed.error || 'Upstream GAS rejected request (ok !== true).');
      const status = /unauthorized|token/i.test(msg) ? 401 : 502;
      return jsonResponse(
        {
          ok: false,
          code: status === 401 ? 'UPSTREAM_UNAUTHORIZED' : 'UPSTREAM_REJECTED',
          error: msg,
        },
        status
      );
    }

    const ackId = typeof parsed.ackId === 'string' ? parsed.ackId.trim() : '';
    if (!ackId) {
      return jsonResponse(
        {
          ok: false,
          code: 'MISSING_ACK_ID',
          error: 'Fail-Closed GATE-04: Upstream response did not return ackId.',
        },
        502
      );
    }

    return jsonResponse(
      {
        ...parsed,
        ok: true,
        ackId,
        action,
      },
      200
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'Fail-Closed: Upstream GAS request timed out.'
        : err instanceof Error
          ? err.message
          : 'Fail-Closed: Upstream gateway request failed.';
    return jsonResponse({ ok: false, code: 'UPSTREAM_FETCH_ERROR', error: message }, 502);
  }
}
