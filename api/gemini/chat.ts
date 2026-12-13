import { handleGeminiChatPost } from '../_lib/geminiService.js';
import { GATEWAY_COOKIE_NAME, getGatewaySessionStatus } from '../_lib/gatewaySession.js';
import { jsonResponse, parseCookies } from '../_lib/http.js';

const ALLOWED_ORIGINS = new Set([
  'https://crd.nateework.cloud',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
]);

function isTrustedOrigin(request: Request): boolean {
  const origin = (request.headers.get('origin') || '').trim();
  const referer = (request.headers.get('referer') || '').trim();
  const check = (val: string) => {
    if (!val) return false;
    try {
      const u = new URL(val);
      if (ALLOWED_ORIGINS.has(u.origin)) return true;
      if (u.protocol === 'https:' && u.hostname.endsWith('.vercel.app')) return true;
    } catch {
      return false;
    }
    return false;
  };
  return check(origin) || check(referer);
}

export async function POST(request: Request): Promise<Response> {
  const cookies = parseCookies(request.headers.get('cookie'));
  const hasSessionCookie = Boolean((cookies[GATEWAY_COOKIE_NAME] || '').trim());
  const sessionStatus = getGatewaySessionStatus();

  // Require either an active Gateway session cookie or (when stateless cookie secret is not set) a trusted same-site Origin/Referer
  const authorized = sessionStatus.statelessCookieReady
    ? hasSessionCookie || isTrustedOrigin(request)
    : isTrustedOrigin(request) || hasSessionCookie;

  if (!authorized) {
    return jsonResponse(
      { error: 'Unauthorized: ??????????????????????????? CRD Gateway ???????????????' },
      401
    );
  }

  return handleGeminiChatPost(request);
}
