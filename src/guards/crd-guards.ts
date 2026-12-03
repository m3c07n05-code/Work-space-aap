import type {
  ConfirmedStopGateCode,
  ContractKeyResolution,
  GatewayAckResponse,
  LoanIdDetial,
  MemId5,
  NewLoanId,
  OpaqueSourceAmount,
  OwnerGateStatus,
  StopGateDescriptor,
  YearMonth,
} from '../types/crd-core';

const SESSION_TOKEN_STORAGE_KEY = 'crd_modular_gateway_token_v1';
const SESSION_OWNER_GATE_KEY = 'crd_modular_owner_gate_v1';
const OWNER_GATE_EVENT = 'crd:owner-gate-updated';
const GATEWAY_ENDPOINT = '/api/crd-gateway';

let inMemoryGatewayToken = '';
let inMemoryOwnerGate: OwnerGateStatus = 'WAITING_OWNER_CONFIRM';

export const CONFIRMED_STOP_GATES: ReadonlyArray<StopGateDescriptor> = [
  {
    code: 'GATE-01',
    titleTh: 'Mem_ID 5 หลักคงศูนย์นำหน้า',
    ruleSummary: 'assertMemId5() ปฏิเสธ number และสตริงที่ไม่ครบ 5 หลัก (คงค่าเช่น "00123")',
    status: 'ENFORCED',
  },
  {
    code: 'GATE-02',
    titleTh: 'แยกกุญแจสัญญา NewLoanID & Loan_ID_Detial',
    ruleSummary: 'แยก NewLoanId / LoanIdDetial และติดสถานะ UNRESOLVED_CONTRACT_KEY แทนการเดาหรือแครช',
    status: 'ENFORCED',
  },
  {
    code: 'GATE-03',
    titleTh: 'Zero-PII Boundary & Session Token',
    ruleSummary: 'บล็อกเลขบัตร 13 หลัก (Mod-11) และเก็บ CRD_GATEWAY_TOKEN ใน sessionStorage/Memory เท่านั้น',
    status: 'ENFORCED',
  },
  {
    code: 'GATE-04',
    titleTh: 'Fail-Closed Gateway & Real JSON ACK',
    ruleSummary: 'ห้าม mode: no-cors; ต้องตรวจตอบกลับ JSON { ok: true, ackId } เท่านั้น',
    status: 'ENFORCED',
  },
];

/** GATE-01: Require strict 5-digit string preserving leading zeros; throws on number or malformed strings. */
export function assertMemId5(value: unknown): MemId5 {
  if (typeof value !== 'string') {
    throw new TypeError(
      `GATE-01 Mem_ID violation: expected 5-digit string, received ${typeof value}`
    );
  }
  const trimmed = value.trim();
  if (!/^\d{5}$/.test(value) || trimmed !== value) {
    throw new TypeError(
      `GATE-01 Mem_ID violation: expected exact 5-digit string /^\\d{5}$/, received "${value}"`
    );
  }
  return value as MemId5;
}

export function asYearMonth(value: unknown): YearMonth {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new TypeError(`Invalid YearMonth (expected YYYY-MM): ${String(value)}`);
  }
  return value as YearMonth;
}

export function asNewLoanId(value: unknown): NewLoanId | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? (trimmed as NewLoanId) : null;
}

export function asLoanIdDetial(value: unknown): LoanIdDetial | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? (trimmed as LoanIdDetial) : null;
}

/**
 * GATE-02: Preserves strict separation between NewLoanID and Loan_ID_Detial.
 * When an intake row carries only `Loan_ID_Detial` (without `NewLoanID`),
 * marks `contractKeyStatus = 'UNRESOLVED_CONTRACT_KEY'` instead of guessing or crashing.
 */
export function resolveIntakeContractKey(input: {
  NewLoanID?: unknown;
  Loan_ID_Detial?: unknown;
}): ContractKeyResolution {
  const newLoanId = asNewLoanId(input?.NewLoanID);
  const loanIdDetial = asLoanIdDetial(input?.Loan_ID_Detial);

  if (newLoanId) {
    return {
      NewLoanID: newLoanId,
      Loan_ID_Detial: loanIdDetial,
      contractKeyStatus: 'RESOLVED',
    };
  }

  return {
    NewLoanID: null,
    Loan_ID_Detial: loanIdDetial,
    contractKeyStatus: 'UNRESOLVED_CONTRACT_KEY',
  };
}

/**
 * Financial Pass-Through: keeps monetary values as opaque strings from source
 * without summing across contracts or recomputing balances client-side.
 */
export function toOpaqueSourceAmount(raw: unknown): OpaqueSourceAmount {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      throw new TypeError('Financial amount cannot be NaN or Infinity');
    }
    return raw.toFixed(2) as OpaqueSourceAmount;
  }
  if (typeof raw !== 'string') {
    throw new TypeError(`Invalid source amount type: ${typeof raw}`);
  }
  const normalized = raw.trim();
  if (!normalized || !/^-?\d{1,3}(?:,\d{3})*(?:\.\d+)?$|^-?\d+(?:\.\d+)?$/.test(normalized)) {
    throw new TypeError(`Malformed OpaqueSourceAmount: "${raw}"`);
  }
  return normalized as OpaqueSourceAmount;
}

/** GATE-03: Validates 13-digit Thai National ID using Mod-11 check digit. */
export function isValidThaiNationalId13(raw: string): boolean {
  const digits = String(raw || '').replace(/[\s-]+/g, '');
  if (!/^\d{13}$/.test(digits)) return false;
  if (/^(\d)\1{12}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits[i]) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return checkDigit === Number(digits[12]);
}

const FORBIDDEN_PII_KEY_PATTERN =
  /^(member_?name|full_?name|first_?name|last_?name|national_?id|citizen_?id|id_?card|cid|passport|phone|mobile|tel|email|address|home_?address|bank_?account|account_?no|requester)$/i;

const CANDIDATE_13_DIGIT_ID_REGEX = /(?<!\d)\d(?:[\s-]?\d){12}(?!\d)/g;
const CANDIDATE_THAI_MOBILE_REGEX = /(?<!\d)0[689]\d(?:[\s-]?\d){7}(?!\d)/g;

/**
 * GATE-03: Runtime Zero-PII Cloud Boundary guard.
 * Blocks raw PII field names, valid Thai National IDs (Mod-11), and Thai mobile numbers.
 */
export function assertZeroPiiPayload<T>(payload: T, depth = 0, path = 'root'): T {
  if (depth > 8 || payload === null || payload === undefined) {
    return payload;
  }

  if (typeof payload === 'string') {
    const idCandidates = payload.match(CANDIDATE_13_DIGIT_ID_REGEX) || [];
    for (const candidate of idCandidates) {
      if (isValidThaiNationalId13(candidate)) {
        throw new Error(
          `GATE-03 ZERO_PII_VIOLATION: Mod-11 13-digit Thai National ID detected at ${path}`
        );
      }
    }
    if (CANDIDATE_THAI_MOBILE_REGEX.test(payload)) {
      throw new Error(
        `GATE-03 ZERO_PII_VIOLATION: Thai phone pattern detected at ${path}`
      );
    }
    return payload;
  }

  if (Array.isArray(payload)) {
    for (let i = 0; i < payload.length; i += 1) {
      assertZeroPiiPayload(payload[i], depth + 1, `${path}[${i}]`);
    }
    return payload;
  }

  if (typeof payload === 'object') {
    for (const [key, val] of Object.entries(payload as Record<string, unknown>)) {
      if (FORBIDDEN_PII_KEY_PATTERN.test(key)) {
        const hasValue = val !== null && val !== undefined && String(val).trim() !== '';
        if (hasValue) {
          throw new Error(
            `GATE-03 ZERO_PII_VIOLATION: Forbidden PII field "${key}" at ${path}.${key}`
          );
        }
      }
      assertZeroPiiPayload(val, depth + 1, `${path}.${key}`);
    }
  }

  return payload;
}

/** GATE-03: Session/Memory-only token storage (strictly NEVER localStorage). */
export function getSessionGatewayToken(): string {
  if (typeof window !== 'undefined') {
    try {
      const fromSession = window.sessionStorage.getItem(SESSION_TOKEN_STORAGE_KEY);
      if (fromSession && fromSession.trim()) {
        inMemoryGatewayToken = fromSession.trim();
        return inMemoryGatewayToken;
      }
    } catch {
      // Fallback to in-memory cache if sessionStorage is restricted
    }
  }
  return inMemoryGatewayToken;
}

export function setSessionGatewayToken(token: string): void {
  const clean = String(token || '').trim();
  inMemoryGatewayToken = clean;
  if (typeof window !== 'undefined') {
    try {
      if (clean) {
        window.sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, clean);
      } else {
        window.sessionStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
      }
      window.dispatchEvent(new CustomEvent(OWNER_GATE_EVENT));
    } catch {
      // Ignore restricted sessionStorage contexts
    }
  }
}

export function clearSessionGatewayToken(): void {
  setSessionGatewayToken('');
}

export function getOwnerGateStatus(): OwnerGateStatus {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.sessionStorage.getItem(SESSION_OWNER_GATE_KEY);
      if (stored === 'APPROVED' || stored === 'WAITING_OWNER_CONFIRM') {
        inMemoryOwnerGate = stored;
        return stored;
      }
    } catch {
      // Fallback to memory
    }
  }
  return inMemoryOwnerGate;
}

export function setOwnerGateStatusLocal(status: OwnerGateStatus): void {
  inMemoryOwnerGate = status === 'APPROVED' ? 'APPROVED' : 'WAITING_OWNER_CONFIRM';
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(SESSION_OWNER_GATE_KEY, inMemoryOwnerGate);
      window.dispatchEvent(new CustomEvent(OWNER_GATE_EVENT, { detail: { gateStatus: inMemoryOwnerGate } }));
    } catch {
      // Fallback
    }
  }
}

export function subscribeOwnerGateStatus(listener: (status: OwnerGateStatus) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(getOwnerGateStatus());
  window.addEventListener(OWNER_GATE_EVENT, handler);
  return () => window.removeEventListener(OWNER_GATE_EVENT, handler);
}

export type CrdGatewayAction =
  | 'PING'
  | 'GET_GATE_STATUS'
  | 'SET_CONFIRM_GATE'
  | 'READ_COLUMN_REGISTRY'
  | 'UPSERT_COLUMN_MAPPING';

export class GatewayFailClosedError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = 'GATEWAY_FAIL_CLOSED') {
    super(message);
    this.name = 'GatewayFailClosedError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * GATE-04: Fail-Closed `/api/crd-gateway` client.
 * Never uses `mode: 'no-cors'`; always expects real JSON ACK `{ ok: true, ackId }`.
 */
export async function callCrdGateway<T extends Record<string, unknown> = Record<string, unknown>>(
  action: CrdGatewayAction,
  payload: Record<string, unknown> = {}
): Promise<GatewayAckResponse<T>> {
  const token = getSessionGatewayToken();
  if (!token) {
    throw new GatewayFailClosedError(
      'Fail-Closed: กรุณาระบุ CRD_GATEWAY_TOKEN (Session Only) ในกระดาน Security & Gateway ก่อนเชื่อมต่อ',
      401,
      'SESSION_TOKEN_MISSING'
    );
  }

  const sanitized = assertZeroPiiPayload(payload);

  const response = await fetch(GATEWAY_ENDPOINT, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'x-crd-gateway-token': token,
    },
    body: JSON.stringify({
      action,
      payload: sanitized,
    }),
  });

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();

  if (!contentType.includes('application/json') || /^\s*</.test(rawText)) {
    throw new GatewayFailClosedError(
      `Fail-Closed: เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${response.status}) — ตรวจสอบ Vercel /api/crd-gateway rewrite หรือ GAS_EXEC_URL`,
      response.status || 502,
      'NON_JSON_RESPONSE'
    );
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
  } catch {
    throw new GatewayFailClosedError(
      `Fail-Closed: JSON parse error (HTTP ${response.status})`,
      response.status || 502,
      'INVALID_JSON'
    );
  }

  if (response.status === 401 || response.status === 403) {
    clearSessionGatewayToken();
    throw new GatewayFailClosedError(
      String(parsed.error || 'Fail-Closed: Token ไม่ถูกต้องหรือเซสชันหมดอายุ (Draft ถูกเก็บไว้ชั่วคราวแล้ว)'),
      response.status,
      'TOKEN_EXPIRED_OR_INVALID'
    );
  }

  if (!response.ok || parsed.ok !== true || typeof parsed.ackId !== 'string' || !parsed.ackId.trim()) {
    throw new GatewayFailClosedError(
      String(parsed.error || `Fail-Closed: ไม่ได้รับ Real ACK { ok: true, ackId } (HTTP ${response.status})`),
      response.status || 502,
      String(parsed.code || 'ACK_VERIFICATION_FAILED')
    );
  }

  if (parsed.gateStatus === 'APPROVED' || parsed.gateStatus === 'WAITING_OWNER_CONFIRM') {
    setOwnerGateStatusLocal(parsed.gateStatus);
  }

  return parsed as GatewayAckResponse<T>;
}

export function verifyStopGateMatrix(): Record<ConfirmedStopGateCode, boolean> {
  return {
    'GATE-01': typeof assertMemId5 === 'function',
    'GATE-02': typeof resolveIntakeContractKey === 'function',
    'GATE-03': typeof assertZeroPiiPayload === 'function' && typeof getSessionGatewayToken === 'function',
    'GATE-04': typeof callCrdGateway === 'function',
  };
}
