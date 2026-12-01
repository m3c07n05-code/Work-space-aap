---
name: crd-docb-status-logger
description: 'Permanent post-run logger and conditional dual-sync workflow for canonical CRD WEB repository m3c07n05-code/Work-space-aap (mirror refs: njnatee99-ops/Work-space-aap & m3c07n05-code/CRD-WEB): safely appends [EXECUTION REPORT] entries to the bottom of Google Doc B (CRD — Task Inbox & Remote Communication), uses compact 2-line logs on read-only runs, protects pollDocBToQueue/isDocBTopBlockActive_, performs read-back verification or fail-closed queue fallback, enforces 100% Zero-PII/Zero-Secrets, and syncs STATUS.md + CHANGELOG.md only on verified code/architecture changes.'
---
# CRD WEB — Permanent Doc B Execution Logger & Conditional Dual-Sync

Run this procedure at the end of every session, diagnostic check, or implementation run in the canonical CRD WEB workspace (`m3c07n05-code/Work-space-aap`, branch `main`; mirror/reference targets: `njnatee99-ops/Work-space-aap`, `m3c07n05-code/CRD-WEB`) before sending the final response.

---

## 1. Target Doc B Document & Layout

- **Title**: `CRD — Task Inbox & Remote Communication`
- **Google Doc File ID**: `1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q`
- **Tab ID**: `t.0`
- **Link**: https://docs.google.com/document/d/1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q/edit
- **Document Structure**:
  - **Above first horizontal rule (`---`)**: Clean dispatch header showing `STATUS: IDLE` (when idle) or active dispatch task. Never place stale deployment summaries or completed logs above `---`.
  - **Below first horizontal rule (`---`)**: Strictly append-only chronological execution history.

---

## 2. Placement, Polling-Safety Guard & Entry Formats

1. **Append-Only at Bottom**:
   - **NEVER** overwrite, truncate, reorder, or edit existing prior history or the top active-task dispatch block.
   - Only append chronologically at the very bottom of Doc B (`--tab t.0`).
2. **Protect 1-Minute Poller (`pollDocBToQueue` / `isDocBTopBlockActive_`)**:
   - Ensure at least one horizontal rule (`---`) remains intact between the top dispatch block and the history log section below so top-block SHA-256 polling is unaffected.
   - Every appended entry **MUST** start with `[EXECUTION REPORT` and carry an explicit non-trigger `STATUS:` (`VERIFIED_COMPLETE` | `STILL_RUNNING` | `AWAITING_CHECK` | `FAILED` | `READ_ONLY_NO_CHANGES`) so `isDocBTopBlockActive_` never mistakes a report for an active command.

3. **Choose Format by Run Type (Prevent Read-Only Log Bloat)**:

### Format A — Compact 2-Line Format (Pure Read-Only / Q&A / Clarification Turns)
Use this concise 2-line entry whenever **0 files were created/modified** and **no code, build, or test suite was executed**:

```text
[EXECUTION REPORT — READ-ONLY] <YYYY-MM-DD HH:mm:ss ICT> | Topic: <Concise Question or Check Summary>
STATUS: READ_ONLY_NO_CHANGES | REPO_DOCS_SYNC: SKIPPED_NO_VERIFIED_CODE_CHANGE | DOC_B_SYNC: VERIFIED_READBACK
```

### Format B — Full Structured Format (Code, Config, Build, Test, or Deploy Runs)
Use this full scannable template whenever **any file was created/modified OR any build/lint/test suite was executed** (`YYYY-MM-DD HH:mm:ss ICT`):

```text
[EXECUTION REPORT] <YYYY-MM-DD HH:mm:ss ICT> | Run/Topic: <Concise Run Summary>
STATUS: VERIFIED_COMPLETE | STILL_RUNNING | AWAITING_CHECK | FAILED
Meta: <Agent / Model ID> | Branch: <git branch> | Commit: <short SHA or uncommitted>
Files:
- Inspected: <comma-separated paths or none>
- Created: <comma-separated paths or none>
- Modified: <comma-separated paths or none>
Real Features by Category:
- Front-End (Operations & Work): <real features touched/verified, or none>
- Back-End (Engine & Scripts): <real features touched/verified, or none>
- Security & Others (Gateway, Manifest, Logs, Rules & Utilities): <real features touched/verified, or none>
Verification:
- typecheck: <PASS | FAIL | NOT_RUN>
- lint: <PASS | FAIL | NOT_RUN>
- build: <PASS | FAIL | NOT_RUN>
- tests: <exact suite counts or NOT_RUN>
REPO_DOCS_SYNC: UPDATED (STATUS.md, CHANGELOG.md) | SKIPPED_NO_VERIFIED_CODE_CHANGE
DOC_B_SYNC: VERIFIED_READBACK | LOCAL_FALLBACK_PENDING_AUTH
```

---

## 3. Conditional Dual-Sync Rule (`STATUS.md` & `CHANGELOG.md`)

Classify every run strictly into Condition A or Condition B before finishing:

### Condition A — Read-Only, Q&A, Diagnostic, Unverified, or Failed Runs
- Pure Read-Only / Q&A / Clarification (0 files changed, no build/test run): log **Format A (2 lines)** ONLY to Doc B (or `docs/DOC_B_SYNC_QUEUE.md`).
- Unverified / Failed / Diagnostic runs without code changes: log **Format B** ONLY to Doc B (or fallback).
- **DO NOT modify** `STATUS.md` or `CHANGELOG.md` (`REPO_DOCS_SYNC: SKIPPED_NO_VERIFIED_CODE_CHANGE`).

### Condition B — Verified Code or Architecture Changes
*(Applies ONLY when BOTH are true: (1) code, config, skill, test, or architecture files were created/modified, AND (2) `typecheck`/`lint`/`build` (and tests when present) executed and verified `PASS` with zero errors)*
- Log **Format B** (`[EXECUTION REPORT]`) to Doc B, **AND** perform a concise local repository doc sync:
  1. **`CHANGELOG.md`**: Prepend a compact dated entry (`YYYY-MM-DD HH:mm:ss Asia/Bangkok`) summarizing change scope, affected category (`Front-End` / `Back-End` / `Security & Others`), key modified files, and verification result without deleting or rewriting prior history.
  2. **`STATUS.md`**: Refresh only the current verified status snapshot while preserving all existing governance rules and historical milestones intact.
- Record `REPO_DOCS_SYNC: UPDATED (STATUS.md, CHANGELOG.md)`.

---

## 4. Read-Back Verification & Fail-Closed Delivery Protocol

### Mode 1: Direct Write Mode (when `gdocs` / authorized connector is active)
1. Check auth cleanly:
   ```bash
   gdocs auth status
   ```
2. Read the current body baseline before writing:
   ```bash
   gdocs readonly dump-body 1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q --tab t.0
   ```
   Record the prior character length (`PRIOR_LEN`), confirm at least one `---` separator exists above log history, and verify zero secrets/PII appear in your draft entry.
3. Append at the bottom without touching top dispatch content:
   ```bash
   gdocs mutate append 1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q "$REPORT_BLOCK" --tab t.0
   ```
4. Immediately perform **Read-Back Verification**:
   ```bash
   gdocs readonly structure 1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q --tab t.0
   gdocs readonly dump-body 1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q --tab t.0
   ```
   Confirm `AFTER_LEN > PRIOR_LEN`, the new entry appears at the bottom, and top dispatch/prior history remain intact. Then state `DOC_B_SYNC: VERIFIED_READBACK`.

### Mode 2: Fail-Closed Fallback Mode (when auth/access fails or Read-Back fails)
- **NEVER** claim Doc B was updated.
- Append the exact report (with `DOC_B_SYNC: LOCAL_FALLBACK_PENDING_AUTH`) to `docs/DOC_B_SYNC_QUEUE.md` (creating `docs/` if missing).
- Print the ready-to-paste report block directly in chat.

---

## 5. Mandatory CRD Safety & Context Rules

- **100% Zero-PII & Zero-Secrets**: NEVER write member names, 5-digit `Mem_ID` values, loan/contract numbers, debt amounts, `CRD_GATEWAY_TOKEN`, `GEMINI_API_KEY`, `GH_PAT`, webhook URLs (`/exec`), or credentials into Doc B, `docs/DOC_B_SYNC_QUEUE.md`, `STATUS.md`, or `CHANGELOG.md`.
- **No Unapproved Mutations**: Strictly preserve `Code.gs`, `NO_AUTO_PRINT` (`Paper = 0`), `NO_AUTO_SEND` (SMS/Email), and `NO_MOCK_SUCCESS`.
- **Truthful Status Discipline**: Never mark `STATUS: VERIFIED_COMPLETE` if verification commands failed, were skipped on code changes, or background tasks remain active. Never run unauthorized `git add/commit/push/deploy`.
- **Boundary Separation**: Never write UI snapshots to Doc B (UI snapshots belong strictly to `CRD_WEB_UI_SNAPSHOT` per `crd-ui-snapshot-sync`).
