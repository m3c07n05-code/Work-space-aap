# CRD Round 2 P0 Diff Summary (Review Branch Ready)

- **Target Branch Policy:** Push to a dedicated `review` branch ONLY (do NOT push directly to `main` or auto-deploy).
- **Zero-PII Compliance:** Verified. No real member names, member IDs, contract numbers, or secrets included.

## 1. `BranchPortalV2_v3_P0.html`

1. **Dynamic Reporting Period (Asia/Bangkok 1–7 rule):**
    - Replaced hardcoded `2027-01` (`#periodCode`, `#periodThai`, `state.period`) with `getDefaultReportingPeriod()` using `Asia/Bangkok` timezone.
    - Days `1–7` automatically select the previous month (e.g., `2027-01-01..07` → `2026-12` / `ธันวาคม 2569`); day `8+` selects the current month.
1. **Server-Verified `acknowledgeRecord(refId)`:**
    - Converted `acknowledgeRecord()` to `async`.
    - When `API_URL` is configured, sends `POST` (`action: "acknowledge_check"`, `ref_id`, `branch_code`, `expected_version`) to `QueueGateway_v2`.
    - Transitions to `CLOSED_ACK` and persists to `localStorage` **only** after server responds `{ ok: true, status: "CLOSED_ACK" }`; on API failure, surfaces an error toast and preserves existing status.
1. **TEST Branch Support:**
    - Added `"TEST"` (`ทดสอบระบบ`, `m3c07n05@gmail.com`) to `BRANCHES` for isolated simulation testing.
    - Preserved all 7 topics in locked order, `ครับ` wording, and zero `Zero-PII` wording in branch-facing UI.

## 2. `QueueGateway_v2_P0.gs`

1. **Zero-PII Cloud Sheet Guard (`RAW_01` & `CHECK_01`):**
    - Removed `mem_id`, `member_name`, `member_name_raw`, `member_name_live`, `contract_no`, `contract_no_raw`, `contract_no_live`, and `diff_detail` columns from cloud sheets in `setup_v2_project()`, `v2HandleSubmitExitUnified_()`, and `v2HandlePostCms2CheckResult_()`.
    - Replaced row identity with truncated SHA-256 `row_hash` (16 hex chars) + Zero-PII metadata/status flags only.
1. **Empty Check Result Guard (`v2HandlePostCms2CheckResult_`):**
    - Added `totalChecked = matchCount + mismatchCount + missingCount` and explicit `isZeroConfirmed` flag.
    - When `totalChecked === 0 && !isZeroConfirmed`, sets `status = 'NEEDS_REVIEW'` and `ack_status = 'BLOCKED_EMPTY_RESULT'` (never `MATCHED_READY`).
1. **Revision & Idempotency Guards:**
    - Added `expected_version` validation (`VERSION_MISMATCH`) in `v2HandlePostCms2CheckResult_()` and `v2HandleAcknowledgeCheck_()`.
    - Made `v2HandleAcknowledgeCheck_()` idempotent if already `CLOSED_ACK` (`already_closed: true`).
    - Added `'TEST'` branch entry (`m3c07n05@gmail.com`, `is_test: true`) to `V2_CONFIG.BRANCHES`.
