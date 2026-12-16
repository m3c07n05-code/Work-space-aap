---
name: crd-docb-status-logger
description: 'Permanent post-run logger and conditional dual-sync workflow for canonical CRD WEB repository m3c07n05-code/Work-space-aap (mirror refs: njnatee99-ops/Work-space-aap & m3c07n05-code/CRD-WEB): updates the top LAST_RUN summary line under STATUS: IDLE (triggering lastTopHash Slack notifications without queuing loops), appends [EXECUTION REPORT] entries to the bottom of Google Doc B (CRD — Task Inbox & Remote Communication), uses compact 2-line logs on read-only runs, protects pollDocBToQueue/isDocBTopBlockActive_, performs read-back verification or fail-closed queue fallback, enforces 100% Zero-PII/Zero-Secrets, and syncs STATUS.md + CHANGELOG.md only on verified code/architecture changes.'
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
  - **Above first horizontal rule (`---`)**:
    1. Title (`CRD — Task Inbox & Remote Communication`)
    2. `STATUS: IDLE` (when no active task is queued)
    3. Single-line `LAST_RUN` summary directly below `STATUS: IDLE`:
       ```text
       LAST_RUN: <YYYY-MM-DD HH:mm:ss ICT> | <Commit> | <Topic> | <STATUS>
       ```
       *(Updating this single `LAST_RUN:` line changes `lastTopHash` in `00_Project_Manifest.json` so `Necz-CRD-Bot` posts Slack notifications automatically while `STATUS: IDLE` stays intact and never triggers an active-task queue loop.)*
    4. `[ANTIGRAVITY STANDING OPERATING RULES ...]` (preserve 100% intact). Never leave stale completed `[ACTIVE TASK: ...]` blocks or long execution logs above `---`.
  - **Below first horizontal rule (`---`)**: Strictly append-only chronological execution history.

---

## 2. Placement, Polling-Safety Guard & Entry Formats

1. **Dual-Position Doc B Update (Top `LAST_RUN:` + Bottom Append)**:
   - **Top (`LAST_RUN:` under `STATUS: IDLE`)**: Replace the existing `LAST_RUN:` line (or insert directly below `STATUS: IDLE` if absent) with:
     ```text
     LAST_RUN: <YYYY-MM-DD HH:mm:ss ICT> | <short SHA or none> | <Concise Topic> | <STATUS>
     ```
     Always keep `STATUS: IDLE` directly above `LAST_RUN:` and keep Standing Operating Rules untouched.
   - **Bottom (Append-Only)**: **NEVER** overwrite, truncate, reorder, or edit existing prior history below `---`. Only append chronologically at the very bottom of Doc B (`--tab t.0`).
2. **Protect 1-Minute Poller (`pollDocBToQueue` / `isDocBTopBlockActive_`)**:
   - Ensure `STATUS: IDLE`, the `LAST_RUN:` summary line, Standing Rules, and at least one horizontal rule (`---`) remain intact above the history log section so `isDocBTopBlockActive_` never mistakes a finished report for an active queued command.
   - Every appended entry **MUST** start with `[EXECUTION REPORT` and carry an explicit non-trigger `STATUS:` (`VERIFIED_COMPLETE` | `STILL_RUNNING` | `AWAITING_CHECK` | `FAILED` | `READ_ONLY_NO_CHANGES`).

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
- Pure Read-Only / Q&A / Clarification (0 files changed, no build/test run): log **Format A (2 lines)** + update `LAST_RUN:` ONLY in Doc B (or `docs/DOC_B_SYNC_QUEUE.md`).
- Unverified / Failed / Diagnostic runs without code changes: log **Format B** + update `LAST_RUN:` ONLY in Doc B (or fallback).
- **DO NOT modify** `STATUS.md` or `CHANGELOG.md` (`REPO_DOCS_SYNC: SKIPPED_NO_VERIFIED_CODE_CHANGE`).

### Condition B — Verified Code or Architecture Changes
*(Applies ONLY when BOTH are true: (1) code, config, skill, test, or architecture files were created/modified, AND (2) `typecheck`/`lint`/`build` (and tests when present) executed and verified `PASS` with zero errors)*
- Update `LAST_RUN:` at top of Doc B + log **Format B** (`[EXECUTION REPORT]`) at bottom of Doc B, **AND** perform a concise local repository doc sync:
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
   Record the prior character length (`PRIOR_LEN`), inspect the top `STATUS: IDLE` / `LAST_RUN:` lines, confirm at least one `---` separator exists above log history, and verify zero secrets/PII appear in your draft entries.
3. Update the top `LAST_RUN:` line directly below `STATUS: IDLE` (replacing any prior `LAST_RUN: ...` line via `gdocs mutate replace` or inserting right after `STATUS: IDLE\n` via `gdocs mutate insert`) without disturbing Standing Rules, then append at the bottom:
   ```bash
   gdocs mutate append 1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q "$REPORT_BLOCK" --tab t.0
   ```
4. Immediately perform **Read-Back Verification**:
   ```bash
   gdocs readonly structure 1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q --tab t.0
   gdocs readonly dump-body 1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q --tab t.0
   ```
   Confirm the new `LAST_RUN:` line sits directly below `STATUS: IDLE`, `AFTER_LEN > PRIOR_LEN`, the new `[EXECUTION REPORT` appears at the bottom, and Standing Rules/prior history remain intact. Then state `DOC_B_SYNC: VERIFIED_READBACK`.

### Mode 2: Fail-Closed Fallback Mode (when auth/access fails or Read-Back fails)
- **NEVER** claim Doc B was updated.
- Append the exact report (plus the ready `LAST_RUN:` line and `DOC_B_SYNC: LOCAL_FALLBACK_PENDING_AUTH`) to `docs/DOC_B_SYNC_QUEUE.md` (creating `docs/` if missing).
- Print the ready-to-paste `LAST_RUN:` line and report block directly in chat.

---

## 5. Mandatory CRD Safety & Context Rules

- **100% Zero-PII & Zero-Secrets**: NEVER write member names, 5-digit `Mem_ID` values, loan/contract numbers, debt amounts, `CRD_GATEWAY_TOKEN`, `GEMINI_API_KEY`, `GH_PAT`, webhook URLs (`/exec`), or credentials into Doc B, `docs/DOC_B_SYNC_QUEUE.md`, `STATUS.md`, or `CHANGELOG.md`.
- **No Unapproved Mutations**: Strictly preserve `Code.gs`, `NO_AUTO_PRINT` (`Paper = 0`), `NO_AUTO_SEND` (SMS/Email), and `NO_MOCK_SUCCESS`.
- **Auto-Commit & Push Policy (Standing Rule #3)**: Inside an Antigravity Project with `m3c07n05-code/Work-space-aap` attached, `AUTO-COMMIT` & `git push origin main` immediately after completing an owner-assigned task ONLY when all required verification gates pass 100% (`npm run lint`, `npx eslint .`, `npm run build` when runtime code changed, tests, and Zero-PII/Zero-Secrets = 0 leaks). Never push unverified/failing code or push to retired/archive repos.
- **Truthful Status Discipline**: Never mark `STATUS: VERIFIED_COMPLETE` if verification commands failed, were skipped on code changes, or background tasks remain active.
- **Boundary Separation**: Never write UI snapshots to Doc B (UI snapshots belong strictly to `CRD_WEB_UI_SNAPSHOT` per `crd-ui-snapshot-sync`).
