import { jsonResponse, readJsonObject } from './http.js';
import {
  findZeroPiiViolation,
  looksLikeHtmlOrLoginRedirect,
  validateExternalHttpsUrl,
} from './security.js';

export const CRD_GATEWAY_ALLOWED_ACTIONS = new Set([
  'PING',
  'GET_GATE_STATUS',
  'SET_CONFIRM_GATE',
  'READ_COLUMN_REGISTRY',
  'UPSERT_COLUMN_MAPPING',
]);

export interface CrdGatewayDependencies {
  fetchImpl?: typeof fetch;
  gasExecUrl?: string;
}

export function getServerGasExecCheck(overrideUrl?: string): {
  valid: boolean;
  url: string;
  reason?: string;
} {
  const rawUrl = overrideUrl !== undefined ? overrideUrl : process.env.GAS_EXEC_URL;
  const check = validateExternalHttpsUrl(rawUrl);
  if (check.valid) {
    return { valid: true, url: check.url };
  }

  switch (check.code) {
    case 'EMPTY':
      return { valid: false, url: '', reason: 'Server env GAS_EXEC_URL is not configured.' };
    case 'NOT_HTTPS':
      return { valid: false, url: '', reason: 'GAS_EXEC_URL must use HTTPS.' };
    case 'INTERNAL_HOST':
      return { valid: false, url: '', reason: 'GAS_EXEC_URL points to a forbidden internal host.' };
    default:
      return { valid: false, url: '', reason: 'GAS_EXEC_URL is not a valid URL.' };
  }
}

export async function handleCrdGatewayGet(deps: CrdGatewayDependencies = {}): Promise<Response> {
  const gasCheck = getServerGasExecCheck(deps.gasExecUrl);
  return jsonResponse(
    {
      ok: true,
      endpoint: '/api/crd-gateway',
      configured: gasCheck.valid,
      ...(gasCheck.valid ? {} : { code: 'GATEWAY_ENV_UNCONFIGURED', reason: gasCheck.reason }),
      allowedActions: Array.from(CRD_GATEWAY_ALLOWED_ACTIONS),
      failClosed: true,
      zeroPiiPolicy: 'STRICT_100_PERCENT',
    },
    200
  );
}

export async function handleCrdGatewayPost(
  request: Request,
  deps: CrdGatewayDependencies = {}
): Promise<Response> {
  const gasCheck = getServerGasExecCheck(deps.gasExecUrl);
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

  const bodyResult = await readJsonObject(request);
  if (!bodyResult.ok) {
    return jsonResponse({ ok: false, code: 'INVALID_REQUEST_JSON', error: bodyResult.error }, 400);
  }
  const body = bodyResult.data;

  const headerToken = request.headers.get('x-crd-gateway-token') || '';
  const bodyToken = typeof body.token === 'string' ? body.token : '';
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

  const action = String(body.action || '').trim().toUpperCase();
  if (!CRD_GATEWAY_ALLOWED_ACTIONS.has(action)) {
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
    body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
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

  const fetchImpl = deps.fetchImpl || fetch;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 18000);
    const upstream = await fetchImpl(gasCheck.url, {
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
