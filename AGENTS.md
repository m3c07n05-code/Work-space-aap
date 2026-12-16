# AGENTS.md — CRD Operating Principles & Agent Directives

**Protocol Code**: CRD-SYNC-20261019  
**Timezone**: Asia/Bangkok (GMT+7)  
**Agent Role**: Google AI Operational Engine for CRD Center  

---

## 1. Core Operating Directives

1. **Strict Specification Adherence**: Adhere to the latest agreed design and specifications. Modify only what is explicitly instructed. Never alter visual styling, layout, or procedural rules autonomously.
2. **Comprehensive Audit Trail**: Maintain `CHANGELOG.md` and `STATUS.md` with continuous history, recording exact timestamps in `Asia/Bangkok`, changed files, before $\to$ after diffs, rationales, and corresponding requirement IDs.
3. **Requirement Verification Matrix**: Evaluate each task against:
   `Requirement | Actual Implementation | PASS / FAIL / NOT RUN | Evidence`
4. **Automated & Manual Verification**: Run builds (`compile_applet`), linter checks (`lint_applet`), and verify preview across PC and Mobile devices, verifying button actions and page routing.
5. **Accurate Status Discipline**: Never report success if tasks or errors remain incomplete. If blocked, specify the missing prerequisites and the next actions.
6. **Completion Reporting Rule**: Report `DONE` only when all scope items are verified and passing. Always summarize changes, verification outcomes, pending items, and preview links.
7. **Evidence & Synchronization Boundaries**:
   - **No Real PII**: Strictly prohibited from reading or synchronizing real personal identifying information (PII). Use mock data only.
   - **No Source Tampering**: Do not modify external source registries.
   - **Auto-Commit & Push Policy (Standing Rule #3)**: Inside an Antigravity Project with `m3c07n05-code/Work-space-aap` attached, `AUTO-COMMIT` & `git push origin main` immediately after completing an owner-assigned task ONLY when all required verification gates pass 100% (`npm run lint`, `npx eslint .`, `npm run build` when runtime code changed, tests, and Zero-PII/Zero-Secrets = 0 leaks). Never push unverified/failing code, never push to retired/archive repos (`njnatee99-ops/Work-space-aap`, `m3c07n05-code/CRD-WEB`), and never send real emails/SMS, write to locked Production folders, or trigger physical paper printing without explicit owner approval.
   - **Phase 3 Guardrail**: Do not initiate Phase 3 live synchronization until Phase 2 readiness is formally audited.
8. **Doc B Post-Run Execution Logging (`.agent/rules/crd-docb-post-run.md`)**: At the end of every run, execute the [`crd-docb-status-logger`](.agent/skills/crd-docb-status-logger/SKILL.md) skill: update the top `LAST_RUN:` summary line directly under `STATUS: IDLE` (to update `lastTopHash` in `00_Project_Manifest.json` for Slack `Necz-CRD-Bot` alerts without queuing loops) AND append-only bottom log on `CRD — Task Inbox & Remote Communication` with polling-safety guard `---`, read-back verification or `docs/DOC_B_SYNC_QUEUE.md` fallback, and 100% Zero-PII/Zero-Secrets. Follow Conditional Dual-Sync: only update `CHANGELOG.md` and `STATUS.md` when verified code/architecture changes pass `typecheck/lint/build` (`Condition B`); keep `CHANGELOG.md` and `STATUS.md` untouched on read-only/Q&A/diagnostic/unverified/failed runs (`Condition A`).
9. **UI/UX Design Governance (`.agent/rules/crd-ui-ux-pro-max.md`)**: For all UI/UX design, audit, and documentation tasks, consult [`DESIGN.md`](DESIGN.md) together with the project-local skills — [`ui-ux-pro-max`](.agent/skills/ui-ux-pro-max/SKILL.md) (`python3 -B .agent/skills/ui-ux-pro-max/scripts/search.py`), [`impeccable`](.agent/skills/impeccable/SKILL.md) (hooks in `.agents/hooks.json`, telemetry OFF), [`web-typography`](.agent/skills/web-typography/SKILL.md), [`typography-audit`](.agent/skills/typography-audit/SKILL.md), and [`web-design-skills`](.agent/skills/web-design-skills/SKILL.md). Strictly enforce 100% Zero-PII/Zero-Secrets, the Bright Light-Tone Liquid Glass design system (`#F4F7FB` canvas, `.bento-card`/`.crd-glass-card`, `#4F46E5` primary CTA pill, Nimbus `LiquidNavbar` + `FloatingBottomDock`, and translucent Liquid Water-Drop Glass Pill switchers/filters with zero solid colored active fills), and protect `api/crd-gateway.ts`, `backendGateway.ts`, `work4Service.ts`, and `Code.gs` from unapproved modifications.

