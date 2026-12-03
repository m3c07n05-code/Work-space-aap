declare const __crdBrand: unique symbol;

export type Branded<T, B extends string> = T & { readonly [__crdBrand]: B };

/** GATE-01: Strictly 5-digit member ID string preserving leading zeros (e.g. "00123"). */
export type MemId5 = Branded<string, 'MemId5'>;

/** GATE-02 Primary contract key (canonical loan contract identifier). */
export type NewLoanId = Branded<string, 'NewLoanId'>;

/** GATE-02 Legacy / detail intake key — MUST retain exact spelling `Loan_ID_Detial`. */
export type LoanIdDetial = Branded<string, 'LoanIdDetial'>;

/** Financial Pass-Through: opaque currency text from source; never summed or recalculated client-side. */
export type OpaqueSourceAmount = Branded<string, 'OpaqueSourceAmount'>;

/** Report month identifier formatted as YYYY-MM (CE). */
export type YearMonth = Branded<string, 'YearMonth'>;

export type OwnerGateStatus = 'WAITING_OWNER_CONFIRM' | 'APPROVED';

export type ContractKeyResolutionStatus = 'RESOLVED' | 'UNRESOLVED_CONTRACT_KEY';

export type ColumnMappingStatus = 'รอระบุ' | 'ยืนยันแล้ว';

export type ConfirmedStopGateCode = 'GATE-01' | 'GATE-02' | 'GATE-03' | 'GATE-04';

export interface StopGateDescriptor {
  code: ConfirmedStopGateCode;
  titleTh: string;
  ruleSummary: string;
  status: 'ENFORCED';
}

export interface ContractKeyResolution {
  NewLoanID: NewLoanId | null;
  Loan_ID_Detial: LoanIdDetial | null;
  contractKeyStatus: ContractKeyResolutionStatus;
}

export interface MemberRecord {
  Mem_ID: MemId5;
  branchCode: string;
  memberStatus: string;
  shareAmount: OpaqueSourceAmount;
  depositAmount: OpaqueSourceAmount;
  totalContractsCount: number;
  reportMonth: YearMonth;
}

export interface ContractRecord {
  Mem_ID: MemId5;
  NewLoanID: NewLoanId | null;
  Loan_ID_Detial: LoanIdDetial | null;
  contractKeyStatus: ContractKeyResolutionStatus;
  contractType: string;
  loanAmount: OpaqueSourceAmount;
  principalBalance: OpaqueSourceAmount;
  lateCountLabel: string;
  reportMonth: YearMonth;
  cutoffDate: string;
}

export interface TerminationCase {
  caseId: string;
  Mem_ID: MemId5;
  NewLoanID: NewLoanId | null;
  Loan_ID_Detial: LoanIdDetial | null;
  contractKeyStatus: ContractKeyResolutionStatus;
  resolutionStatus: 'มีมติพ้น' | 'พ้นจริง';
  principalBalance: OpaqueSourceAmount;
  reportMonth: YearMonth;
  cutoffDate: string;
  emailReceivedAt: string | null;
  actionAt: string | null;
}

export interface FollowUpLog {
  logId: string;
  Mem_ID: MemId5;
  NewLoanID: NewLoanId | null;
  Loan_ID_Detial: LoanIdDetial | null;
  contractKeyStatus: ContractKeyResolutionStatus;
  stage: string;
  outcome: string;
  arrearsAmount: OpaqueSourceAmount;
  loggedAt: string;
}

export interface ColumnMappingEntry {
  colKey: string;
  sourceSheet: string;
  rawHeader: string;
  freqRank: number;
  isCoreKey: boolean;
  /** Strictly read-only reference suggestion; never auto-copied to `confirmedMeaningTh`. */
  dictHintTh: string;
  confirmedMeaningTh: string;
  status: ColumnMappingStatus;
  updatedAt: string | null;
}

export interface GatewayAckBase {
  ok: true;
  ackId: string;
  action?: string;
  gateStatus?: OwnerGateStatus;
  serverTimeBangkok?: string;
}

export type GatewayAckResponse<T extends Record<string, unknown> = Record<string, unknown>> =
  GatewayAckBase & T;
