/**
 * LINE LIFF Full-Screen App Mode Integration (Zero-PII & Safe Browser Fallback)
 * Task: CRD-WEB-LINE-LIFF-AND-FORMS-20261229
 *
 * Invariants:
 * - Primary LIFF ID defaults to VITE_LINE_LIFF_ID ("2013484495-N2OYd1jm" — capital O).
 * - Branch Forms LIFF ID ("2013484495-2dxTAju5") supported automatically on /forms fallback.
 * - Normal desktop/mobile browsers NEVER block, fail, or force LINE OAuth login.
 * - ?liff=1 query parameter activates Full-Screen App Mode layout & LIFF chrome in any browser.
 * - Zero-PII: NEVER calls liff.getProfile(), liff.getIDToken(), or stores LINE user IDs/names.
 */

export const DEFAULT_ADMIN_LIFF_ID = '2013484495-N2OYd1jm'; // Capital letter O
export const DEFAULT_BRANCH_LIFF_ID = '2013484495-2dxTAju5';
export const LIFF_SDK_CDN_URL = 'https://static.line-scdn.net/liff/edge/2/sdk.js';

const LIFF_ID_PATTERN = /^\d{10}-[A-Za-z0-9]{8}$/;

export interface LineLiffGlobal {
  id?: string | null;
  init: (config: { liffId: string; withLoginOnExternalBrowser?: boolean }) => Promise<void>;
  isInClient: () => boolean;
  isLoggedIn: () => boolean;
  getOS?: () => 'ios' | 'android' | 'web' | string;
  closeWindow: () => void;
  openWindow: (params: { url: string; external?: boolean }) => void;
}

declare global {
  interface Window {
    liff?: LineLiffGlobal;
  }
}

export type LiffRuntimeStatus =
  | 'browser-standard'
  | 'initializing'
  | 'liff-ready'
  | 'liff-simulated'
  | 'fallback';

export interface LiffRuntimeSnapshot {
  status: LiffRuntimeStatus;
  isLiffMode: boolean;
  isInLineClient: boolean;
  isInitialized: boolean;
  liffId: string;
  os: string;
  fallbackReason?: string;
}

export function isValidLiffId(candidate: string | undefined | null): candidate is string {
  if (!candidate) return false;
  return LIFF_ID_PATTERN.test(candidate.trim());
}

/**
 * Resolves the active LIFF ID without ever failing.
 * Priority:
 * 1. Explicit valid ?liffId=... query override
 * 2. On /forms route: VITE_LINE_BRANCH_LIFF_ID if valid, else VITE_LINE_LIFF_ID (with secondary retry to DEFAULT_BRANCH_LIFF_ID)
 * 3. VITE_LINE_LIFF_ID env var -> DEFAULT_ADMIN_LIFF_ID ("2013484495-N2OYd1jm")
 */
export function resolveConfiguredLiffId(options?: {
  pathname?: string;
  search?: string;
  envLiffId?: string;
  envBranchLiffId?: string;
}): string {
  const search = options?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const pathname = options?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');

  if (search) {
    const params = new URLSearchParams(search);
    const queryLiffId = params.get('liffId')?.trim();
    if (isValidLiffId(queryLiffId)) {
      return queryLiffId;
    }
  }

  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const rawAdminEnv = (options?.envLiffId ?? viteEnv.VITE_LINE_LIFF_ID ?? '').trim();
  const rawBranchEnv = (options?.envBranchLiffId ?? viteEnv.VITE_LINE_BRANCH_LIFF_ID ?? '').trim();

  if (pathname.startsWith('/forms') && isValidLiffId(rawBranchEnv)) {
    return rawBranchEnv;
  }

  if (isValidLiffId(rawAdminEnv)) {
    return rawAdminEnv;
  }

  return DEFAULT_ADMIN_LIFF_ID;
}

/**
 * Detects whether the current page was opened inside LINE WebView, via a LIFF redirect,
 * or with explicit ?liff=1 full-screen mode flag.
 */
export function detectLiffContext(options?: {
  userAgent?: string;
  search?: string;
  hasWindowLiff?: boolean;
}): {
  shouldActivateFullScreen: boolean;
  isLineUserAgent: boolean;
  isExplicitLiffParam: boolean;
  hasLiffRedirectParams: boolean;
} {
  const ua = options?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const search = options?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const params = new URLSearchParams(search);

  const isLineUserAgent = /\bLine\//i.test(ua) || /\bLIFF\b/i.test(ua);
  const liffFlag = (params.get('liff') ?? '').trim().toLowerCase();
  const isExplicitLiffParam = liffFlag === '1' || liffFlag === 'true' || liffFlag === 'fullscreen';
  const hasLiffRedirectParams =
    params.has('liff.state') ||
    params.has('liffClientId') ||
    params.has('liffRedirectUri');

  const shouldActivateFullScreen =
    isLineUserAgent ||
    isExplicitLiffParam ||
    hasLiffRedirectParams ||
    Boolean(options?.hasWindowLiff);

  return {
    shouldActivateFullScreen,
    isLineUserAgent,
    isExplicitLiffParam,
    hasLiffRedirectParams,
  };
}

/**
 * Safely extracts an internal relative path from LINE's ?liff.state=... redirect query.
 * Rejects protocol-relative ("//evil.com") or external URLs to prevent open redirects.
 */
export function resolveSafeLiffStateTarget(search: string): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const rawState = params.get('liff.state');
  if (!rawState) return null;

  const trimmed = rawState.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return null;
  }

  return trimmed;
}

let sdkLoadPromise: Promise<LineLiffGlobal | null> | null = null;

function loadLiffSdkFromCdn(timeoutMs = 4500): Promise<LineLiffGlobal | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  if (window.liff) {
    return Promise.resolve(window.liff);
  }
  if (sdkLoadPromise) {
    return sdkLoadPromise;
  }

  sdkLoadPromise = new Promise<LineLiffGlobal | null>((resolve) => {
    let settled = false;
    const finish = (sdk: LineLiffGlobal | null) => {
      if (settled) return;
      settled = true;
      resolve(sdk);
    };

    const timer = window.setTimeout(() => {
      finish(window.liff ?? null);
    }, timeoutMs);

    const existing = document.querySelector<HTMLScriptElement>('script[data-crd-liff-sdk="true"]');
    if (existing) {
      existing.addEventListener('load', () => {
        window.clearTimeout(timer);
        finish(window.liff ?? null);
      });
      existing.addEventListener('error', () => {
        window.clearTimeout(timer);
        finish(null);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = LIFF_SDK_CDN_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.crdLiffSdk = 'true';
    script.onload = () => {
      window.clearTimeout(timer);
      finish(window.liff ?? null);
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };
    document.head.appendChild(script);
  });

  return sdkLoadPromise;
}

export function applyLiffDocumentAttributes(active: boolean, inClient: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (active) {
    root.dataset.liffMode = 'fullscreen';
    root.dataset.liffClient = inClient ? 'line' : 'web';
  } else {
    delete root.dataset.liffMode;
    delete root.dataset.liffClient;
  }
}

/**
 * Initializes LINE LIFF Full-Screen App Mode when in LINE / LIFF redirect / ?liff=1,
 * while returning immediately as `browser-standard` for normal desktop & mobile browsers.
 */
export async function initializeLineLiff(options?: {
  pathname?: string;
  search?: string;
  userAgent?: string;
}): Promise<LiffRuntimeSnapshot> {
  const pathname = options?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const search = options?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const primaryLiffId = resolveConfiguredLiffId({ pathname, search });

  const ctx = detectLiffContext({
    userAgent: options?.userAgent,
    search,
    hasWindowLiff: typeof window !== 'undefined' && Boolean(window.liff),
  });

  if (!ctx.shouldActivateFullScreen) {
    applyLiffDocumentAttributes(false, false);
    return {
      status: 'browser-standard',
      isLiffMode: false,
      isInLineClient: false,
      isInitialized: false,
      liffId: primaryLiffId,
      os: 'web',
    };
  }

  // Activate Full-Screen CSS mode immediately (zero layout shift)
  applyLiffDocumentAttributes(true, ctx.isLineUserAgent);

  // If ?liff=1 is used in a normal browser (not LINE UA & no LIFF redirect params),
  // keep full-screen app layout active without requiring external LINE SDK network handshake.
  if (ctx.isExplicitLiffParam && !ctx.isLineUserAgent && !ctx.hasLiffRedirectParams) {
    return {
      status: 'liff-simulated',
      isLiffMode: true,
      isInLineClient: false,
      isInitialized: false,
      liffId: primaryLiffId,
      os: 'web',
    };
  }

  const liff = await loadLiffSdkFromCdn();
  if (!liff) {
    return {
      status: 'fallback',
      isLiffMode: true,
      isInLineClient: ctx.isLineUserAgent,
      isInitialized: false,
      liffId: primaryLiffId,
      os: 'web',
      fallbackReason: 'LIFF_SDK_UNAVAILABLE',
    };
  }

  const candidateIds =
    pathname.startsWith('/forms') && primaryLiffId !== DEFAULT_BRANCH_LIFF_ID
      ? [primaryLiffId, DEFAULT_BRANCH_LIFF_ID]
      : [primaryLiffId];

  let lastErr = '';
  for (const candidateId of candidateIds) {
    try {
      await liff.init({
        liffId: candidateId,
        withLoginOnExternalBrowser: false,
      });
      const inClient = Boolean(liff.isInClient());
      const os = (typeof liff.getOS === 'function' ? liff.getOS() : 'web') || 'web';
      applyLiffDocumentAttributes(true, inClient);
      return {
        status: 'liff-ready',
        isLiffMode: true,
        isInLineClient: inClient,
        isInitialized: true,
        liffId: candidateId,
        os,
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : 'LIFF_INIT_FAILED';
    }
  }

  return {
    status: 'fallback',
    isLiffMode: true,
    isInLineClient: ctx.isLineUserAgent,
    isInitialized: false,
    liffId: primaryLiffId,
    os: 'web',
    fallbackReason: lastErr || 'LIFF_INIT_FALLBACK',
  };
}

export function closeLiffOrNavigateHome(navigateHome?: () => void): void {
  if (typeof window !== 'undefined' && window.liff) {
    try {
      if (window.liff.isInClient()) {
        window.liff.closeWindow();
        return;
      }
    } catch {
      // ignore and fallback
    }
  }
  if (navigateHome) {
    navigateHome();
  } else if (typeof window !== 'undefined') {
    window.location.assign('/');
  }
}
