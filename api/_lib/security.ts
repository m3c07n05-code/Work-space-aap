export const FORBIDDEN_PII_KEY_PATTERN =
  /^(member_?name|full_?name|first_?name|last_?name|national_?id|citizen_?id|id_?card|cid|passport|phone|mobile|tel|email|address|home_?address|bank_?account|account_?no|requester)$/i;

export const CANDIDATE_13_DIGIT_ID_REGEX = /(?<!\d)\d(?:[\s-]?\d){12}(?!\d)/g;

const BLOCKED_HOST_PATTERN =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[?::1\]?|\[?fe80:|\[?fc00:|\[?fd|172\.(1[6-9]|2\d|3[01])\.)/i;

export type HttpsUrlErrorCode = 'EMPTY' | 'INVALID_URL' | 'NOT_HTTPS' | 'INTERNAL_HOST';

export interface HttpsUrlCheckResult {
  valid: boolean;
  url: string;
  host: string;
  code?: HttpsUrlErrorCode;
}

export function isValidThaiIdMod11(raw: string): boolean {
  const digits = String(raw || '').replace(/[\s-]+/g, '');
  if (!/^\d{13}$/.test(digits) || /^(\d)\1{12}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(digits[12]);
}

export function findZeroPiiViolation(node: unknown, depth = 0, path = 'payload'): string | null {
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

export function validateExternalHttpsUrl(rawUrl: string | undefined | null): HttpsUrlCheckResult {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, url: '', host: '', code: 'EMPTY' };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, url: '', host: '', code: 'NOT_HTTPS' };
    }

    const host = parsed.hostname.toLowerCase();
    if (
      !host.includes('.') ||
      BLOCKED_HOST_PATTERN.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return { valid: false, url: '', host: '', code: 'INTERNAL_HOST' };
    }

    return { valid: true, url: parsed.toString(), host: parsed.host };
  } catch {
    return { valid: false, url: '', host: '', code: 'INVALID_URL' };
  }
}

export function looksLikeHtmlOrLoginRedirect(contentType: string, rawText: string): boolean {
  const lowerCt = contentType.toLowerCase();
  const trimmed = rawText.trimStart();
  if (lowerCt.includes('text/html')) return true;
  if (/^<!doctype\s+html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) return true;
  if (/accounts\.google\.com|ServiceLogin/i.test(rawText.slice(0, 1200))) return true;
  return false;
}
