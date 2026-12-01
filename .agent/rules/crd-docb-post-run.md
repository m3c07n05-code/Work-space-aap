# Rule: CRD Doc B Post-Run Logger & Conditional Dual-Sync

At the end of every conversation run, inspection, or implementation task in canonical `CRD WEB` repository (`m3c07n05-code/Work-space-aap`, branch `main`), invoke the `crd-docb-status-logger` skill before concluding:

1. **Target & Layout**: Append-only bottom logging to **Doc B** (`CRD — Task Inbox & Remote Communication`, File ID `1UL_maGIJiMm8N6f0sUIYwAkFsqpHLz4HrZbkQZTZn7Q`, `--tab t.0`). Keep the clean `STATUS: IDLE` dispatch header above the first horizontal rule (`---`) intact and append all reports strictly below `---`.
2. **Prevent Read-Only Log Bloat**:
   - **Pure Read-Only / Q&A / Clarification (0 files changed, no build/test run)**: Append a compact **2-line** entry:
     - `[EXECUTION REPORT — READ-ONLY] <YYYY-MM-DD HH:mm:ss ICT> | Topic: <Concise Summary>`
     - `STATUS: READ_ONLY_NO_CHANGES | REPO_DOCS_SYNC: SKIPPED_NO_VERIFIED_CODE_CHANGE | DOC_B_SYNC: VERIFIED_READBACK`
   - **Code / Config / Build / Test / Deploy Runs**: Append the full structured `[EXECUTION REPORT]` block starting with non-trigger `STATUS: VERIFIED_COMPLETE | STILL_RUNNING | AWAITING_CHECK | FAILED`.
3. **Conditional Dual-Sync**:
   - **Condition A (Read-Only / Q&A / Diagnostic / Unverified / Failed)**: Log ONLY to Doc B (or `docs/DOC_B_SYNC_QUEUE.md` fallback). Do **NOT** touch `STATUS.md` or `CHANGELOG.md`.
   - **Condition B (Verified Code / Architecture Change — files edited AND `typecheck`/`lint`/`build`/tests PASS)**: Log full `[EXECUTION REPORT]` to Doc B **AND** update `CHANGELOG.md` + `STATUS.md` (`REPO_DOCS_SYNC: UPDATED (STATUS.md, CHANGELOG.md)`).
4. **Read-Back or Fail-Closed**: Verify via `gdocs readonly structure` / `dump-body` (`AFTER_LEN > PRIOR_LEN`). Otherwise write to `docs/DOC_B_SYNC_QUEUE.md` (`DOC_B_SYNC: LOCAL_FALLBACK_PENDING_AUTH`) and output the block in chat.
5. **Hard Safety Guards**: 100% Zero-PII & Zero-Secrets across Doc B, `STATUS.md`, and `CHANGELOG.md`; preserve `Code.gs`, `NO_AUTO_PRINT`, `NO_AUTO_SEND`, and `NO_MOCK_SUCCESS`.
