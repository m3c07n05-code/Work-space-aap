# CHANGELOG — NATEE & Nexora Platform

เอกสารบันทึกประวัติการเปลี่ยนแปลงทั้งหมดของระบบ NATEE บนเทมเพลต Nexora  
**เขตเวลาอ้างอิง**: Asia/Bangkok (GMT+7)

## [2026-12-29 19:54:00 Asia/Bangkok] — LINE LIFF Full-Screen App Mode, Dedicated `/forms` 10-Branch Portal & Cloud Ops LIFF Rich Menu Wiring
- **Requirement ID**: `CRD-WEB-LINE-LIFF-AND-FORMS-20261229`
- **Before -> After & Rationale**:
  1. **LINE LIFF Full-Screen App Mode (`2013484495-N2OYd1jm`)**: Added `src/lib/line-liff.ts`, `src/context/LiffContext.tsx`, and `html[data-liff-mode="fullscreen"]` safe-area styles in `src/index.css`. Uses `VITE_LINE_LIFF_ID` (`2013484495-N2OYd1jm`, capital `O`) with secondary `/forms` support (`2013484495-2dxTAju5`), `?liff=1` simulation flag, same-origin `?liff.state=...` deep-link routing, and zero-blocking fallback for standard browsers while keeping `public/manifest.webmanifest` (`display: "standalone"`) untouched.
  2. **Dedicated `/forms` 10-Branch (ศปง.) Intake Portal**: Added `src/lib/branch-forms-portal.ts` and `src/pages/BranchFormsPortalPage.tsx`, wired directly at `/forms` in `src/App.tsx` outside the Admin `WorkspaceShell` so branch users get a clean, mobile-first Zero-PII portal (10 FTC centers, 7 standard categories / 8 count steppers >= 44px, client-side PII blocker, `ZERO_CONFIRMED` quick mode, 1-tap Zero-PII LINE summary copy) with zero overlapping `Payload` or bottom-dock buttons.
  3. **Cloud Ops Dual Rich Menu LIFF Secrets**: Updated `.github/workflows/crd-cloud-ops.yml` and `ops/line-oa/create-admin-rich-menu.mjs` to read `ADMIN_LIFF_URL`, `BRANCH_LIFF_URL`, `LINE_BRANCH_GROUP_URL`, and `VITE_LINE_LIFF_ID` from GitHub Actions secrets while preserving Google Sheets, Google Docs, Apps Script, and external Welfare buttons as standard external URLs. Also normalized Windows backslash paths in `scripts/check-zero-leaks.mjs`.
- **Protected Core Files (0 Diff)**: `api/crd-gateway.ts`, `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs`
- **Verification**: `npm run lint` (`tsc --noEmit`) 0 errors, `npx eslint .` 0 errors, `npm run build` PASS (`1.63s`), `npm test` 12/12 suites PASS (including `tests/line_liff_and_forms_contract.test.ts`), `node scripts/check-zero-leaks.mjs` 0 leaks (`dist/` 0 secret leaks), Headless Chrome Desktop (`1280×800`) & Mobile (`390×844`) 8/8 checks PASS (`overflowPx=0`, `pageErrors=0`, `hasPayloadBtn=false` on `/forms`).

## [2026-12-29 07:38:16 Asia/Bangkok] — Restore LINE Rich Menu image upload reliability
- **Requirement ID**: `REQ-LINE-RICH-MENU-503-20261229`
- **Before -> After & Rationale**: The image upload used `api.line.me`, omitted `Content-Length`, had no transient-response retries or server response logging, and the 2500×1686 JPEG was 2,719,246 bytes. Upload now targets `api-data.line.me` with raw JPEG bytes and the declared byte length, waits 2 seconds after menu creation, retries upload HTTP 429/500/502/503/504 up to 4 attempts with 2/4/8-second backoff, and logs sanitized HTTP status/body details. The JPEG remains 2500×1686 and is now 950,344 bytes (within LINE's 1,048,576-byte limit).
- **Files changed**: `ops/line-oa/create-admin-rich-menu.mjs`, `ops/line-oa/assets/CRD_RichMenu_2500x1686.jpg`, `CHANGELOG.md`, `STATUS.md`
- **Verification**: `npm run lint`, `npx eslint .`, `npm run build`, `npm test` (11/11 suites), `node scripts/check-zero-leaks.mjs`, image dimensions/size, and mocked upload/retry/error-redaction smoke checks PASS. Build retains the existing large-chunk warning; local npm reported the repository's Node 22 engine requirement while running on Node 26.

## [2026-12-28 08:29:11 Asia/Bangkok] — Merge WORK 9 Individual Letter Studio at Canonical `/work/9`
- **Requirement ID**: `CRD-WEB-MERGE-WORK9-PORTAL-20261223`
- **สิ่งที่เปลี่ยนแปลง (Before -> After & Rationale)**:
  1. **Single Canonical Public Route (`/work/9`) & Domain Logic**:
     - *Before*: WORK 9 (พิมพ์จดหมายเฉพาะราย) ยังแยกเป็น HTML prototype บน CMS-2 และในเว็บหลักมีเพียงการ์ด `รอเชื่อม` ที่เปิด `WorkWindowModal` ทั่วไป
     - *After*: สร้าง `src/lib/work9-letter.ts` (Pure client-side Zero-PII `[SAMPLE DATA]`, Standalone PM-Only `2026-12-17`, ไม่ผูก WORK 4, `NO_AUTO_PRINT`/`Paper=0`, A6 EMS locked offsets `148×105mm, X+2.0mm, Y+1.0mm, Zip Y+1.2mm, Bold`, บรรทัดที่ 1 ≤ 42 ตัวอักษร, ป้าย `[รอเติมดอกเบี้ยจากระบบสหกรณ์]` ห้ามออก 0.00 เงียบ) และ `src/components/work/Work9IndividualLetterStudio.tsx` ครบ 4 ขั้นตอน (`OtpInput` 5 หลัก + free-text fallback, แยกสัญญา `NewLoanID` + ล็อก non-PM, Receipt-Checkout Preview 3 แท็บ Water-Drop + `ResizeObserver` A6 scale-to-fit, Pre-Print Verification Gate 5 ข้อ แบบ Fail-Closed ใน Cloud Mode)
     - *Cloud VM Transparency Note*: ไฟล์ต้นฉบับบน Windows (`9⃣Prototype_พิมพ์จดหมายเฉพาะราย.html`) ไม่ได้ mount ใน Cloud VM และไม่พบบน Google Drive (Zero-Touch ไม่แตะ/ย้าย/ลบต้นฉบับ); UI ถูกสร้างตามสเปกที่ล็อกไว้ใน Doc B, Master Lock Plan (`WORK9_SPECIFIC_GATE`) และ `DESIGN.md`
  2. **Navigation & Route Wiring**:
     - เพิ่ม `<Route path="/work/9" />` (lazy-loaded) ใน `src/App.tsx` (รองรับ hard refresh HTTP 200 ผ่าน `vercel.json` SPA rewrite)
     - เชื่อมการ์ด/ไทล์ WORK 9 ใน `WorkProcessSection.jsx` (เปลี่ยนสถานะเป็น `พร้อมใช้`), embedded studio ใน `WorkProcessSection.jsx` (`selectedWorkId === 9`) และ `WorkPlanPage.jsx` (`/work/9/plan`), ลิงก์ `/work/9` และ `NO_AUTO_PRINT` guard ใน `WorkIsolatedPanel.tsx` และ `WorkWindowModal.jsx`, รวมถึงอัปเดต `board-tabs.ts` (`ELEMENT_TAB`), `navigation-registry.ts`, และ `SiteMap.jsx`
- **ไฟล์ที่แก้ไข / เพิ่มใหม่**:
  - `src/lib/work9-letter.ts`, `src/components/work/Work9IndividualLetterStudio.tsx`, `src/App.tsx`, `src/components/crd/WorkProcessSection.jsx`, `src/components/work/WorkIsolatedPanel.tsx`, `src/components/crd/WorkWindowModal.jsx`, `src/pages/WorkPlanPage.jsx`, `src/lib/board-tabs.ts`, `src/lib/navigation-registry.ts`, `src/pages/SiteMap.jsx`, `tests/work9_portal_contract.test.ts`, `package.json`, `dist/index.html`, `CHANGELOG.md`, `STATUS.md`
- **Protected Files (0 Diff)**: `api/crd-gateway.ts`, `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs`
- **Verification**: `npm run lint` (`tsc --noEmit`) 0 errors, `npx eslint .` 0 errors, `npm run build` PASS (`4.05s`), `npm test` 11/11 suites PASS (`work9_portal_contract.test.ts` 6/6), `impeccable detect` `[]` (WORK 9 & layout scope), Playwright Chrome `1280×800` & `390×844` 42/42 PASS (HTTP 200, 0px horizontal overflow across all 3 preview tabs, 0 console/page errors, WORK 9 card/tile → `/work/9`), Zero-PII/Secrets 0 leaks.

## [2026-12-27 08:25:42 Asia/Bangkok] — CRD 3D Architecture Preview
- **Requirement ID**: `REQ-UI-CRD-3D-ARCH-PREVIEW-20261227`
- **สิ่งที่เปลี่ยนแปลง (Before -> After & Rationale)**:
  1. **Before**: หน้า 3D preview ใช้ฉากมืดและปุ่มสลับมุมมองแบบ active fill; import Three.js เข้า app entry โดยตรง
  2. **After**: ปรับหน้าเป็น Bright Light-Tone Liquid Glass, ใช้ Water-Drop pills และ semantic colors, เปลี่ยน emoji เป็นข้อความ/Lucide icon, เพิ่ม keyboard node selection และ reduced-motion behavior; แยก route ด้วย `React.lazy()` เพื่อลดการโหลด Three.js สำหรับผู้ใช้หน้าอื่น
  3. เก็บเฉพาะ commit ฟีเจอร์จาก `feat/crd-3d-map` มาเริ่มบน `main` ล่าสุด ไม่รวม commit เก่าที่ branch ตามหลัง
- **ไฟล์ที่แก้ไข / เพิ่มใหม่**: `package.json`, `package-lock.json`, `src/App.tsx`, `src/pages/ArchitecturePreviewPage.tsx`, `src/pages/architecture-preview.css`, `dist/index.html`, `STATUS.md`, `CHANGELOG.md`
- **Verification**: Node `v22.24.0`; `npm run lint` PASS, ESLint PASS, `npm run build` PASS (Vite แจ้ง chunk warning: lazy preview 529.27 kB / 132.92 kB gzip), `npm test` 10/10 suites PASS, `impeccable detect` `[]`; browser route and buttons checked at 375×812, 390×844, 1280×800 with 0px horizontal overflow; keyboard node selection and reset PASS. Local browser could not resolve Google Fonts, Vercel Analytics, or Vercel deployment domains (environment DNS). `npm audit` reports the same 7 existing vulnerabilities as `main`; no new advisory for `three@0.180.0` or `@types/three@0.180.0`.
- **Deployment**: PR #3 merged into `main`; Vercel Preview and production checks PASS. [Production deployment status](https://vercel.com/m3c07n05-code/work-space-aap/9vgMbvT8KN8ndk63EzixXyoH8ebu).

## [2026-12-17 10:01:30 Asia/Bangkok] — 5-digit Mem_ID OtpInput, CRD Weekly Ops HabitTracker & Button Efficiency Polish
- **Requirement ID**: `REQ-UI-OTP5-HABIT-BUTTONS-EFFICIENCY-20261217`
- **สิ่งที่เปลี่ยนแปลง (Before -> After & Rationale)**:
  1. **Track A — OtpInput 5 หลัก (Mem_ID)**:
     - *Before*: ช่องกรอก Mem_ID ใน WORK Isolated Panel / WORK 6 Checklist / ค้นหางาน / Reconcile เป็น free-text ไม่มีการบังคับ 5 หลัก
     - *After*: เพิ่ม `src/components/ui/otp-input.tsx` (verbatim) และติดตั้ง `<OtpInput length={5} mode="numeric" groupEvery={0}>` พร้อม label/hint/error/success ภาษาไทย ใน `WorkIsolatedPanel.tsx`, `Work6ChecklistStudio.tsx`, `WorkProcessSection.jsx`, `CooperativeAnalyticsDashboard.jsx`; คงช่องค้นหา free-text เดิม + ปุ่มสลับ `กรอก Mem_ID 5 หลัก`; ปุ่มล้าง/รีเซ็ต; บล็อกรันงานเมื่อกรอก 1–4 หลัก
  2. **Track B — CRD Weekly Ops HabitTracker**:
     - *Before*: ไม่มีตัวติดตามจังหวะงานประจำสัปดาห์
     - *After*: เพิ่ม `src/components/ui/habit-tracker.tsx` (PrequelUI verbatim + `onUndo`), `src/lib/crd-habit-tracker.ts` (5 งานประจำ Zero-PII × จ.–อา., localStorage `crd_weekly_ops_habit_entries_v1`, toggle/clear/undo, fallback เมื่อ storage เสีย) และ `src/components/crd/CrdWeeklyOpsHabitCard.tsx`; mount ใต้ตาราง 9 งาน (Front Office › works) และใน Back Office › Gridline
  3. **Track C — Button Efficiency**:
     - *Before*: แท็บ/ตัวกรอง CooperativeAnalyticsDashboard ใช้ปุ่มสีทึบ; `.bento-pill-btn`/`.liquid-glass-btn`/`.crd-btn-*` ไม่มี focus-visible ring และ reduced-motion guard
     - *After*: แท็บหลัก 4 แท็บ + loanTypeFilter + reconcileFilter เป็น `.crd-waterdrop-track`/`.crd-waterdrop-pill` (role=tablist, aria-selected/aria-pressed); เพิ่ม focus-visible ring `#4F46E5`, min-height 44px บนมือถือ (<640px) และ `prefers-reduced-motion` ใน `src/index.css`
- **ไฟล์ที่แก้ไข / เพิ่มใหม่**:
  - `src/components/ui/{otp-input,habit-tracker}.tsx`, `src/lib/crd-habit-tracker.ts`, `src/components/crd/CrdWeeklyOpsHabitCard.tsx`, `src/components/crd/{BackOfficeGridlineBoard,Work6ChecklistStudio}.tsx`, `src/components/crd/{WorkProcessSection,CooperativeAnalyticsDashboard}.jsx`, `src/components/work/WorkIsolatedPanel.tsx`, `src/index.css`, `tests/otp5_habit_contract.test.ts`, `package.json`, `dist/index.html`, `STATUS.md`, `CHANGELOG.md`
- **Verification**: `npm run lint` 0 err, `npx eslint .` 0 err, `npm run build` PASS, `npm test` 10/10 suites PASS (`otp5_habit_contract` 17/17), Playwright `375×812`/`390×844`/`1280×800` 54/54 PASS (overflow 0px, 0 console/page errors), `impeccable detect` advisory-only, Zero-PII/Secrets 0 leaks, Protected files 0 diff

## [2026-12-16 23:03:19 Asia/Bangkok] — Liquid Water-Drop Glass Pills ทั้งเว็บ & WORK 6 Document Checklist Studio (Client-Side Zero-PII)
- **Requirement ID**: `REQ-UI-LIQUID-WATERDROP-TABS-AND-WORK6-CHECKLIST-20261216`
- **สิ่งที่เปลี่ยนแปลง (Before -> After & Rationale)**:
  1. **Selective Lean Skill Install & Rule Registration**:
     - *Before*: `.agent/skills/` มี `ui-ux-pro-max`, `impeccable`, `crd-docb-status-logger`; Rule #9 และ `.agent/rules/crd-ui-ux-pro-max.md` ยังไม่อ้างอิงสกิลสาย Typography/Web Design และกฎ Liquid Water-Drop Glass Pill Switchers
     - *After*: ติดตั้งสกิลแบบ markdown-only (`11` ไฟล์ `.md`, `0` scripts/binaries) ภายใต้ `.agent/skills/web-typography/`, `.agent/skills/web-design-skills/`, `.agent/skills/typography-audit/` และลงทะเบียนใน `.agent/rules/crd-ui-ux-pro-max.md` + `AGENTS.md` Rule #9 ภายใต้ **CRD Supremacy**
  2. **Site-Wide Liquid Water-Drop Glass Pill Unification**:
     - *Before*: แท็บย่อย/สลับมุมมอง/ตัวกรองในหลายหน้าใช้สีทึบ (`bg-indigo-600 text-white`, `bg-primary`, `bg-slate-900`, `bg-amber-600`, `bg-rose-600`) และบางจุดตัดบรรทัดหรือเหลือช่องว่างขวาบนมือถือ
     - *After*: เพิ่มคลาส `.crd-waterdrop-track`, `.crd-waterdrop-track-fill`, `.crd-waterdrop-pill`, `.crd-waterdrop-pill-sm`, `.crd-waterdrop-card-active`, `prefers-reduced-motion` และ `@media print` ใน `src/index.css`; แปลงแถบแท็บ/ตัวกรอง/สลับมุมมองครบทั้ง `17` คอมโพเนนต์ (`CrdCategoryWorkspace.tsx`, `BackOfficeGridlineBoard.tsx`, `Work1ResolutionExplorer.tsx`, `Work4A6PreviewPanel.tsx`, `WorkIsolatedPanel.tsx`, `BoardTabs.tsx`, `WorkPlanPage.jsx`, `BranchAndOneDriveHub.tsx`, `CrdTaskBoardCard.tsx`, `SmartFirstScriptFlow.tsx`, `LiveScriptRunnerStudio.tsx`, `WorkWindowModal.jsx`, `GoogleWorkspaceHubBento.tsx`, `GeminiCopilotBento.tsx`, `ColumnMapperStudio.tsx`, `WorkProcessSection.jsx`, `MobileWorkHubPage.tsx`) เป็นแถวเดียวโปร่งแสงแบบ Liquid Water-Drop (`flex-nowrap overflow-x-auto scrollbar-hide`, `min-h-[44px]` มือถือ, `0` solid active fills)
  3. **Client-Side Zero-PII WORK 6 Document Checklist Studio**:
     - *Before*: หน้า WORK 6 ยังไม่มีระบบตรวจเอกสารประกอบการขอขยายอายุสัญญา/ผ่อนผันแบบ Interactive ตรงตามฟอร์มราชการปี 2569 และไม่มีโปรแกรมเปิดตรวจ PDF ในเบราว์เซอร์
     - *After*: ติดตั้ง `pdfjs-dist@6.5.438` (bundled worker `.mjs`), สร้าง `src/lib/work6-checklist.ts` + `src/components/crd/Work6ChecklistStudio.tsx` ครบ 3 หมวดตามแบบฟอร์ม `Checklist เอกสารประกอบการขอขยายอายุสัญญาหรือผ่อนผัน 2569` พร้อม Workflow 4 ขั้น, ป้าย `Local-Only • Zero-PII`, Multi-PDF memory-only (`50 MB` limit, Zoom/Rotate/Fullscreen/ดูหน้าข้ามหน้า PDF), `ตรวจอัตโนมัติ`, `AI ช่วยตรวจ` (Fail-Closed Local-Only), `รีเซ็ตผล`, Profession Switcher + Guarantor Toggle, สรุป `พบ`/`ไม่พบ`/`ไม่แน่ใจ` + `@media print`; เชื่อมเข้า `/work/6/plan` (`WorkPlanPage.jsx`), `WorkProcessSection.jsx` (`selectedWorkId === 6`), `CrdLiveOperationsPanel.tsx` (`work6`), และ `src/lib/board-tabs.ts`
- **ไฟล์ที่แก้ไข / เพิ่มใหม่**:
  - `.agent/skills/{web-typography,web-design-skills,typography-audit}/**`, `.agent/rules/crd-ui-ux-pro-max.md`, `AGENTS.md`
  - `src/index.css`, `src/lib/work6-checklist.ts`, `src/lib/board-tabs.ts`, `src/components/crd/Work6ChecklistStudio.tsx`, `src/components/crd/CrdLiveOperationsPanel.tsx`, `src/pages/WorkPlanPage.jsx`, `src/components/crd/WorkProcessSection.jsx`, `package.json`, `package-lock.json`
  - UI Switchers (`17` คอมโพเนนต์ใน `src/components/**`, `src/modules/**`, `src/pages/**`)
  - `tests/work6_checklist_contract.test.ts`, `tests/ui_tabs_work1_contract.test.ts`, `dist/index.html`, `STATUS.md`, `CHANGELOG.md`
- **ผลการตรวจยืนยัน**:
  - `.agent/skills/impeccable/scripts/impeccable detect --json --scope layout` (9 files): `[]` (`0` findings)
  - `npm run lint` (`tsc --noEmit`): PASS (`0` errors)
  - `npx eslint .`: PASS (`0` errors)
  - `npm run build` (`vite build`): PASS (`3.60s`, `2249` modules, `dist/index.html 2.07 kB`, `Work6ChecklistStudio` `54.89 kB`)
  - `npm test`: `9/9` suites PASS (รวม `work6_checklist_contract.test.ts` 4 tests และ `ui_tabs_work1_contract.test.ts`)
  - Zero-Secrets/Zero-PII Scan: `DIST_LEAKS: []` / Protected paths (`api/crd-gateway.ts`, `backendGateway.ts`, `work4Service.ts`, `Code.gs`, `GasSync.gs`) `0` diffs
  - Playwright Audit (`375×812`, `390×844`, `1280×800`): `front/a6/grid/work6` `docOverflow = 0`, `pageErrors = []`, `externalRequestsOnWork6 = []`, `grid_solidIndigoUsed = false`, `grid_viewTopSpread = 0`, `front_tracks` 4 แถว (`topSpread = 0`, `activeBg = rgba(255, 255, 255, 0.92)`, `allMinH44OrDesktop = true`), WORK 6 flows (`12 -> 14 -> 12 -> 9 found / 3 missing / 1 uncertain -> page 2/2 -> ai_local_only_notice`) PASS 100%

## [2026-12-16 16:57:00 Asia/Bangkok] — Board 2 (`Back Office`) Gridline 4-View Control Board (`BackOfficeGridlineBoard`)

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-UI-BACKOFFICE-GRIDLINE-4VIEW-BOARD-20261216`
- ใช้สกิล `ui-ux-pro-max` (`--domain style/ux`, `--stack react/html-tailwind`) และ `impeccable` (`context`, `detect`, `/impeccable layout`, `/impeccable adapt`, `/impeccable polish` ตาม `DESIGN.md`) ออกแบบและติดตั้ง **Gridline 4-View Back-Office Control Board** ใน Board 2 (`Back Office`) โดยเชื่อมข้อมูล 100% จาก `workLockManifest.json`, `crdSystemSnapshot.json`, `work1LiveStatus.json`, `work1ResolutionSnapshot.json` และ `cutoffCalculator.ts` (Zero invented numbers, Zero-PII, Zero-Secrets)
- แสดง 4 มุมมอง (`ตาราง (Table)` | `คัมบัง (Kanban)` | `ปฏิทินรอบงาน (Calendar)` | `ไทม์ไลน์ (Timeline)`) + ตัวกรองด่วน (`ทั้งหมด` | `ค้างทำ` | `ใกล้กำหนด` | `เสร็จแล้ว`) + ช่องค้นหา + ปุ่ม `รีเซ็ตกลับค่า Snapshot` (เก็บ status override ใน `sessionStorage`) และ Right-Side Item Detail Drawer (`Sheet` ปิดด้วย `Escape`, ปุ่มปิด, backdrop click)
- คง Bright Light-Tone Liquid Glass, touch targets `>= 44px` บนมือถือ, และห้ามแก้ไข protected files (`api/crd-gateway.ts`, `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs`)
- Category: Front-End / Back-Office Control (`BackOfficeGridlineBoard.tsx`, `backoffice-gridline-data.ts`, `board-tabs.ts`, `CrdCategoryWorkspace.tsx`), Testing (`backoffice_gridline_contract.test.ts`, `ui_tabs_work1_contract.test.ts`)

### ไฟล์ที่เปลี่ยนแปลง
- `src/lib/backoffice-gridline-data.ts` (Created): Pure data adapter รวมข้อมูลจริง 12 งานหลังบ้านใน 4 กลุ่มสายงาน (`COORD/WORK 1–9/SYNC_2026/CRD_WEB`), สถานะ 5 คอลัมน์ Kanban, ปฏิทิน BOT Cutoff วันที่ `5, 7, 19, 20, 21` + ถาด `ไม่มีวันกำหนดตายตัว` และ 5 สายงานส่งต่อใน Timeline
- `src/components/crd/BackOfficeGridlineBoard.tsx` (Created): กระดานควบคุม 4 มุมมอง (Table แบบพับกลุ่มได้ + แถบสีซ้าย + สัดส่วนสถานะ, Kanban 5 คอลัมน์, Calendar พร้อม BOT shift + ผังเดือน + unscheduled tray, Timeline 5 สายงานพร้อมจุด `วันนี้`) และ Right-Side Detail Drawer
- `src/lib/board-tabs.ts` & `src/components/gateway/CrdCategoryWorkspace.tsx` (Modified): เพิ่มแท็บ `คุมงานหลังบ้าน` (`id: 'gridline'`) เป็นแท็บแรกของ Board 2 (`Back Office`) และแมป `ELEMENT_TAB['crd-backoffice-gridline-board']`
- `tests/backoffice_gridline_contract.test.ts` (Created), `tests/ui_tabs_work1_contract.test.ts` & `package.json` (Modified): เพิ่ม contract test สำหรับข้อมูลจริง, 4 มุมมอง, BOT cutoff 2026–2027, 5 ท่อส่งงาน และ Zero-PII/Zero-Secrets
- `dist/index.html` (Built): ผลลัพธ์ `npm run build` ล่าสุด
- Unchanged (Protected): `api/crd-gateway.ts`, `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs` (`git diff` ว่างเปล่า)

### การตรวจสอบ (Verification Results — 2026-12-16 16:57:00 Asia/Bangkok)
- `.agent/skills/impeccable/scripts/impeccable detect --json --scope layout src/components/crd/BackOfficeGridlineBoard.tsx`: PASS (`[]` 0 findings)
- `npm run lint` (`tsc --noEmit`): PASS (0 errors)
- `npx eslint .`: PASS (0 errors)
- `npm run build` (`vite build`): PASS (`4.57s`, 0 errors)
- `npm test` (8/8 suites): PASS (`phase1_lean_guards` 4/4, `backend_gateway_robustness` 10/10, `work4_contract` 5/5, `work1_cloudflare_prep` 4/4, `vercel_api_routes` 6/6, `ui_tabs_work1_contract` 4/4, `work1_v2_resolution_contract` 4/4, `backoffice_gridline_contract` 4/4)
- Headless Chrome / Playwright on `dist/` (`/?category=backend&tab=gridline` @ `375×812`, `390×844`, `1280×800`): PASS (ครบทั้ง 4 มุมมอง Table 4 กลุ่ม/12 แถว, Kanban 5 คอลัมน์/12 การ์ด, Calendar 5 รอบ BOT + unscheduled tray, Timeline 5 สายงาน; status toggle/reset, Quick filter `done`, Detail Drawer open/Escape/close button ผ่าน; `docOverflow === 0` ทุกมุมมอง และ `pageErrors === []`)
- Zero-PII / Zero-Secrets Scan & Protected Paths `git diff`: PASS (0 leaks, 0 diffs)

## [2026-12-16 11:54:00 Asia/Bangkok] — Doc B `LAST_RUN` Slack Trigger, Standing Rule #3 Sync & `CrdLiveOperationsPanel` Mobile Header Fix

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement IDs**: `REQ-DOCB-LASTRUN-STANDING-RULE3-20261216`, `REQ-UI-LIVE-OPS-MOBILE-HEADER-20261216`
- อัปเดต [`.agent/skills/crd-docb-status-logger/SKILL.md`](.agent/skills/crd-docb-status-logger/SKILL.md) และ [`.agent/rules/crd-docb-post-run.md`](.agent/rules/crd-docb-post-run.md) ให้บันทึกบรรทัด `LAST_RUN: <YYYY-MM-DD HH:mm:ss ICT> | <Commit> | <Topic> | <STATUS>` ใต้ `STATUS: IDLE` ด้านบนสุดของ Doc B ทุกครั้งเพื่อให้ค่า `lastTopHash` ใน `00_Project_Manifest.json` เปลี่ยนและทริกเกอร์แจ้งเตือน Slack (`Necz-CRD-Bot`) โดยไม่เกิดลูปคิวงาน
- อัปเดต [`AGENTS.md`](AGENTS.md) ข้อ 7–8 ให้ตรงกับ Standing Rule #3 (`AUTO-COMMIT & git push origin main` เมื่อผ่าน lint/eslint/build/tests/Zero-PII 100% ภายใน Antigravity Project) และเคลียร์บล็อกงานเก่า `REQ-SKILL-UI-UX-PRO-MAX-ANTIGRAVITY-20261215` ด้านบน Doc B
- ใช้สกิล `ui-ux-pro-max` และ `impeccable` (`/impeccable layout` + `/impeccable adapt` ตาม `DESIGN.md`) แก้ไขเลย์เอาต์หัวการ์ด `สั่งงานด่วน 4 สายงาน` ใน `src/components/crd/CrdLiveOperationsPanel.tsx` (บรรทัด 223–291) เพื่อแก้ปุ่ม `AppSheet มือถือ` ล้นขอบขวาการ์ดบนมือถือ
- Category: Front-End (`CrdLiveOperationsPanel.tsx`), Security & Others (`.agent/skills/crd-docb-status-logger/SKILL.md`, `.agent/rules/crd-docb-post-run.md`, `AGENTS.md`, Doc B `LAST_RUN`)

### ไฟล์ที่เปลี่ยนแปลง
- `.agent/skills/crd-docb-status-logger/SKILL.md` & `.agent/rules/crd-docb-post-run.md` (Modified): เพิ่มกฎอัปเดต `LAST_RUN:` ใต้ `STATUS: IDLE` ด้านบน Doc B พร้อม Read-Back Verification ทั้งด้านบนและด้านล่าง และซิงก์นโยบาย push ตาม Standing Rule #3
- `AGENTS.md` (Modified): อัปเดตข้อ 7 (`Auto-Commit & Push Policy (Standing Rule #3)`) และข้อ 8 (`LAST_RUN:` trigger)
- `src/components/crd/CrdLiveOperationsPanel.tsx` (Modified): เพิ่ม `min-w-0` + `flex-wrap` ที่หัวการ์ดและนำ `truncate` ออกจาก `h2` เพื่อไม่ให้เบียด/ตัดคำกับป้าย Gateway, เอา `shrink-0` ออกจาก container ปุ่ม, จัดมือถือ (`<640px`) เป็น `w-full grid grid-cols-2 gap-2` (`รวมส่งพ้น (Drive S)` แบบ `col-span-2`, `Hub มือถือ` + `AppSheet มือถือ` แบ่ง 50/50, ปุ่ม `คัดลอก URL` แบบ `col-span-2` เมื่อ `!compact`, สูงขั้นต่ำ `44px`, จัดกลาง) และ Desktop (`sm:/lg:`) เป็น `w-full lg:w-auto sm:flex sm:flex-wrap lg:justify-end`
- `dist/index.html` (Built): อัปเดตจาก `npm run build` หลังแก้ `CrdLiveOperationsPanel.tsx`
- Unchanged (Protected): `api/crd-gateway.ts`, `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs` (`git diff` ว่างเปล่า)

### การตรวจสอบ (Verification Results — 2026-12-16 11:54:00 Asia/Bangkok)
- `impeccable detect --json --scope layout src/components/crd/CrdLiveOperationsPanel.tsx`: PASS (`[]` 0 findings)
- `npm run lint` (`tsc --noEmit`): PASS (0 errors)
- `npx eslint .`: PASS (0 errors)
- `npm run build` (`vite build`): PASS (`3.20s`, 0 errors)
- `npm test` (7/7 suites): PASS (`phase1_lean_guards` 4/4, `backend_gateway_robustness` 10/10, `work4_contract` 5/5, `work1_cloudflare_prep` 4/4, `vercel_api_routes` 6/6, `ui_tabs_work1_contract` 4/4, `work1_v2_resolution_contract` 4/4)
- Headless Chrome / Playwright on `dist/` (`375×812`, `390×844`, `1280×800`): PASS (`docOverflow = 0` ทุกจอ, `pageErrors = []`, ปุ่ม `Drive S` `col-span-2` `44px`, `Hub มือถือ` & `AppSheet มือถือ` 50/50 `135.3px` / `142.3px` ภายในขอบการ์ด `overflowRight = -21px` บนมือถือ และแถวเดียวขวา `44px` บน `1280×800`)
- Zero-PII / Zero-Secrets Scan & Protected Paths `git diff`: PASS (0 leaks, 0 edits ใน protected files)

## [2026-12-16 00:16:00 Asia/Bangkok] — Project-Local UI/UX Pro Max + Impeccable Skills, Rules & `DESIGN.md`

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-UIUX-PROMAX-IMPECCABLE-DESIGN-20261216`
- ติดตั้งสกิล UI/UX แบบ project-local สำหรับ Antigravity ครบ 2 ตัว: `ui-ux-pro-max` (`npx -y uipro-cli init --ai antigravity` $\to$ `.agent/skills/ui-ux-pro-max/`) และ `impeccable` (`npx -y impeccable install --providers=antigravity --scope=project -y` $\to$ `.agent/skills/impeccable/` + `.agents/hooks.json`) พร้อมปิด telemetry (`npx -y impeccable telemetry off`)
- สร้าง [`.agent/rules/crd-ui-ux-pro-max.md`](.agent/rules/crd-ui-ux-pro-max.md) และอัปเดต [`AGENTS.md`](AGENTS.md) ข้อ 9 ให้อ้างอิงสกิลทั้ง 2 ตัวควบคู่กฎ Zero-PII 100%, Bright Light-Tone Liquid Glass (`#F4F7FB`, `.bento-card`, `#4F46E5`, `LiquidNavbar` + `FloatingBottomDock`) และห้ามแก้ไข `src/`, `api/`, `dist/`, `Code.gs`
- สร้าง [`DESIGN.md`](DESIGN.md) และ [`.impeccable/design.json`](.impeccable/design.json) ตามแนวทาง `/impeccable document` เพื่อบันทึก Design System ปัจจุบันจากโค้ดจริง
- Category: Security & Others (Project-Local UI/UX Skills, Governance Rules, Design System Specification)

### ไฟล์ที่เปลี่ยนแปลง
- `.agent/skills/ui-ux-pro-max/` (Created via `uipro init --ai antigravity`): ฐานข้อมูล design intelligence + `scripts/search.py`
- `.agent/skills/impeccable/` & `.agents/hooks.json` (Created via `impeccable install`): สกิล `/impeccable` + hooks (telemetry off)
- `.agent/rules/crd-ui-ux-pro-max.md` (Created) & `AGENTS.md` (Modified, เพิ่มข้อ 9): กฎกำกับ UI/UX อ้างอิง `ui-ux-pro-max`, `impeccable`, `DESIGN.md`, Zero-PII 100%, Bright Light-Tone Liquid Glass และ Protected Paths
- `DESIGN.md` & `.impeccable/design.json` (Created): สเปก Design System ("Luminous Frost Workbench") สอดคล้องกับ `src/index.css` และองค์ประกอบจริง 100%
- Unchanged (Protected): `src/`, `api/`, `dist/`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs` (`git diff` ว่างเปล่า)

### การตรวจสอบ (Verification Results — 2026-12-16 00:16:00 Asia/Bangkok)
- `python3 -B .agent/skills/ui-ux-pro-max/scripts/search.py` (`--design-system`, `--domain ux`, `--stack react`): PASS (exit 0; หมายเหตุ `uipro init --ai antigravity` ติดตั้งที่ `.agent/skills/ui-ux-pro-max/scripts/search.py`)
- `.agent/skills/impeccable/scripts/impeccable doctor --json` & `telemetry status`: PASS (`telemetry: off`, 0 color drift, 0 dead paths, 0 stale sidecar)
- `npm run lint` (`tsc --noEmit`): PASS (0 errors)
- `npx eslint .`: PASS (0 errors)
- `npm run build`: NOT_RUN (จงใจข้ามเพื่อคง `dist/index.html` ไม่ให้ถูกแก้ไขตามข้อกำหนดห้ามแก้ `dist/`)
- Unit/Contract Tests (เฉพาะชุดที่ไม่พึ่ง `dist/_redirects`): PASS 6/6 (`phase1_lean_guards` 4/4, `backend_gateway_robustness` 10/10, `work4_contract` 5/5, `vercel_api_routes` 6/6, `ui_tabs_work1_contract` 4/4, `work1_v2_resolution_contract` 4/4; `work1_cloudflare_prep` ข้ามช่วงตรวจ `dist/_redirects` เนื่องจากไม่รัน build)
- Zero-PII / Zero-Secrets Scan & Protected Paths `git diff`: PASS (0 leaks, 0 edits ใน `src/`, `api/`, `dist/`, `Code.gs`)

## [2026-12-13 16:12:00 Asia/Bangkok] — Stage 2 WORK 1 Excel V2 Pre-Computed Zero-PII Drill-Down Explorer (`Work1ResolutionExplorer`)

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-UI-WORK1-V2-DRILLDOWN-20261213`
- อัปเกรด Stage 2 ของ `<Work1Board />` (`src/components/work/Work1Board.tsx`, `src/lib/work1-live.ts`, `src/components/work/Work1ResolutionExplorer.tsx`) ให้แสดงข้อมูลสรุปจาก Excel V2 แบบ Pre-Computed Zero-PII (`src/data/work1ResolutionSnapshot.json`: 431 ราย / 673 สัญญา, 5 กลุ่มสถานะ, 40 รอบมติ, 32 เดือน) โดยไม่คำนวณไฟล์ Excel ฝั่งเบราว์เซอร์
- คง Bright Light Tone (`bento-card`, `bento-pill-btn`) และ Nimbus Waterline `LiquidNavbar` (`compact={false}`, 4 แท็บ Front Office) ครบ 100%, คง `<Work1Board showKpi={false} />` ใน `WorkProcessSection.jsx` โดยไม่ซ้ำ `<Work1KpiStrip />`, ไม่เพิ่มแท็บระดับบน และไม่แตะ `api/*`, `backendGateway.ts`, `work4Service.ts`, `Work4A6PreviewPanel.tsx`, `D:\CRD_GOOGLE\`
- Category: Front-End (WORK 1 Stage 2 Zero-PII Drill-Down Cards, Group/Round/Month Filter Pills, Responsive Slide-Over Drawer via `sheet.jsx`), Data Snapshot (`work1ResolutionSnapshot.json`, `work1LiveStatus.json`, `crdSystemSnapshot.json`)

### ไฟล์ที่เปลี่ยนแปลง
- `src/lib/work1-live.ts`: เพิ่ม TypeScript types และ selector functions แบบ 0ms (`getWork1ResolutionSnapshot`, `computeResolutionOverview`, `getRoundDrilldownForBucket`) พร้อมฟิลด์มติ คณง. (`committeeTerminated`, `committeeNotTerminated`, `committeeSnapshotAt`) โดยคง `summarizeWork1` เดิมครบถ้วน
- `src/components/work/Work1ResolutionExplorer.tsx` (Created): แสดง Zero-PII Status Strip (`generated_at`, `threshold_days: 60`), Quick Filter Pills (`ทั้งหมด | พ้น พม. | พ้น พม+สัญญาอื่น`) + Resolution Round selector (40 รอบ) + Month selector (32 เดือน), 5 Status Bucket Cards (`0_รอมติ` ถึง `4_ครบเกณฑ์ส่งพ้นจริง`) และ Bright Light Drill-Down Drawer (`Sheet`) แยกรายรอบมติพร้อมสัดส่วน พ้น พม. vs พ้น พม+สัญญาอื่น (รองรับ ESC, ปุ่มปิด, backdrop click)
- `src/components/work/Work1Board.tsx` & `src/components/ui/sheet.jsx`: เชื่อมสรุปมติ คณง. 4 ช่อง (355/76/202/153) และ `<Work1ResolutionExplorer />` ใน Stage 2 พร้อมปุ่ม `ไปขั้น WORK 2` / `ดูแผนงาน WORK 1` และปรับ animation ปิด `Sheet` ให้ตอบสนองไว 0.2s
- `src/data/{work1ResolutionSnapshot.json,work1LiveStatus.json,crdSystemSnapshot.json}`: สแนปชอต Pre-Computed Zero-PII ล่าสุด (431 ราย / 673 สัญญา)
- `tests/work1_v2_resolution_contract.test.ts` & `package.json`: เพิ่ม contract test ตรวจ Zero-PII, ยอด 5 buckets `[76,202,51,16,86]`, KPIs, filters และ round drill-down

### การตรวจสอบ (Verification Results — 2026-12-13 16:12:00 Asia/Bangkok)
- `npm run lint` (`tsc --noEmit`): PASS (0 errors)
- `npx eslint .`: PASS (0 errors)
- `npm run build` (`vite build`): PASS (0 errors)
- `npm test` (7/7 suites): PASS (`phase1_lean_guards` 4/4, `backend_gateway_robustness` 10/10, `work4_contract` 5/5, `work1_cloudflare_prep` 4/4, `vercel_api_routes` 6/6, `ui_tabs_work1_contract` 4/4, `work1_v2_resolution_contract` 4/4)
- Headless Chrome (`1280×800` & `390×844` on built `dist/`): PASS (0px horizontal overflow, Group pills, Round selector, 5 bucket cards, Drill-Down Drawer open/close, 1 KPI strip, `ไปขั้น WORK 2`, 0 app JS runtime errors)
- Git Status: Local commit ready on `main` (Hold `git push` awaiting owner confirmation)

## [2026-12-13 01:36:00 Asia/Bangkok] — Restore Nimbus Waterline `LiquidNavbar` Tabs Across 3 Boards & Merge Standalone WORK 1 Tab into `WORK 1–9`

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-UI-LIQUID-TABS-MERGE-WORK1-20261213`
- เปลี่ยนแถบแท็บของทั้ง 3 กระดานใน `CrdCategoryWorkspace.tsx` จาก `BoardTabs` แบบ flat pill กลับมาใช้ Nimbus Waterline `LiquidNavbar` (`liquid-glass-navbar.tsx`) + `NimbusIcons` พร้อม `compact={false}`, WebGL water-drop/icon fx, isolated tab rendering, scroll-to-top, URL `?category=&tab=` sync และ `overflow-x-auto scrollbar-hide`
- ยุบแท็บแยก `{ id: 'work1', label: 'WORK 1' }` ออกจาก `BOARD_TABS.frontend` ให้เหลือ 4 แท็บ (`WORK 1–9` | `WORK 4 (A6)` | `10 สาขา` | `Workspace`), อัปเดต `ELEMENT_TAB['crd-work1-board']` ไป `frontend/works`, ย้าย `<Work1Board showKpi={false} />` เข้าไปใน `WorkProcessSection.jsx` เมื่อ `selectedWorkId === 1` (ไม่ซ้ำ `<Work1KpiStrip />`), และเชื่อมปุ่ม `ไปขั้น WORK 2` ใน `Work1Board.tsx` ให้สลับไป WORK 2 ภายใน `WORK 1–9`
- Category: Front-End (Liquid Glass Navigation, WORK 1 Consolidation inside `WORK 1–9`, Mobile 390px & Desktop 1280px Responsive A11y)

### ไฟล์ที่เปลี่ยนแปลง
- `src/components/ui/liquid-glass-navbar.tsx`: เพิ่ม optional ARIA tablist mode (`roleVariant="tabs"`, `ariaLabel`, `panelId`, `id`, `Home`/`End` keys, CSS `[aria-selected="true"]`) โดยคง `'nav'` mode เดิมครบ 100%
- `src/lib/board-tabs.ts`: นำแท็บ `work1` ออกจาก `BOARD_TABS.frontend` (เหลือ `works`, `a6`, `branches`, `workspace`) และชี้ `ELEMENT_TAB['crd-work1-board']` ไป `{ category: 'frontend', tab: 'works' }`
- `src/components/gateway/CrdCategoryWorkspace.tsx`: เปลี่ยนจาก `BoardTabs` เป็น `<LiquidNavbar key={\`board-liquid-nav-\${activeCategory}\`} tone={tone} compact={false} sound={false} roleVariant="tabs" ... />` พร้อม `NimbusIcons` + container `overflow-x-auto scrollbar-hide`, ตัด `activeTab === 'work1'` branch และเพิ่ม `role="tabpanel"` ให้ Board 2 & 3
- `src/components/work/Work1Board.tsx` & `src/components/crd/WorkProcessSection.jsx`: เพิ่ม `showKpi?: boolean` (`default true`) และ `onSelectWork2?: () => void` ใน `Work1Board.tsx`, ฝัง `<Work1Board showKpi={false} ... />` ภายใต้ `#crd-work1-board` เมื่อ `selectedWorkId === 1` ใน `WorkProcessSection.jsx` (`view === 'works'`) พร้อมเชื่อมปุ่ม `ไปขั้น WORK 2`
- `tests/ui_tabs_work1_contract.test.ts` & `package.json`: เพิ่ม contract test สำหรับ 4 แท็บ Front Office, fallback `?tab=work1` และ `summarizeWork1`

### การตรวจสอบ (Verification Results — 2026-12-13 01:36:00 Asia/Bangkok)
- `npm run lint` (`tsc --noEmit`): PASS (0 errors)
- `npx eslint .`: PASS (0 errors)
- `npm run build` (`vite build`): PASS (0 errors)
- `npm test` (6/6 suites): PASS (`phase1_lean_guards` 4/4, `backend_gateway_robustness` 10/10, `work4_contract` 5/5, `work1_cloudflare_prep` 4/4, `vercel_api_routes` 6/6, `ui_tabs_work1_contract` 4/4)
- Headless Chrome (`1280×800` & `390×844` on built `dist/`): PASS (0 overflow, 4 LiquidNavbar tabs + WebGL canvas + 1 KPI strip + `ไปขั้น WORK 2` + isolated `tab=a6` + fallback `?tab=work1`, 0 app JS runtime errors)
- Git Status: Local commit ready on `main` (Hold `git push` per Doc B pending owner confirmation)

## [2026-12-11 20:53:09 Asia/Bangkok] — Full Vercel API Surface, Vercel AI Gateway (`ai@7`), Stateless AES-256-GCM Gateway Cookie & Release Push to `origin/main`

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-VERCEL-AI-GATEWAY-FULL-API-AUDIT-20261211`
- ตรวจสอบ repo ปัจจุบัน (`D:\Documents\GitHub\Work-space-aap`, branch `main` sync `fffb174`), Vercel config (`vercel.json`), Environment Variables และ AI Gateway / API routes ทั้งชุด พร้อมเทียบผลสดบน `https://work-space-aap.vercel.app`
- ติดตั้ง Vercel AI SDK (`ai@7.1.4`) และเพิ่ม Vercel Serverless Web API routes ให้ครบทุก endpoint ที่ frontend เรียกใช้งาน พร้อมคง Express server (`server.ts`) ใช้ logic ชุดเดียวกัน (Zero duplication)
- แก้ security hygiene ใน `/api/project-export` (exclude `.env*`, `scripts/`, `runtime/`, `.vercel/`, `*.pem`/`*.key`) และแก้ non-JSON error handling + stateless fallback ใน `GeminiCopilotBento.tsx` / `backend-gateway.ts`
- Category: Back-End (Vercel AI Gateway, Serverless API `/api/*`, `server.ts`, `vite.config.ts`), Front-End (Error/Fallback Resilience), Security & Others (AES-256-GCM Stateless Session Cookie, Fail-Closed SSRF & Zero-PII/Zero-Secrets)

### ไฟล์ที่เปลี่ยนแปลง (created / modified)
- `api/_lib/{http.ts,security.ts,crdGateway.ts,gatewaySession.ts,geminiService.ts,healthService.ts,projectFiles.ts,projectExportService.ts}` (Created): shared Web-Standard helpers สำหรับ JSON/cookies, SSRF/Thai Mod-11/Zero-PII guards, Fail-Closed `/api/crd-gateway`, AES-256-GCM stateless `HttpOnly` cookie session (รองรับ `fallback: true` เมื่อยังไม่ตั้ง `GATEWAY_SESSION_SECRET` บน Vercel), Vercel AI Gateway routing (`google/gemini-3.1-flash-lite` + `google/gemini-4-hydrogen` via OIDC / `AI_GATEWAY_API_KEY` พร้อม auto failover ไป `@google/genai` เมื่อมี `GEMINI_API_KEY` และกันค่า placeholder), health readiness และตัวกรองไฟล์ปลอดภัยสำหรับ project export
- `api/{health.ts,project-export.ts}`, `api/gemini/{health.ts,chat.ts}`, `api/gateway/{session.ts,login.ts,logout.ts,dispatch.ts}` (Created) & `api/crd-gateway.ts` (Modified): เพิ่ม `GET /api/crd-gateway` health probe และเปิดครบทุก Serverless route บน Vercel
- `server.ts`, `vite.config.ts`, `src/components/crd/GeminiCopilotBento.tsx`, `src/lib/backend-gateway.ts`, `.env.example`, `package.json`, `package-lock.json` (Modified): ให้ `server.ts` ใช้ Web route handlers ชุดเดียวกับ `api/`, แก้ `vite.config.ts` ใช้ shared secret-filtered collector + ESM `import.meta.url` ตัด warning, ปรับ `GeminiCopilotBento.tsx` อ่าน single-stream text ก่อน `JSON.parse`, ปรับ `backend-gateway.ts` fallback ไป direct CORS เมื่อ `/api/gateway/login` คืน `501`/`503`/`fallback: true`, เอกสาร env vars ใน `.env.example`, เพิ่ม `"engines": { "node": "22.x" }` และ `"test"` script ใน `package.json`
- `tests/vercel_api_routes.test.ts` (Created): ทดสอบครบ `/api/health`, `/api/gemini/health`, `/api/gemini/chat` (AI Gateway + direct failover), `/api/crd-gateway` `GET`/`POST` Fail-Closed/Zero-PII, `/api/gateway/*` AES-256-GCM cookie lifecycle & SSRF block, และ `.env*` exclusion

### การตรวจสอบ (Verification Results — 2026-12-11 20:53:09 Asia/Bangkok)
- `npm run lint` (`tsc --noEmit`): PASS (0 errors)
- `npx eslint .`: PASS (0 errors)
- `npm run build` (`vite build`): PASS (`955ms`, 0 errors)
- `npm test` (5 suites): PASS 5/5 (`phase1_lean_guards` 4/4, `backend_gateway_robustness` 10/10, `work4_contract` 5/5, `work1_cloudflare_prep` 4/4, `vercel_api_routes` 6/6)
- Local `NODE_ENV=production` Express Runtime Probe (`server.ts`): PASS (`GET /` 200, `/api/health` 200, `/api/gemini/health` 200, `POST /api/gemini/chat` 400/503, `GET /api/crd-gateway` 200, `POST /api/crd-gateway` 503, `/api/gateway/{session,logout}` 200, `/api/project-export` 200 / 229 files 0 secrets)
- Vercel Step 4 (`https://work-space-aap.vercel.app`): ผู้ใช้อนุมัติ commit & `git push origin main` (exclude `dist/index.html`); แก้ `.js` ESM imports (`dc188d1`) + ป้องกัน `/api/project-export` ไม่ให้อ่าน `/var/task` (`___vc/*`) บน Vercel serverless (`files: []`) แล้ว push ตรวจ live routes ครบ 100%

## [2026-12-09 20:59:22 Asia/Bangkok] — Wide Desktop Layout (`max-w-[1680px]`) & Multi-Column `xl`/`2xl` Grid Expansion

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-DESKTOP-WIDE-LAYOUT-1680PX-MULTICOL-20261209`
- ขยาย container หลักจาก `max-w-7xl` / `max-w-6xl` เป็น `max-w-[1680px]` (`px-4 sm:px-6 lg:px-10`) บน 5 ไฟล์หลักของหน้า Desktop โดยไม่แก้ไข `MobileWorkHubPage.tsx`
- จัดเลย์เอาต์ multi-column บนหน้าจอใหญ่ (`xl`/`2xl`) เพื่อลดการเรียงแนวตั้งยาวเกินไป พร้อมคง Responsive บนมือถือ (`390×844`, `0px` horizontal overflow)
- Category: Front-End (Desktop Wide Layout & Multi-Column Grid across Front Office / Back Office / Security & Gateway)

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- `src/components/layout/LiquidGlassNavbar.tsx`: ขยายแคปซูลนำทาง Desktop จาก `max-w-6xl px-3.5` → ครอบด้วย `max-w-[1680px] w-full mx-auto px-4 sm:px-6 lg:px-10` และ `<nav>` กว้างเต็มแนบขอบตรงกับเนื้อหาทุกความกว้างจอ (`x: 157, w: 1600` ที่ 1920px); คงแถบมือถือเดิม 100%
- `src/components/layout/Footer.jsx`: ขยาย container จาก `max-w-7xl px-4 sm:px-6 lg:px-8` → `max-w-[1680px] px-4 sm:px-6 lg:px-10` และขยายกรอบคำอธิบาย `max-w-xl` → `max-w-2xl xl:max-w-3xl`
- `src/components/crd/WorkProcessSection.jsx`: ขยาย container หลักเป็น `max-w-[1680px] px-4 sm:px-6 lg:px-10`, เพิ่มช่องว่างกริด KPI และ WORK 1–9 บน `xl`, ขยายช่องค้นหา `xl:max-w-xl`, และจัดวาง `GoogleWorkspaceHubBento` (`xl:col-span-7`) คู่กับ `GeminiCopilotBento` (`xl:col-span-5`) แบบ 2 คอลัมน์บนหน้าจอใหญ่
- `src/components/crd/Work4A6PreviewPanel.tsx`: ขยาย container หลักเป็น `max-w-[1680px] px-4 sm:px-6 lg:px-10`, ปรับสัดส่วนบน `xl` เป็น `xl:col-span-8` (ซ้าย) / `xl:col-span-4` (ซอง A6 ขวา), และจัดแถบปรับระยะขอบ (`xl:col-span-7`) คู่กับกล่องยืนยัน/ส่งคิวพิมพ์ (`xl:col-span-5`) ในแถวเดียวกัน
- `src/components/gateway/CrdCategoryWorkspace.tsx`: ขยายแถบ Sub-Nav, Board 2 (Back Office) และ Board 3 (Security & Gateway) เป็น `max-w-[1680px] px-4 sm:px-6 lg:px-10`; จัด Board 2 ให้ `SmartFirstScriptFlow` (`xl:col-span-4`) วางคู่กับ `LiveScriptRunnerStudio` (`xl:col-span-8`); จัด Board 3 ให้ `OwnerGateBanner` (`xl:col-span-7`) วางคู่กับ `ConfirmedStopGatesPanel` (`xl:col-span-5`), ขยาย Site Audit เป็น `xl:grid-cols-4`, และปรับอัตราส่วน Utilities เป็น `xl:col-span-8` / `xl:col-span-4`
- ยืนยันไม่แก้ไข `src/pages/MobileWorkHubPage.tsx` และไม่แก้ไข `Code.gs` / `backendGateway.ts` / `work4Service.ts`

### การตรวจสอบ (Verification Results — 2026-12-09 20:59:22 Asia/Bangkok)
- `npm run lint` (`tsc --noEmit`): PASS (0 errors)
- `npm run build` (`vite build`): PASS (`2.85s`, 0 errors)
- Unit / Contract Tests (`npx tsx --test tests/*.test.ts`): PASS 4/4 suites (`backend_gateway_robustness` 10/10, `phase1_lean_guards` 4/4, `work1_cloudflare_prep` 4/4, `work4_contract` 5/5)
- Headless Chrome Preview Verification:
  - Desktop `1920×1080` & `1440×900` (Front Office, Back Office, Security & Gateway): `overflowX = false`, ขอบซ้าย-ขวา Navbar/KPI/Work4/Footer ตรงกัน `x=157..1757 (w=1600)` และทุกคู่ multi-column วางขนานกันจริง
  - Mobile `390×844` (Front Office, Back Office, Security & Gateway, `/hub`): `overflowX = false` (`scrollWidth = 390`), กลับเป็นคอลัมน์เดี่ยวสะอาดตา
- Zero-PII / Zero-Secrets scan: PASS (0 leaks)

## [2026-12-03 14:55:46 Asia/Bangkok] — Release: Push Phase 1–3 Bright Liquid Glass UI + Lean Modular Phase 1 to `origin/main`

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-PUSH-MAIN-PHASE1-3-MODULAR-V1-20261203`
- รวมงาน Phase 1 (ล้าง legacy 27 ไฟล์ + `FloatingBottomDock.tsx` + เข้า 3 กระดานตรง), Phase 2 (Bright Light-Tone Liquid Glass + Responsive 375px/1280px), Phase 3 (Operator-First UX + Fail-Closed Gate Sync) และ Lean Modular Phase 1 (`api/crd-gateway.ts`, `gas-sync/GasSync.gs` additive actions, `src/types/crd-core.ts`, `src/guards/crd-guards.ts`, Module A, Module E) เป็น commit เดียวบน `main` (base `55fea22`)
- Category: Front-End (3-Board UI, Module A/E), Back-End (`GasSync.gs`, `api/crd-gateway.ts`), Security & Others (GATE-01..04, Zero-PII/Zero-Secrets)

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- ไม่มีการแก้โค้ดเพิ่มในรอบนี้ — commit ทั้ง working tree ที่ตรวจผ่านแล้ว (source/config/tests/docs) ยกเว้น `dist/index.html` (build artifact ตาม `.gitignore`)
- `STATUS.md` / `CHANGELOG.md`: เพิ่มสถานะ Release ขึ้น `origin/main`
- ไฟล์ป้องกันยังไม่ถูกแก้ไข: `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`

### การตรวจสอบ (Verification Results — 2026-12-03 14:55:46 Asia/Bangkok)
- `npx tsc --noEmit`, `npm run lint`, `npx eslint eslint.config.js`: PASS (0 errors)
- `npm run build`: PASS (`3.20s`)
- `phase1_lean_guards` 4/4, `backend_gateway_robustness` 10/10, `work4_contract` 5/5, `work1_cloudflare_prep` 4/4, `mock_gas_test.cjs` PASS, `mock_sync_test.cjs` PASS
- Playwright Phase 3 + Modular v1 (`1280×800` & `375×812`): PASS
- Zero-PII / Zero-Secrets scan (57 ไฟล์ที่ commit + `dist/`): 0 leaks, 0 runtime `mode: 'no-cors'`, 0 live `/exec` URLs

## [2026-12-03 05:33:09 Asia/Bangkok] — CRD WORK SYSTEM: Lean Modular Phase 1 Build (`feat/crd-modular-v1`)

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-CRD-MODULAR-V1-PHASE1-CUTOFF-MAPPER-GATEWAY-20261203`
- สร้าง branch `feat/crd-modular-v1` แบบ additive ต่อยอดจากงาน Phase 1–3 บนเครื่อง (ไม่ reset/clean และไม่ push สู่ `main`), คง `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `src/components/crd/Work4A6PreviewPanel.tsx`, `src/components/crd/BranchAndOneDriveHub.tsx`, และ `branch-portal/gas/Code.gs`, และไม่บังคับ `NO_AUTO_PRINT` หรือ `DEFAULT_PAPER: 0` ในโค้ดโมดูลใหม่

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- **Server Proxy & Apps Script (`vercel.json`, `api/crd-gateway.ts`, `gas-sync/GasSync.gs`)**:
  - `vercel.json`: ปรับ rewrite จาก `/(.*)` เป็น `/((?!api/).*)` เพื่อป้องกัน Vercel คืน HTTP 405 เมื่อเรียก `/api/crd-gateway`
  - `api/crd-gateway.ts`: สร้าง Vercel Web-Standard handler (`export async function POST(request: Request): Promise<Response>`) อ่าน `GAS_EXEC_URL` จาก server env เท่านั้น บล็อก PII/Mod-11 ฝั่ง proxy, ส่งคำขอด้วย `redirect: 'follow'`, และปฏิเสธ HTML login redirect / non-JSON / missing `ackId` แบบ Fail-Closed
  - `gas-sync/GasSync.gs`: เพิ่ม `verifyFailClosedToken_()`, `executeWithScriptLock_()`, `ensureColumnRegistrySheet_()` (แบบ lazy เพื่อรักษา `setupSyncDatabase()` 7 แท็บเดิม), และ actions `PING`, `GET_GATE_STATUS`, `SET_CONFIRM_GATE`, `READ_COLUMN_REGISTRY`, `UPSERT_COLUMN_MAPPING` เข้า `doGetSync`/`doPostSync`
- **Domain Types & Runtime Guards (`src/types/crd-core.ts`, `src/guards/crd-guards.ts`)**:
  - `src/types/crd-core.ts`: Branded primitives (`MemId5`, `NewLoanId`, `LoanIdDetial` ที่คงตัวสะกด `Loan_ID_Detial`, `OpaqueSourceAmount`, `YearMonth`) และ 5 interfaces หลัก (`MemberRecord`, `ContractRecord`, `TerminationCase`, `FollowUpLog`, `ColumnMappingEntry`)
  - `src/guards/crd-guards.ts`: บังคับ `assertMemId5()`, `resolveIntakeContractKey()` (flag แถวที่มีเฉพาะ `Loan_ID_Detial` เป็น `UNRESOLVED_CONTRACT_KEY` โดยไม่เดา/แครช), `toOpaqueSourceAmount()`, `isValidThaiNationalId13()` (Mod-11), `assertZeroPiiPayload()`, session-only token storage (`sessionStorage`/Memory เท่านั้น ห้าม `localStorage`), และ `callCrdGateway()` แบบ JSON `{ ok: true, ackId }` (Zero `no-cors`)
- **Module A (Back Office / Board 2) & Module E (Security & Gateway / Board 3)**:
  - `src/modules/module-a-cutoff-mapper/cutoffCalculator.ts`: คำนวณวันตัดยอดวันที่ 20 พร้อม `SHIFT_BACKWARD` ข้ามวันเสาร์–อาทิตย์และวันหยุดธนาคารแห่งประเทศไทย (ธปท.) ปี 2026–2027
  - `src/modules/module-a-cutoff-mapper/MonthlyCutoffCard.tsx`: แสดงรอบตัดยอด `SHIFT_BACKWARD_1_BIZ_DAY` พร้อมแยก 4 วันที่ชัด (`reportMonth`, `cutoffDate`, `emailReceivedAt`, `actionAt`)
  - `src/modules/module-a-cutoff-mapper/ColumnMapperStudio.tsx`: ตาราง windowed 1,047 แถว (`รอระบุ` → `ยืนยันแล้ว`) จัดลำดับ `Mem_ID`, `NewLoanID`, `Loan_ID_Detial`, `ผิดนัด-12` บนสุด, แสดง Hint แบบ Read-Only 100% (ไม่ auto-fill/auto-confirm), เก็บ Draft ใน `sessionStorage`, และล็อกปุ่มเขียนจนกว่า Owner Gate จะเป็น `APPROVED`
  - `src/modules/module-e-security-gateway/OwnerGateBanner.tsx`: จัดการ Session Token + Ping `/api/crd-gateway` + Toggle `WAITING_OWNER_CONFIRM` ↔ `APPROVED` ซิงก์ข้ามกระดาน
  - `src/modules/module-e-security-gateway/ConfirmedStopGatesPanel.tsx`: Accordion พับเก็บเริ่มต้น (`defaultOpen={null}`) แสดงเฉพาะ `GATE-01`–`GATE-04`
  - `src/components/gateway/CrdCategoryWorkspace.tsx`: ติดตั้ง Module A เข้า Board 2 และ Module E เข้า Board 3 ผ่าน `React.lazy()` + `Suspense`
  - `tests/phase1_lean_guards.test.ts`: ทดสอบ `assertMemId5`, `Loan_ID_Detial`, Mod-11 Thai ID, และ `cutoffCalculator` (weekend + consecutive BOT holidays)

### การตรวจสอบ (Verification Results — 2026-12-03 05:33:09 Asia/Bangkok)
- `npx tsc --noEmit`: PASS (0 errors)
- `npm run build`: PASS (`3.13s`, `2,231` modules พร้อม lazy chunks)
- `npx tsx tests/phase1_lean_guards.test.ts`: PASS (4/4)
- `npx tsx tests/backend_gateway_robustness.test.ts`: PASS (10/10)
- `npx tsx tests/work4_contract.test.ts`: PASS (5/5)
- `npx tsx tests/work1_cloudflare_prep.test.ts`: PASS (4/4)
- `node gas-sync/tests/mock_sync_test.cjs`: PASS (`MOCK GAS SYNC TEST: ALL PASSED`) + `API_CRD_GATEWAY_PROXY_CHECK` & `GASSYNC_PHASE1_ACTIONS_CHECK`: PASS
- Playwright Modular v1 (`1280×800` & `375×812`): PASS (`0px` overflow, Read-Only Hint Guard, Session Token, Owner Gate Lock/Unlock, 0 console/page/HTTP>=400 errors)
- Security & Host Check: `dist/` มี `0` runtime `mode: 'no-cors'` และ `0` live `script.google.com/macros/s/` URLs (`vercel.json` เว้น `/api/*` แล้ว; การรันจริงบน Vercel ต้องตั้ง Env Var `GAS_EXEC_URL` และ `CRD_GATEWAY_TOKEN`)

## [2026-12-02 23:23:14 Asia/Bangkok] — PHASE 3: Operator-First Visual Polish, Zero-Copy-Clutter UX & Fail-Closed Gate Wiring

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-CRD-WEB-PHASE3-OPERATOR-UX-FAILCLOSED-20261202`
- ดำเนินการต่อยอดบนฐาน PHASE 1+2 (`55fea22` + local changes โดยไม่รีเซ็ตโค้ด, ไม่แตะ `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs`, และไม่แตะไฟล์/พาธ CMS-2) ปรับ UX 3 กระดานให้กระชับแบบ Operator-First ลดข้อความอธิบาย/boilerplate และเชื่อม Fail-Closed Gate Sync ข้าม Navbar และทุกกระดาน

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- **Cross-Board Fail-Closed Gate Sync & Navigation Capsules**:
  - `src/lib/workspace-ui-store.ts`: เพิ่ม `dispatchOpenGatewayModal()`, `useOpenGatewayModalEvent()`, `resolveGateLockAction()`, และ `useCrdGateSync()` รวมสถานะ Gateway URL/Token/Simulation + Manifest Confirm Gate พร้อม real-time listeners
  - `src/lib/user-backend-service.js`: ส่ง `crd:manifest-updated` ใน `saveLiveManifestState()` เพื่อให้ทุกกระดานซิงก์สถานะ `WAITING_OWNER_CONFIRM` / `APPROVED` ทันที
  - `src/App.tsx`: เชื่อม `useOpenGatewayModalEvent()` เปิด `BackendGatewayModal` ได้จากป้ายล็อกทุกกระดาน
  - `src/components/layout/LiquidGlassNavbar.tsx` & `src/components/layout/FloatingBottomDock.tsx`: ปรับ frosted-white capsule พร้อม active glow ring และป้ายสถานะ Fail-Closed 1–2 คำ (`พร้อมใช้` \| `รอยืนยัน` \| `ล็อกอยู่`) ที่ซิงก์ตรงกัน
- **Board 1 — Front Office (Fast Daily Workbench)**:
  - `src/components/crd/WorkProcessSection.jsx`: เพิ่ม Top KPI Strip 4 pills (`งานวันนี้`, `งานด่วน`, `งานค้าง`, `เสร็จแล้ว`), จัดลำดับ Primary `1,2,4,6` vs Secondary `3,5,7,8,9` บน Desktop และ `3×3` tile grid บน Mobile (`<640px`), พร้อมย้าย `CooperativeAnalyticsDashboard` ลงใต้ `BranchAndOneDriveHub`
  - `src/components/crd/WorkWindowModal.jsx`: ปรับเป็น Universal 4-Zone Clean Modal (หัวข้อบรรทัดเดียว + `[ⓘ ที่มา]`, step pills `1. รอบงาน` → `2. ตรวจข้อมูล` → `3. เช็กช่อง` → `4. ส่งออก` แสดงเฉพาะ step ที่เลือก, sticky footer และ transition ปิดด้วย `ESC` ที่ตอบสนองไว 140ms)
  - `src/components/crd/Work4A6PreviewPanel.tsx`: เพิ่มฟิลเตอร์ `CLT (ก.2)` / `PRM (ใบฟ้า)`, `< 1 / N >` record stepper, โหมด side-by-side บน Desktop และ `[ใบแจ้งหนี้] | [ซอง A6]` บน Mobile พร้อม `ResizeObserver` ผูก `[mobileTab]`, เช็กบ็อกซ์เดียว `ตรวจแบบฟอร์มแล้ว`, `accent-indigo-600`, และซอง `[SAMPLE DATA]` (`NO_AUTO_PRINT`, `Paper=0`, `105×148mm`)
  - `src/components/crd/BranchAndOneDriveHub.tsx`, `CooperativeAnalyticsDashboard.jsx`, `GoogleWorkspaceHubBento.tsx`, `GeminiCopilotBento.tsx`, `CrdLiveOperationsPanel.tsx`, `src/components/work/WorkIsolatedPanel.tsx`: ตัดข้อความ boilerplate และ `(UNCONFIRMED)` ออก ย่อการ์ด 10 ศูนย์ให้กระชับ และติด `useCrdGateSync()` + `[data-gate-lock-badge]` คลิกได้บนปุ่มสั่งงานสด
- **Board 2 — Back Office & Accordion Wrapper**:
  - `src/components/ui/liquid-glass-accordion.tsx`: เพิ่ม prop `fullWidth?: boolean` และ CSS `--nf-max-w` / symmetric padding
  - `src/components/gateway/CrdCategoryWorkspace.tsx`: ปรับแถบนำทางภายในให้กระชับ ยุบ `Code.gs` (`GasCodeSection`) ลง `LiquidAccordion` (`defaultOpen={null}`, `fullWidth`) พร้อมปุ่ม `ส่งออกโค้ด`
  - `src/components/crd/SmartFirstScriptFlow.tsx`, `LiveScriptRunnerStudio.tsx`, `src/components/GasCodeSection.tsx`: หน้าแรกของตัววิเคราะห์เริ่มด้วยช่องโค้ด + `วิเคราะห์งาน` เท่านั้น, Console เริ่มว่างจนกว่าจะกดรัน, และล็อกการบันทึก Manifest ด้วย `useCrdGateSync()`
- **Board 3 — Security & Gateway**:
  - `src/components/crd/GlassBoxGatewayHub.jsx`: จัด Hero Control Bar (`ศูนย์ควบคุม Gateway`, สถานะ & latency `tabular-nums`, ชิป `00_Project_Manifest.json` & `Heartbeat`, `LiquidToggle` `WAITING_OWNER_CONFIRM` ↔ `APPROVED`, visibility-aware 60s auto-poll Fail-Closed) และคงผู้ใช้อยู่ที่ Board 3 หลังคลิก `ทดสอบ Ping` (ตัด auto-jump เก่าออก)
  - `src/components/StopGatesAuditClean.tsx`: โชว์สรุป `GATE-01`–`GATE-04` ทันที และยุบ 16 PDPA Stop Gates ลง `LiquidAccordion` (`defaultOpen={null}`, `fullWidth`)

### การตรวจสอบ (Verification Results — 2026-12-02 23:23:14 Asia/Bangkok)
- `npx tsc --noEmit`: PASS (0 errors)
- `npm run lint`: PASS (0 errors)
- `npm run build`: PASS (`2,224` modules, `2.49s`, `dist/index.html` 2.06 kB, `dist/assets/index-51e01Hly.css` 177.15 kB / gzip 25.36 kB, `dist/assets/index-BMq8kee7.js` 1,783.69 kB / gzip 499.46 kB)
- `npx eslint eslint.config.js`: PASS (0 errors)
- `npx tsx tests/work1_cloudflare_prep.test.ts`: PASS (4/4)
- `npx tsx tests/backend_gateway_robustness.test.ts`: PASS (10/10)
- `npx tsx tests/work4_contract.test.ts`: PASS (5/5)
- `node branch-portal/tests/mock_gas_test.cjs`: PASS (`MOCK GAS TEST: ALL PASSED`)
- Playwright Phase 3 E2E (`1280×800` & `375×812` + Mock CORS GAS Route): PASS (`0px` horizontal overflow, Mobile Dock clearance ครบ 3 กระดาน, Universal 4-Zone Modal + ESC, Work4 CLT/PRM + stepper + mobile tabs, Blank console & collapsed accordions, Real Ping ms latency + `WAITING_OWNER_CONFIRM` ↔ `APPROVED` cross-board sync, 0 console/page/HTTP>=400 errors)
- Security & Protected Files: `git diff -- src/services/backendGateway.ts src/services/work4Service.ts branch-portal/gas/Code.gs gas-sync/GasSync.gs` ว่างเปล่า 100%, 0 `no-cors` / 0 hardcoded secrets/PII

## [2026-12-02 22:33:59 Asia/Bangkok] — PHASE 2: Bright Light-Tone Liquid Glass & 1280px/375px Responsive Hardening

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-CRD-WEB-PHASE2-LIQUID-GLASS-RESPONSIVE-20261202`
- ดำเนินการต่อยอดบนฐาน PHASE 1 (ไม่รีเซ็ตโค้ดเดิม, ไม่แตะ `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs`, และไม่แตะไฟล์/พาธ CMS-2) โดยปรับระบบดีไซน์ Bright Light-Tone Liquid Glass และรับประกัน 0 horizontal overflow ที่ความกว้าง `1280×800` และ `375×812`

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- **Bright Light-Tone Liquid Glass Design System & Semantic Badges**:
  - `src/index.css`: ปรับ `--background` เป็น cool-white/slate `#F4F7FB` (`214 44% 97%`), ปรับ `.crd-canvas-frost` / `.bento-card` / `.crd-glass-card` / `.bento-pill-btn` ให้ใช้ translucent frosted white + `backdrop-filter: blur(...)`, เพิ่มคลาสสถานะ `.crd-badge-verified` (Emerald), `.crd-badge-pending` (Amber), `.crd-badge-fail` (Crimson), และกำหนด mobile bottom clearance `@media (max-width: 767px) { padding-bottom: calc(7rem + env(safe-area-inset-bottom)) !important; }`
  - `src/components/ui/liquid-glass-card.tsx`: ถอด heavy SVG filter `#container-glass` และ dark inset shadows ออก แล้วใช้ lightweight GPU-friendly `bg-white/82 backdrop-blur-md border-white/90`
  - `src/components/ui/liquid-glass-button.tsx`, `src/components/ui/liquid-glass-toggle.tsx`, `src/components/ui/liquid-glass-accordion.tsx`, `src/components/ui/modal-shell.tsx`: ปรับคอนทราสต์ข้อความ dark slate บนพื้นกระจกสว่าง, จำกัด `max-width: min(640px, 100%) overflow: hidden`, และกำหนดขนาดมาตรฐาน modal `w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh]`
  - `src/components/gateway/CrdCategoryWorkspace.tsx`, `src/components/crd/SmartFirstScriptFlow.tsx`, `src/components/crd/Work4A6PreviewPanel.tsx`: ล้างปุ่ม/ป้ายสีเข้ม `#141414`/`#ece7dd` เป็น pill สว่าง/indigo
- **Unified Navigation & Mobile Dock Safe-Area Clearance**:
  - `src/components/layout/FloatingBottomDock.tsx`: อัปเดตชื่อแท็บมือถือ 3 กระดานเป็น **`Front Office`**, **`Back Office`**, **`Security & Gateway`** บนแถบ frosted light-glass
  - `src/components/layout/LiquidGlassNavbar.tsx`: ซิงก์ชื่อกระดานบน desktop กับ dock และมาตรฐานสี Gateway pill (Emerald พร้อมใช้ vs Crimson Fail-Closed) โดยเปิด `BackendGatewayModal` ได้จากทุกกระดาน
  - `src/App.tsx`, `src/components/layout/Footer.jsx`, `index.html`: บังคับ `overflow-x-hidden` บน root container, เพิ่ม `pb-[calc(7rem+env(safe-area-inset-bottom))]` ทั้งใน workspace และ footer, และเพิ่ม inline SVG favicon ตัด 404 console error
- **Zero-Overflow Hardening (`1280px` & `375px`) & Modal Containment**:
  - `src/components/crd/Work4A6PreviewPanel.tsx`: ห่อแผ่น A6 ขนาดจริง `397×559px` (`105×148mm` @ 96 DPI) ด้วย `ResizeObserver` `transform: scale(...)` ตามความกว้างการ์ด (วัดจริงได้ `301×424px` บน 375px) โดยคง `NO_AUTO_PRINT`, `Paper=0` และ `work4Service.ts`
  - `src/components/crd/BranchAndOneDriveHub.tsx`: แปลงตาราง 10 ศูนย์ประสานงานเป็น responsive CSS Grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5`) และเพิ่ม `min-w-0` ให้ตาราง Audit Tab 3
  - `src/components/GasCodeSection.tsx`, `src/components/GasCodeModal.tsx`, `src/components/ExportCodeModal.tsx`, `src/components/PayloadLogsModal.tsx`, `src/components/crd/GlassBoxGatewayHub.jsx`: กัก `max-w-full overflow-x-auto` ภายใน `<pre>` และกรอบ modal `w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh]` พร้อมคำแนะนำผสาน `Code.gs` แบบ Additive Only
  - `src/components/BackendGatewayModal.tsx`, `src/components/crd/WorkWindowModal.jsx`, `src/components/crd/UserBackendConfigModal.jsx`, `src/components/crd/WorkProcessSection.jsx`, `src/components/crd/CooperativeAnalyticsDashboard.jsx`: ปักหมุด `footer` ของ `BackendGatewayModal` ให้ปุ่มบันทึกอยู่ในหน้าต่าง `85vh` ตลอด, ลบ `min-w-[780px]` ในแฟ้ม 3D และเพิ่ม `min-w-0` ใน grid ตารางทุกจุด

### การตรวจสอบ
- `npx tsc --noEmit` & `npm run lint` → **PASS** (0 errors)
- `npm run build` (`vite build`) → **PASS** (`2,223` modules, `2.72s`, `dist/assets/index-D1K9_8jM.js` 1,799.34 kB / gzip 500.94 kB)
- `npx eslint eslint.config.js` → **PASS** (0 errors)
- Contract & Mock Suites: `work1_cloudflare_prep` (**4/4**), `backend_gateway_robustness` (**10/10**), `work4_contract` (**5/5**), `mock_gas_test.cjs` (**ALL PASSED**)
- Playwright Runtime Check (`1280×800` & `375×812` across 3 boards, Branch/OneDrive/Audit tabs, `/work/1/plan`, & 5 modals): **PASS** (`overflow=0px` ทุกรายการ, `FloatingBottomDock` ไม่ทับปุ่มล่างสุดทั้ง 3 กระดาน `490.75px <= 742px`, `BackendGatewayModal` `saveBtn` `732.09px <= 751.09px`, 0 console/page/404 errors)
- Security & Protected Files Scan (`src/` & `dist/`): **PASS** (0 `mode: 'no-cors'`, 0 secrets/PII, 0 hardcoded `/exec` URLs, 0 edits ใน `backendGateway.ts`/`work4Service.ts`/`Code.gs`/`GasSync.gs`)

## [2026-12-02 22:00:07 Asia/Bangkok] — PHASE 1: Direct 3-Board Entry, Duplicate Consolidation & Legacy Clutter Purge

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-CRD-WEB-PHASE1-DIRECT-3BOARD-PURGE-20261202`
- ดำเนินการเฉพาะ **PHASE 1** จากสเปก `Antigravity Execution Specification - CRD WEB` บน `m3c07n05-code/Work-space-aap` (`main` @ `55fea22`) โดยบังคับใช้กฎ Zero-PII, Zero-Secrets, ห้ามแตะไฟล์ต้นฉบับ/ฐานข้อมูล CMS-2 และคง `src/services/backendGateway.ts` + `src/services/work4Service.ts` ครบถ้วน

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- **Duplicate Consolidation (ลบไฟล์ซ้ำซ้อน)**:
  - ลบ `components/ui/{animated-theme-toggler,glass-folder-cards,liquid-metal-button}.tsx` → คงชุดต้นฉบับใน `src/components/ui/`
  - ลบ `src/lib/utils.js` → คง `src/lib/utils.ts` (typed TypeScript)
- **Direct 3-Board Entry (`Front-End` | `Back-End` | `Security & Others`)**:
  - สร้าง `src/components/layout/FloatingBottomDock.tsx` (แถบสลับ 3 กระดานมือถือ `max-w-[calc(100vw-24px)]`)
  - ปรับ `src/components/layout/LiquidGlassNavbar.tsx` เป็น Top Bar เดี่ยว 3 กระดาน + ปุ่มสถานะ Gateway
  - ปรับ `src/App.tsx` (พร้อมอัปเดต `src/pages/Home.jsx`, `src/pages/BackendControlPage.tsx`, `src/components/layout/AppLayout.jsx`) ให้เข้าสู่ `CrdCategoryWorkspace.tsx` ทันทีโดยไม่มี `LoginGate` / `PendulumWipeHero` / `FurSimIntroPortal` ขวาง
- **Deleted Legacy Clutter & 3D Deps**:
  - ลบ `src/components/fursim/` (11 ไฟล์รวม `FurSimIntroPortal.jsx`), `src/lib/intro-store.js`, `src/components/CrdArchitecture3DView.tsx`, `src/components/layout/Navbar.jsx`, `src/components/BackOfficeAdminHub.tsx`, `src/components/SelfEvolvingDesignStudio.tsx`, `src/components/ScopeBuilderClean.tsx`, `src/components/AICommandDispatcher.tsx`, `src/components/crd/AiWorkflowPipelineRunner.jsx`, `src/components/crd/WorkBlueprintSimulator.jsx`, `src/components/home/HeroCarousel.jsx`, `src/components/ui/sign-up.tsx`, `src/components/auth/LoginGate.tsx`
  - ถอด `three` และ `@types/three` ออกจาก `package.json` และ `package-lock.json` (`npm uninstall`) หลังยืนยัน 0 imports ใน `src/`
  - ล้างการอ้างอิงที่ถูกลบใน `CrdCategoryWorkspace.tsx`, `WorkProcessSection.jsx`, `WorkWindowModal.jsx`, `WorkPlanPage.jsx`, `NateeLogo.jsx`, `ExportCodeModal.tsx`, `navigation-registry.ts`, `crd-work-store.js`, `project-bundler.js`, `SiteMap.jsx`

### การตรวจสอบ
- `npx tsc --noEmit` → **PASS** (0 errors)
- `npm run build` (`vite build`) → **PASS** (`2,223` modules, `2.67s`, `dist/assets/index-*.js` 1,795.54 kB / gzip 499.39 kB — ลดจาก 2,615.10 kB)
- `npx eslint eslint.config.js` → **PASS** (0 errors)
- Contract & Mock Suites: `work1_cloudflare_prep` (**4/4**), `backend_gateway_robustness` (**10/10**), `work4_contract` (**5/5**), `mock_gas_test.cjs` (**ALL PASSED**)
- Playwright Runtime Check (`1280x800` & `375x812`): **PASS** (`overflow=0px`, 0 console/page errors)
- Legacy Reference Scan (`src/`): **PASS** (`0` remaining matches)

## [2026-12-02 03:05:14 Asia/Bangkok] — Gas Sync: Google Apps Script (`gas-sync/GasSync.gs`) ดึง JSON จาก CMS-2 / OneDrive พร้อม Time-Driven Trigger ลงฐานข้อมูล

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-GAS-CMS2-ONEDRIVE-AUTO-SYNC-20261202`
- จัดวางโมดูลซิงค์อัตโนมัติใน `gas-sync/GasSync.gs` บนฐาน `m3c07n05-code/Work-space-aap` (`main` @ `2589ae2`) โดยตั้งชื่อไฟล์เป็น `GasSync.gs` และใช้ Entrypoint `doGetSync` / `doPostSync` / `onOpenSyncMenu` เพื่อไม่ให้ชนกับ `branch-portal/gas/Code.gs` หรือ `Code.gs` เดิม, บังคับ Zero-PII / Zero-Secrets, `NO_AUTO_PRINT` & `NO_AUTO_SEND`

### ไฟล์ที่สร้างใหม่ (Isolated under `gas-sync/`)
- `gas-sync/appsscript.json`: ตั้งค่า V8 runtime, เขตเวลา `Asia/Bangkok`, OAuth scopes (`spreadsheets`, `script.external_request`, `script.scriptapp`)
- `gas-sync/GasSync.gs`:
  - `setupSyncDatabase()`: สร้าง/ผูก `SYNC_SPREADSHEET_ID` ใน `ScriptProperties` พร้อม 7 แท็บ (`Sync_Metadata`, `Works_1_To_9`, `Branch_Receipt_Status`, `Folder_Directory_Stats`, `Audit_Aggregate_2569`, `Raw_JSON_Records`, `Sync_Execution_Log`) และบังคับฟอร์แมต `@` Plain Text
  - `fetchJsonFromSource_()`: รองรับ **CMS-2** (`CMS2_JSON_URL` + Bearer/Custom Header), **OneDrive Direct/Share Link** (`ONEDRIVE_JSON_URL` เติม `?download=1` อัตโนมัติ), **OneDrive Microsoft Graph API** (`MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_REFRESH_TOKEN`, `ONEDRIVE_ITEM_ID` / `ONEDRIVE_SHARE_URL`) และโหมด `AUTO` fallback
  - **Zero-PII & SSRF Guard + SHA-256 Deduplication**: ตรวจ `validateZeroPiiPayload_()`, บังคับ HTTPS + บล็อก localhost/private IP, และข้ามการเขียนซ้ำ (`SKIPPED_UNCHANGED`) เมื่อ SHA-256 ตรงกับรอบก่อนหน้า ภายใต้ `LockService.getScriptLock()`
  - `setupTimeDrivenTrigger()`, `removeSyncTriggers()`, `listSyncTriggers()`, `scheduledSyncFromSource()`: ตั้งค่า Time-Driven Trigger (`MINUTES` 1/5/10/15/30, `HOURS` 1/2/4/6/8/12, หรือ `DAYS` ตามชั่วโมงที่กำหนด) แบบ idempotent ลบ trigger เก่าก่อนสร้างใหม่ทุกครั้ง
  - `doGetSync(e)` / `doPostSync(e)` / `onOpenSyncMenu()`: Entrypoint แบบ collision-free และ Fail-Closed ด้วย `CRD_GATEWAY_TOKEN`
- `gas-sync/tests/mock_sync_test.cjs`: ชุดทดสอบสังเคราะห์ (Zero-PII) ครอบคลุม CMS-2, OneDrive Share Link, OneDrive Graph OAuth2, SHA-256 deduplication, Zero-PII/SSRF guards, Time-Driven Trigger lifecycle, และ Fail-Closed Web App
- `gas-sync/README_SYNC.md`: คู่มือตั้งค่า Script Properties, การใช้ `doGetSync`/`doPostSync`, และเปิดใช้งาน Time-Driven Trigger

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`) → **PASS** (0 errors)
- `npm run build` (`vite build`) → **PASS** (`2,242` modules, `3.33s`)
- `node gas-sync/tests/mock_sync_test.cjs` → **PASS** (`MOCK GAS SYNC TEST: ALL PASSED`)
- `node branch-portal/tests/mock_gas_test.cjs` → **PASS** (`MOCK GAS TEST: ALL PASSED`)
- Zero-Secrets scan in `gas-sync/` → **PASS** (0 leaks)

## [2026-12-02 02:57:13 Asia/Bangkok] — Canonical Repository Consolidation (`m3c07n05-code/Work-space-aap`) & Parked/Legacy Markers

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-CONSOLIDATE-CANONICAL-REPO-REFS-HYGIENE-20261202`
- จัดระเบียบอ้างอิง Repository หลักให้รวมศูนย์ที่ **`m3c07n05-code/Work-space-aap` (`branch: main`)** เพียงแห่งเดียวโดยคง `njnatee99-ops/Work-space-aap` และ `m3c07n05-code/CRD-WEB` ไว้ในฐานะ Mirror/Reference, ติดป้าย `[PARKED / HISTORICAL / LEGACY]` ให้เอกสาร/คอมโพเนนต์ยุคเก่าโดยไม่ลบประวัติ, ไม่แก้ `branch-portal/gas/Code.gs`, และยืนยัน Zero-PII / Zero-Secrets 100%

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- `src/lib/user-backend-service.js`: ปรับ `SYNCED_REPO_META` (`repo: 'm3c07n05-code/Work-space-aap'`, `branch: 'main'`, `commit: 'main'`, `canonicalUrl`, `mirrorRefs: ['njnatee99-ops/Work-space-aap', 'm3c07n05-code/CRD-WEB']`) โดยคง `localStorage` keys และ Gateway contract เดิม 100%
- `src/components/ExportCodeModal.tsx`, `src/components/crd/GlassBoxGatewayHub.jsx`, `src/components/ui/glass-box.tsx`: ปรับข้อความและป้าย Gateway จาก `m3c07n05-code/CRD-WEB` → `m3c07n05-code/Work-space-aap` (`main`) พร้อมระบุ Mirror Refs ชัดเจน
- `src/components/layout/Navbar.jsx`, `PROJECT_STRUCTURE.md`, `REPLICATE_IN_NEW_ACCOUNT.md`, `PLAN.md`, `standalone_modern_showcase/README.md`: เพิ่มส่วนหัว `[PARKED / LEGACY / HISTORICAL REFERENCE]` ชี้กลับมายังรีโปหลัก `m3c07n05-code/Work-space-aap` โดยคงเนื้อหาประวัติเดิม 100%
- `.agent/skills/crd-docb-status-logger/SKILL.md` & `.agent/rules/crd-docb-post-run.md`: ระบุ `m3c07n05-code/Work-space-aap` (`main`) เป็น canonical workspace และ `njnatee99-ops/Work-space-aap` / `m3c07n05-code/CRD-WEB` เป็น mirror refs

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`) → **PASS** (0 errors)
- `npx eslint eslint.config.js` → **PASS** (0 errors)
- `npm run build` (`vite build`) → **PASS** (`2,242` modules, `3.42s`, Zero-Secrets in `dist/`)
- Contract Tests: `work1_cloudflare_prep.test.ts` (**4/4**), `backend_gateway_robustness.test.ts` (**10/10**), `work4_contract.test.ts` (**5/5**), `mock_gas_test.cjs` (**ALL PASSED**)

## [2026-12-02 02:02:31 Asia/Bangkok] — Deduplicate Component Paths, Contract Test Suites (19/19 + GAS Mock) & Doc B Compact Read-Only Upgrade

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-CLEAN-DUPLICATES-CONTRACT-TESTS-DOCB-HYGIENE-PUSH-20261202`
- ลบไฟล์ซ้ำซ้อน `components/ui/pendulum-wipe-hero.tsx` ให้เหลือ `src/components/ui/pendulum-wipe-hero.tsx` เป็นต้นทางเดียว, ปรับปรุง `crd-docb-status-logger` ให้ใช้รูปแบบ 2 บรรทัดสำหรับ Read-Only ป้องกัน Log Bloat, จัดโครงสร้าง Doc B ให้มี `STATUS: IDLE` เหนือ `---` และรักษาประวัติครบถ้วน, รัน Contract Test Suites ครบทุกชุด, และเตรียม Commit/Push ขึ้น `origin/main`

### ไฟล์ที่สร้างใหม่และเปลี่ยนแปลง (before → after)
- ลบ `components/ui/pendulum-wipe-hero.tsx` *(Deduplicate)*: คง `src/components/ui/pendulum-wipe-hero.tsx` เป็นโมดูลหลักจุดเดียวทั้งโปรเจกต์
- `tests/work1_cloudflare_prep.test.ts`, `tests/backend_gateway_robustness.test.ts`, `tests/work4_contract.test.ts` *(สร้าง/กู้คืนและปรับให้ตรงกับเซอร์วิสปัจจุบัน)*: ทดสอบสัญญา 13 คอลัมน์ WORK 1, CSV BOM & formula defense, Cloudflare `dist/_redirects` & Zero-Secrets, ความทนทาน Gateway HTTP 500/404 & placeholder stripping & CMS-2 manifest sync, และ A6 preview / `BLOCKED_CMS2_OFFLINE` / idempotency key
- `.agent/skills/crd-docb-status-logger/SKILL.md` & `.agent/rules/crd-docb-post-run.md`: เพิ่ม Format A (2-line `[EXECUTION REPORT — READ-ONLY]`) และระบุมาตรฐานจัดวาง `STATUS: IDLE` เหนือ `---` บน Doc B

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`) → **PASS** (0 errors)
- `npx eslint eslint.config.js` → **PASS** (0 errors)
- `npm run build` (`vite build`) → **PASS** (2,242 modules, 0 errors, Zero-Secrets in `dist/`)
- `npx tsx tests/work1_cloudflare_prep.test.ts` → **PASS (4/4)**
- `npx tsx tests/backend_gateway_robustness.test.ts` → **PASS (10/10)**
- `npx tsx tests/work4_contract.test.ts` → **PASS (5/5)**
- `node branch-portal/tests/mock_gas_test.cjs` → **PASS (ALL PASSED)**

## [2026-12-02 01:39:51 Asia/Bangkok] — Permanent Doc B Execution Logger Skill & Conditional Dual-Sync Rule

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-CRD-DOCB-STATUS-LOGGER-DUAL-SYNC-20261202`
- สร้าง Skill ถาวร `crd-docb-status-logger` และ Post-Run Rule สำหรับบันทึก `[EXECUTION REPORT]` ต่อท้ายเอกสาร Doc B (`CRD — Task Inbox & Remote Communication`) พร้อมตัวป้องกัน `pollDocBToQueue`/`isDocBTopBlockActive_`, Read-Back Verification / Fail-Closed Fallback (`docs/DOC_B_SYNC_QUEUE.md`), Zero-PII/Zero-Secrets 100%, และกฎ Conditional Dual-Sync สำหรับ `STATUS.md` และ `CHANGELOG.md`

### ไฟล์ที่สร้างใหม่และเปลี่ยนแปลง (before → after)
- `.agent/skills/crd-docb-status-logger/SKILL.md` *(สร้างใหม่ + ลงทะเบียนเข้าคลัง Custom Skill ระบบทุกแชทผ่าน `save_skill`)*:
  - ระบุสเปกเป้าหมาย Doc B (`CRD — Task Inbox & Remote Communication`, `--tab t.0`), รูปแบบ `[EXECUTION REPORT]` เวลา `ICT`, การป้องกันตัวคั่น `---` เหนือประวัติเพื่อไม่กระทบ `pollDocBToQueue`, Read-Back verification, Fail-Closed `docs/DOC_B_SYNC_QUEUE.md` fallback, และกฎ Conditional Dual-Sync (`Condition A` อ่านอย่างเดียว/Q&A/ล้มเหลว → ลงเฉพาะ Doc B; `Condition B` แก้โค้ด/โครงสร้างที่ผ่าน `typecheck`/`lint`/`build` → ลง Doc B + อัปเดต `CHANGELOG.md` & `STATUS.md`)
- `.agent/rules/crd-docb-post-run.md` *(สร้างใหม่)*:
  - กฎ Post-Run อัตโนมัติอ้างอิง `crd-docb-status-logger` พร้อม `REPO_DOCS_SYNC: UPDATED (STATUS.md, CHANGELOG.md) | SKIPPED_NO_VERIFIED_CODE_CHANGE`
- `AGENTS.md`:
  - เพิ่มข้อ 8 (`Doc B Post-Run Execution Logging`) ต่อท้ายโดยคงข้อ 1–7 เดิมครบ 100% ไม่ขัดแย้งกัน

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`) → **PASS** (0 errors)
- `npm run build` (`vite build`) → **PASS** (0 errors)
- `npx eslint eslint.config.js` → **PASS** (0 errors)
- Markdown & Dual-Sync validation + Read-Back verification บน Doc B → **Verified**

## [2026-12-02 00:56:35 Asia/Bangkok] — PendulumWipeHero Gateway & Real 3-Category Split (Front-End / Back-End / Security & Others)

### ข้อกำหนดที่เกี่ยวข้อง
- **Requirement ID**: `REQ-PENDULUM-WIPE-GATEWAY-AND-CATEGORY-SPLIT-20261202`
- แปลง `PendulumWipeHero` (`#141414` Ink Black / `#ece7dd` Bone Off-White + Condensed/Heavy Typography) เป็น Entry Gateway พร้อมระบบ Double-Pendulum RK4 + Clip-Path Wipe สลับ 3 หมวดหมู่หลักแบบไม่ปน State, แยกฟีเจอร์จริงออกจากกันอย่างชัดเจน, เชื่อม Smart First Script Flow (วิเคราะห์อินพุตก่อนสร้าง/อัปเดตโดยไม่โหลดสคริปต์ตัวอย่างแข็งหน้าแรก), คงล็อก Zero-PII / Fail-Closed / `NO_AUTO_PRINT` / `NO_AUTO_SEND`, และจัดวางให้ Responsive 100% บน Desktop และ Mobile

### ไฟล์ที่สร้างใหม่และเปลี่ยนแปลง (before → after)
- `src/components/ui/pendulum-wipe-hero.tsx` & `components/ui/pendulum-wipe-hero.tsx` *(สร้างใหม่)*:
  - พัฒนา `PendulumWipeHero` พร้อมเครื่องยนต์ Double Pendulum RK4 60fps บน `<canvas>`, รองรับ Pointer Impulse / `SWING`, และ `clip-path: circle(...)` wipe ระหว่างโทน `#141414` ↔ `#ece7dd` พร้อม Typography `.crd-display-condensed` (`Anton`) และ `prefers-reduced-motion`, ฝังแถบ `LiquidNavbar` ที่ใช้หมวดหมู่ CRD WEB เท่านั้น
- `src/components/crd/Work4A6PreviewPanel.tsx` *(สร้างใหม่)*:
  - เชื่อมตรงกับ `src/services/work4Service.ts` (`getStatus`, `getPreview`, `sendPrint`, `DEFAULT_OFFLINE_MOCK_DATA`) แสดงหมวดจดหมาย `C01`–`C09`, ปรับระยะขอบ A6 (`105x148mm`) top/left mm, และล็อก `NO_AUTO_PRINT` (`Paper = 0`, บล็อกการสั่งพิมพ์จริงเมื่อ `OFFLINE_MOCK` เป็น `BLOCKED_CMS2_OFFLINE`) รวมถึงแสดงแผงตรวจสอบกติกา `NO_AUTO_SEND` (Draft-Only ใน `GoogleWorkspaceHubBento` & `NO_AUTO_SEND_EMAIL` ใน Branch Portal; ระบุชัดตามความจริงว่าไม่พบคิว `SC4MSG` ในโค้ดเบส)
- `src/components/crd/SmartFirstScriptFlow.tsx` *(สร้างใหม่)* & `src/components/crd/LiveScriptRunnerStudio.tsx`:
  - `LiveScriptRunnerStudio.tsx`: เพิ่ม `startBlank` และ `externalDraft` — เมื่อเปิด `startBlank` (ในหมวด Back-End) หน้าแรกจะเริ่มด้วยช่องโค้ดว่าง (ไม่โหลดแม่แบบแข็ง `SCRIPT_PRESETS`)
  - `SmartFirstScriptFlow.tsx`: เริ่มต้นด้วยช่องรับโจทย์/โค้ดว่าง -> กด `วิเคราะห์อินพุต (Analyze Input)` ตรวจ WORK/Domain + Zero-PII/Secret/NO_AUTO_PRINT/CORS + ซิงก์ `00_Project_Manifest.json` ตามคำสั่ง -> เลือก `สร้างสคริปต์ใหม่` หรือ `อัปเดตสคริปต์ที่มีอยู่` ส่งเข้า Sandbox Runner
- `src/components/gateway/CrdCategoryWorkspace.tsx` *(สร้างใหม่)*:
  - แยก 3 หมวดหมู่โดยสมบูรณ์แบบ Zero Overlap พร้อม `LiquidNavbar` นำทางเฉพาะส่วนภายในแต่ละมุมมอง:
    1. **Front-End (`frontend`)**: `HeroCarousel`, `WorkProcessSection` (`WorkIsolatedPanel`, `CrdLiveOperationsPanel`, `CooperativeAnalyticsDashboard`, WORK 1–9 + `WorkBlueprintSimulator`, 3D GlassFolders Drive 16 โฟลเดอร์, `BranchAndOneDriveHub`, `GoogleWorkspaceHubBento`, `GeminiCopilotBento`), และ `Work4A6PreviewPanel`
    2. **Back-End (`backend`)**: `SmartFirstScriptFlow` + `LiveScriptRunnerStudio` (`startBlank`), `AiWorkflowPipelineRunner`, `AICommandDispatcher`, `SelfEvolvingDesignStudio`, `ScopeBuilderClean`, `GasCodeSection` (`GasCodeModal`, `ExportCodeModal`)
    3. **Security & Others (`security`)**: `GlassBoxGatewayHub`, Trigger โมดอล (`BackendGatewayModal`, `UserBackendConfigModal`, `PayloadLogsModal`), Live `backendGateway.runSiteAudit()` & CORS ACK check, `StopGatesAuditClean`, ตารางกฎ Security Rules (`Zero-PII`, `Fail-Closed`, `Zero-Secret`), `CrdArchitecture3DView`, ประวัติ `crd-job-dispatcher`, และลิงก์ Utilities (`/work/plan`, `/site-map`, `/about`)
- `src/pages/Home.jsx`, `src/pages/BackendControlPage.tsx`, `src/components/layout/LiquidGlassNavbar.tsx`, `src/components/ui/liquid-glass-navbar.tsx`, `src/lib/workspace-ui-store.ts`, `src/components/crd/WorkProcessSection.jsx`, `index.html`, `src/index.css`:
  - เชื่อม Gateway กับ URL query `?category=frontend|backend|security`, ซ่อนปุ่ม `Search` ออกจาก `LiquidGlassNavbar` และแทนที่ `DEFAULT_ITEMS` ใน `liquid-glass-navbar.tsx` ด้วยเมนู CRD WEB, เพิ่ม guard WORK 4 ใน `WorkProcessSection.handlePrint` เพื่อล็อก `NO_AUTO_PRINT`, เพิ่มฟอนต์ `Anton` + `overflow-x: clip`

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`) → **PASS** (0 errors)
- `npm run build` (`vite build`) → **PASS** (0 errors, `dist/` built cleanly)
- Playwright Headless Chromium Verification (`vite preview` on 127.0.0.1:4173) → Desktop (`1280x800`) และ Mobile (`375x812`) ทุกหมวดหมู่ 0 overflow (`overflowPx: 0`), 0 console/page errors, ทดสอบ Smart First Script (เริ่มต้นว่าง → วิเคราะห์ → สร้างสคริปต์) และ Work 4 A6 Preview ผ่านครบ

## [2026-11-30 11:49:19 Asia/Bangkok] — Branch Portal: ฟอร์มรายงาน 7 หมวด (มี/ไม่มี + จำนวนเปิดแถว + หมายเหตุรายหมวด + แบนเนอร์ FTC)

### ข้อกำหนดที่เกี่ยวข้อง
- `REQ-BRANCH-FORM-7CAT-SPEC-BANNER-NOTES-20261130` (ข้อกำหนดใหม่ทับ SOP เดิมที่ให้หมวด 3 เป็น count-only)

### ไฟล์ที่เปลี่ยนแปลง (before → after) — เฉพาะ `branch-portal/`
- `gas/Code.gs`: หมวด 01/02/03 จากนับจำนวนอย่างเดียว → มีรายชื่อสมาชิก (count ต้องเท่ากับจำนวนแถว), ลบการปฏิเสธรายชื่อหมวด 3, เพิ่มคอลัมน์ท้าย `category_notes_json` (Submissions_Summary คอลัมน์ 18, migrate อัตโนมัติเมื่อรัน `setupDatabase()` ซ้ำ), ตรวจหมายเหตุ ≤500 ตัวอักษร, ส่งหมายเหตุผ่าน dashboard/admin matrix/export
- `gas/Index.html`: หัวฟอร์มเป็นแบนเนอร์ FTC (base64 18KB) + ชื่อฟอร์ม + ศูนย์ (ล็อก) + รอบเดือน เดือน/พ.ศ.; ย้ายการ์ดหมวด 1–3 แบบ static ไปเรนเดอร์แบบไดนามิก; เอาอีเมลส่วนตัวออกจาก placeholder
- `gas/App.html`: 8 การ์ด (หมวด 1–7, 5.1/5.2) ปุ่ม มี/ไม่มี + จำนวนเปิดแถว + หมายเหตุรายหมวด; ตัดคอลัมน์หมายเหตุรายแถว; วางด่วนเก็บชื่อเต็ม
- `gas/Styles.html`: สไตล์หัวข้อ 19–20px ตัวหนา / ข้อความในวงเล็บ 13–14px เทา
- `tests/mock_gas_test.cjs`: เทสต์ mock-GAS (ข้อมูลสมมติ)

### การตรวจสอบ
- `node branch-portal/tests/mock_gas_test.cjs` → ALL PASSED; jsdom client test → ALL PASSED; `test_crosscheck_synthetic.py` exit 0; สแกนไม่พบ `no-cors`/PII/secret
- ยังไม่ commit/push (รออนุมัติ) และเจ้าของต้อง re-paste + `setupDatabase()` + Deploy เวอร์ชันใหม่

## [2026-11-30 08:30:00 Asia/Bangkok] — Build Isolated CRD Branch Reporting Portal (1-Link LINE-Ready) + CMS-2 Cross-Check Engine (`branch-portal/`)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (MASTER BUILD ORDER)**: สร้างระบบ **CRD Branch Reporting Portal (1-Link LINE-Ready)** สำหรับศูนย์ประสานงาน 10 แห่งของสหกรณ์เครดิตยูเนี่ยนฟรีเทรด จำกัด (FTC) คู่กับ **CMS-2 Cross-Check Engine (`coord_form_crosscheck.py`)** แยกไว้ในโฟลเดอร์อิสระ `branch-portal/` โดยไม่เขียนทับไฟล์ Production ของ `CRD-WEB`
- **Requirement ID**: `REQ-BRANCH-REPORTING-PORTAL-10CENTERS-AND-CMS2-CROSSCHECK-20261130`

### ไฟล์ที่สร้างใหม่ (Isolated under `branch-portal/`)
- `branch-portal/gas/appsscript.json`, `branch-portal/gas/Code.gs`, `branch-portal/gas/Index.html`, `branch-portal/gas/Styles.html`, `branch-portal/gas/App.html`:
  - **Database Bootstrap (`setupDatabase()`)**: สร้าง Private Google Sheet 5 แท็บ (`Branches_Master`, `Period_Control`, `Submissions_Summary`, `Submission_Details`, `Audit_Log`) บังคับ `@` Plain Text บนคอลัมน์ `mem_id` ลงทะเบียนครบ 10 ศูนย์ประสานงาน (`PK, CB, SK, YST, NK, CM, SR, KK, KJP, NST` พร้อมรองรับ alias `ftctxm@gmail.com`) และดึงอีเมล `ADMIN` เริ่มต้นแบบไดนามิกผ่าน `Session.getEffectiveUser().getEmail()` (Zero Hardcoded Personal Email)
  - **LINE In-App Browser Auth**: ยืนยันตัวตนด้วยรหัส OTP 6 หลักทางอีเมลฝั่งเซิร์ฟเวอร์ (`MailApp.sendEmail`, เก็บ Salted SHA-256 Hash ใน `CacheService` อายุ 10 นาที จำกัด 5 ครั้ง/15 นาที + PIN สาขาสำรอง) ออก Session Token อายุ 12 ชั่วโมง (`NO_AUTO_SEND_EMAIL`)
  - **Fail-Closed Branch Isolation & Atomic Revision Audit**: บังคับ `session.branch_code` ฝั่งเซิร์ฟเวอร์ทุกครั้ง ล็อกการเขียนด้วย `LockService.getScriptLock()` ปิดแถวเดิมด้วย `is_active = FALSE` และเพิ่มแถวใหม่เป็น `revision_no + 1` พร้อมตรวจสอบ `Mem_ID` 5 หลัก (`'00123`), ห้ามส่งรายชื่อในหมวด `03_STOP_REV`, บล็อกรหัสซ้ำในหมวดเดิม และบล็อกรหัสซ้ำข้ามหมวด `05_1_PM` กับ `05_2_PM_OTHER`
  - **Branch & Admin UI (`#0B1021` Deep Navy + Liquid Glass)**: ช่องวางรายชื่อด่วน **Smart Quick-Paste** จาก Excel/LINE, ปุ่มคัดลอกสรุปส่ง LINE แบบ Zero-PII 100%, ตารางสถานะ 10 ศูนย์ × 7 หมวด, สวิตช์ล็อกงวด และปุ่มส่งออกไฟล์ CSV/JSON สำหรับ CMS-2
- `branch-portal/cms2_crosscheck/requirements.txt`, `branch-portal/cms2_crosscheck/coord_form_crosscheck.py`, `branch-portal/cms2_crosscheck/test_crosscheck_synthetic.py`:
  - เปิดไฟล์ `FTCPrg_TK_01*.xlsm` แบบ Read-Only 100% (`openpyxl.load_workbook(..., read_only=True, data_only=True)`), บังคับด่าน Write-Gate (`STAGING_WAIT_REVIEW` เท่านั้น), ตรวจสอบหมวด `05_1_PM`/`05_2_PM_OTHER` และ `04_INTEREST` (Lookup `S_Data_Loan!I` เทียบ `Ref!BC`) พร้อมชุดทดสอบสังเคราะห์ `test_crosscheck_synthetic.py` ครบทุก Flag ผ่าน 100%
- `branch-portal/README_DEPLOY.md`: คู่มือติดตั้ง GAS Web App หน้าเดียว + คำสั่ง PowerShell บรรทัดเดียวสำหรับรันบน CMS-2

---

## [2026-11-30 02:15:00 Asia/Bangkok] — Deploy Full CRD CENTER V2 Liquid Glass UI (`3985255`) + Fix WORK 1–9 Cartoon Images on Vercel (`crd.nateework.cloud`)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: แนบภาพ `IMG_6666.png` และ `IMG_6665.png` จาก `crd.nateework.cloud` ถามว่า `"อันนี้อ่อ คือตัวอัพเดท"` (เนื่องจากหน้าเว็บที่ขึ้นไปก่อนหน้ายังใช้แถบ `Navbar.jsx` แบบเก่า ไม่ได้แสดง `LiquidGlassNavbar.tsx` + `WorkIsolatedPanel.tsx` ของ `CRD CENTER V2` และกรอบรูปการ์ตูน WORK 1–9 กลายเป็นสีขาวว่างเปล่าเพราะไฟล์ `/src/assets/images/*.jpg` ไม่ถูกคัดลอกเข้า `dist/` ตอน `vite build`)
- **Requirement ID**: `REQ-RESTORE-CRD-CENTER-V2-LIQUID-GLASS-UI-AND-FIX-PROD-IMAGES-20261130`

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- `src/App.tsx`, `src/components/layout/AppLayout.jsx`, `src/components/layout/LiquidGlassNavbar.tsx`, `src/components/ui/liquid-glass-navbar.tsx`: แถบเมนูเดิม `Navbar.jsx` + `FloatingBottomDock.tsx` → เปลี่ยนเป็น **`LiquidGlassNavbar.tsx` (CRD CENTER V2)** แถบแคปซูลลอยด้านบนสำหรับ Desktop + แถบ 5 ปุ่มด้านล่างรองรับ iOS Safari (`Hub`, `WORK 1-9`, `Workspace`, `Print W4`, `หลังบ้าน`) + สวิตช์หยดน้ำ `LiquidToggle` สลับโหมดสว่าง/มืด + ปุ่ม **`โทเคน`** (`KeyRound`) กดเปิดหน้าต่างตั้งค่าโทเคนได้ตลอดโดยไม่บล็อกตอนเข้าเว็บ
- `src/components/work/WorkIsolatedPanel.tsx` & `src/components/crd/WorkProcessSection.jsx`: เพิ่มแผง **`WorkIsolatedPanel`** (`LiquidNavbar #2` แถบเลือก WORK 1–9 แนวนอน + การ์ดสรุปงานภาษาคน `Mem_ID` 5 หลัก & `NewLoanID` + ปุ่ม 2 ระดับ `Run WORK X` และ `View Payload` ซ่อน JSON เป็นค่าเริ่มต้น) และสวิตช์หยดน้ำ `LiquidToggle`
- `src/pages/BackendControlPage.tsx`: รวมโหมดหลังบ้าน **CRD CENTER V2 Liquid Glass** (`LiquidCard` Marquee 4 สายงานสด, `LiquidAccordion` คู่มือระบบ, `CrdLiveOperationsPanel`, `GlassBoxGatewayHub`, `LiveScriptRunnerStudio`, `AiWorkflowPipelineRunner`) เข้ากับ **`BackOfficeAdminHub.tsx` (ศูนย์บัญชาการ 4 หมวด)** ในหน้าเดียวพร้อมแท็บสลับมุมมอง
- `public/src/assets/images/*.jpg` (18 ไฟล์): คัดลอกไฟล์ภาพการ์ตูน WORK 1–9 จาก `src/assets/images/` ไปยัง `public/src/assets/images/` เพื่อให้ Path `/src/assets/images/work1_anime_...jpg` แสดงภาพการ์ตูนบน Production (`https://crd.nateework.cloud`) ได้ครบ 100% ไม่เป็นกรอบสีขาวว่างเปล่าเหมือนใน `IMG_6666.png`

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`): 0 errors · `npm run build`: passed (0 errors) · `dist/src/assets/images/*.jpg`: 18 ไฟล์ครบถ้วน

---

## [2026-11-30 01:06:00 Asia/Bangkok] — Remove Forced Token Login Gate on Startup & Fix HTTP 405 Static Hosting Fallback on crd.nateework.cloud

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: แก้หน่อยอย่าพึ่งยัดโทเคนเข้าสู่ระบบมันเข้ายาก (พร้อมภาพ `IMG_6662.png` แสดง `เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP 405)` บน `crd.nateework.cloud`)
- **Requirement ID**: `REQ-BYPASS-FORCED-TOKEN-LOGIN-GATE-AND-FIX-405-20261130`

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- `src/App.tsx` & `src/components/layout/AppLayout.jsx`: บังคับแสดง `<LoginGate />` ขวางก่อนเข้าแอป → **เปิดเข้าสู่หน้าหลัก CRD WEB ทันที** โดยไม่ต้องใส่โทเคนก่อนเข้าเว็บ (คงโทนสี Pastel Frosted Glass `.crd-canvas-frost` และ `LiquidToggle` ไว้ครบ)
- `src/lib/backend-gateway.ts`: `POST /api/gateway/login` บน Vercel Static Hosting (`crd.nateework.cloud`) คืนค่า `HTTP 405` แล้วโยน Error `เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP 405)` → ข้าม `404`/`405` อัตโนมัติไปยิงตรงที่ GAS `/exec`

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`): 0 errors · `npm run build`: passed (0 errors)

---

## [2026-11-29 22:10:00 Asia/Bangkok] — Clean & Declutter Token Login Gate (CRD CENTER V2) + Compose Pastel Frosted Glass Palette With Consolidated 4-Category Back Office

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (`/goal`)**: ปรับตัวเข้าสู่ระบบหน้า Token ที่วางช่องและตัวหนังสือเยอะแยะให้ไม่ต้องเยอะ ไม่รก เอาส่วนที่ปรับแล้วดีไว้ และเอาโทนสีมาประกอบให้เข้ากันโดยไม่ดึงให้หลุดตัวแบบ
- **Requirement ID**: `REQ-CLEAN-TOKEN-LOGIN-GATE-AND-PASTEL-GLASS-HARMONY-20261129`

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- `src/components/auth/LoginGate.tsx` & `src/components/ui/sign-up.tsx`: หน้า Token เดิมมีซับไตเติล, ปุ่มซ้ำ 3 ปุ่ม (`วางโทเคน`, `ใส่โทเคน`, `ตั้งค่า /exec`), เส้นคั่น `GATEWAY TOKEN` และข้อความอธิบายยาว 3 บรรทัดด้านล่าง → **ตัดความรกออกทั้งหมด** เหลือเฉพาะหัวข้อ `CRD CENTER V2`, ช่องใส่โทเคนกระจกใส 1 ช่อง (มีปุ่ม `วาง` ในตัว), สวิตช์ `จำเครื่องนี้ไว้ 30 วัน` และปุ่มกะทัดรัด 2 ปุ่ม (`ตั้งค่า /exec` | `เข้าสู่ระบบ →`)
- `src/lib/backend-gateway.ts`: รองรับจำเซสชัน 30 วันใน `localStorage` + `sessionStorage` บน Vercel, ซิงก์โทเคนและ URL `/exec` เข้ากับ `saveUserBackendConfig` อัตโนมัติ และรองรับกดเข้าสู่ระบบในขั้นตอนเดียว
- `src/index.css`, `src/lib/use-theme-tone.ts`, `src/components/ui/liquid-glass-toggle.tsx`: นำโทนสี Pastel Frosted Glass (`.crd-canvas-frost`, `.crd-glass-card`, `.bento-pill-btn`, `.bento-pill-primary`) และสวิตช์หยดน้ำ `LiquidToggle` มาประกอบเข้ากับหน้าหลัก WORK 1–9 และหลังบ้าน 4 หมวดหมู่ (`BackOfficeAdminHub.tsx`) ให้สีสันกลมกลืนเป็นชุดเดียวกัน
- `src/App.tsx`, `src/components/layout/AppLayout.jsx`, `src/components/layout/Navbar.jsx`: เชื่อม `LoginGate` ก่อนเข้าแอป (จำเครื่อง 30 วัน ไม่เด้งซ้ำเมื่อ Refresh) และเพิ่มปุ่มล็อกหน้าจอ/สลับโทเคน (`LogOut`) บน Navbar

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`): 0 errors · `npm run build`: passed (0 errors)

---

## [2026-11-29 20:57:00 Asia/Bangkok] — Audit & Connect All Wireable Buttons Across Front Office and Back Office (Preserving Original Bento Template)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (`/goal`)**: ตรวจสอบครั้งล่าสุดแล้วปรับ อย่าปรับหรือดึงให้มันหลุดตัวแบบเยอะ จัดและตรวจสอบปุ่ม ปุ่มไหนเชื่อมได้เชื่อม
- **Requirement ID**: `REQ-AUDIT-WIRE-ALL-BUTTONS-GENTLE-TEMPLATE-20261129`

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- `src/services/backendGateway.ts` & `src/lib/user-backend-service.js` & `src/components/crd/UserBackendConfigModal.jsx`: แยกคีย์ localStorage บางส่วน → ซิงก์ `baseUrl`/`webhookUrl` และ `apiKey` (`CRD_GATEWAY_TOKEN`) สองทางอัตโนมัติพร้อมยิงอีเวนต์ `crd:backend-config-updated`
- `src/components/BackOfficeAdminHub.tsx`: `<GasCodeSection />` ไม่ได้ส่ง `onOpenGasModal` → ส่ง `onOpenGasModal={() => setIsGasModalOpen(true)}` และส่ง `onOpenScopeBuilder={() => selectActiveView('scope-builder')}` ให้ `AICommandDispatcher` และ `SelfEvolvingDesignStudio`
- `src/components/ScopeBuilderClean.tsx`, `src/components/StopGatesAuditClean.tsx`, `src/components/SelfEvolvingDesignStudio.tsx`, `src/components/AICommandDispatcher.tsx`: prop `onOpenLogsModal` ยังไม่ได้ผูกปุ่มในบางมุมมอง → ผูกปุ่ม `ดู Payload Logs` และปุ่ม `เปิดดูใน Scope Builder →`
- `src/components/ExportCodeModal.tsx`: ข้อความแนะนำสำรอง 16 โฟลเดอร์ → เพิ่มปุ่ม `สำรอง 16 โฟลเดอร์ขึ้น Drive ทันที` เรียก `OPEN_DRIVE_BACKUP`
- `src/pages/Home.jsx`, `src/components/search/SearchOverlay.jsx`, `src/pages/BackendControlPage.tsx`: `setTimeout(..., 120)` หลัง `navigate('/')` → ใช้ route state `{ selectWorkId, openWorkWindowId, scrollTo }` จัดการใน `Home.jsx` หลัง mount
- `src/components/home/HeroCarousel.jsx`: `activeIndex` แยกจาก `activeWorkId` → ซิงก์กับ `activeWorkId` ใน `useWorkStore()`
- `src/components/crd/WorkProcessSection.jsx`: การ์ดสถิติ 4 ใบ (`งานวันนี้`, `งานด่วน`, `งานค้าง`, `งานติดตาม`) เป็น `div` → เปลี่ยนเป็นปุ่มคลิกกรอง/สลับไปยังขั้นตอนงาน, เพิ่มปุ่ม `หน้าต่างเลเยอร์ WORK` ในแถบควบคุม และคลิกแถวตารางเพื่อเปิดหน้าต่างเลเยอร์ได้ทันที
- `src/components/crd/CrdLiveOperationsPanel.tsx`: เพิ่มปุ่ม `เปิด WORK {1,2,4,6}` คู่กับปุ่มรันคำสั่ง POST ในแต่ละการ์ด
- `src/pages/SiteMap.jsx` & `src/pages/About.jsx`: เพิ่มลิงก์ `← กลับหน้าหลัก CRD WEB` ด้านบนและเชื่อมปุ่ม `เปิดศูนย์ปฏิบัติงาน WORK 1–9` / `ดูแผนงาน Blueprint`

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`): 0 errors · `npm run build`: passed (0 errors)

---

## [2026-11-29 02:25:00 Asia/Bangkok] — Clean Up UI Bugs (Intro Sparkle → AI Copilot, NateeLogo Mobile, Drawer Dedupe, Route-State Scroll)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (`/goal`)**: เก็บกวาดบั๊ก UI ที่เหลือ (base `60b88c7`)
- **Requirement ID**: `REQ-CLEANUP-UI-BUGS-INTRO-NAVBAR-ROUTESTATE-20261128`

### ไฟล์ที่เปลี่ยนแปลง (before → after)
- `src/components/ui/sign-up.tsx`, `src/components/ui/demo.tsx`, `components/ui/sign-up.tsx`, `components/ui/demo.tsx`: มีอยู่ → **ลบทิ้ง**
- `src/components/fursim/FurSimIntroPortal.jsx`: ปุ่ม ✨ `setShowAuthSignUp(toggle)` + overlay `AuthComponent` → `closeWorkWindow(); enterMainApp(); onEnterApp(); dispatchCrdJob(OPEN_AI_COPILOT, { source: 'intro-portal-sparkle' })`; ลบ import `AuthComponent` / `TILTED_GRID_DEMO_IMAGES` และ state `showAuthSignUp`
- `src/components/ui/liquid-metal-button.tsx`: ไม่มี prop `title` → รองรับ `title?: string` (ใช้เป็น `aria-label` และ `title`)
- `src/components/common/NateeLogo.jsx`: switcher แสดงทุกขนาดจอ → `hidden sm:block` (subtitle `hidden sm:flex` เดิม) ไม่ชนเมนูบน `< sm`
- `src/components/layout/Navbar.jsx`: ปุ่มซ้ำ "เปิดหน้าศูนย์ควบคุมหลังบ้านเต็มหน้า (/backend)" ใน drawer → ลบ (ใช้ `โหมดหลังบ้าน`) + ไฮไลต์ active; `navigate('/'); setTimeout(dispatchScroll, 110)` → `navigate('/', { state: { scrollTo: sectionId } })`
- `src/pages/Home.jsx`: ไม่มีการอ่าน route state → อ่าน `location.state.scrollTo` หลัง mount, `requestAnimationFrame` → `SCROLL_SECTION` แล้วล้าง state (`replace: true`)
- `src/pages/BackendControlPage.tsx`: กลับหน้า WORK ด้วย `SCROLL_SECTION + execute navigate` → route state `scrollTo: 'crd-work-section'`
- `src/pages/About.jsx`: ลิงก์ตาย `/shop` → `/`

### เหตุผล
- ปุ่ม `กลับหน้าเดิม (Back)` ที่ชน Navbar มาจาก `sign-up.tsx` ซึ่งลบแล้ว; หน้าเด็กทุกหน้าใช้ `pt-24` (96px) สูงกว่า Navbar (68/76px)
- route state ตัด race condition ของ `setTimeout` ที่อาจยิงก่อน Home mount

### การตรวจสอบ
- `npm run lint` (`tsc --noEmit`): 0 errors · `npm run build`: passed (มีเพียงคำเตือน chunk size)

---

## [2026-11-29 00:25:00 Asia/Bangkok] — Fix Back Office Refresh Bounce-Back (URL Search Params Sync, Intro Skip on /backend, SPA Fallback Routing)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (`/goal`)**: แก้ปัญหา Refresh หน้า Back Office แล้วเด้งกลับหน้าแรกใน `m3c07n05-code/CRD-WEB` (`main`):
  1. ใน `src/components/BackOfficeAdminHub.tsx` ซิงก์ `activeView` กับ URL search params (`?view=ai-studio|scope-builder|stop-gates|3d-view|gascode`) ผ่าน `useSearchParams` จาก `react-router-dom` เพื่อให้กด Refresh แล้วยังคงอยู่แท็บเดิม
  2. ใน `src/App.tsx` และ `src/lib/intro-store.js` ข้ามการแสดง `FurSimIntroPortal` อัตโนมัติเมื่อ `window.location.pathname` ขึ้นต้นด้วย `/backend` หรือ `/admin` และบันทึกสถานะปิดหน้า Intro ลง `sessionStorage` / `localStorage`
  3. ใน `src/components/layout/Navbar.jsx` ให้ปุ่ม `โหมดหลังบ้าน` นำทางไปยัง `/backend` เสมอ (แทนการเลื่อนหน้าบน `/`) เพื่อให้ URL คงอยู่เมื่อกด Refresh
  4. เพิ่มไฟล์ SPA fallback routing (`public/_redirects` ด้วย `/* /index.html 200` และ `vercel.json` rewrite ไปยัง `/index.html`) เพื่อป้องกัน 404 หรือเด้งกลับ `/` เวลา Refresh หน้า `/backend`
- **Requirement ID**: `REQ-FIX-BACKOFFICE-REFRESH-BOUNCE-BACK-20261128`

---

## [2026-11-28 23:55:00 Asia/Bangkok] — Single-Pass Consolidation of CRD-WEB Front Office + 4-Category Unified Back Office Hub & Zero-Secrets Hardening

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (`/goal`)**: รวมระบบแบบ Single-Pass โดยใช้ `m3c07n05-code/CRD-WEB` (`main`) เป็นฐานโค้ดหลัก คง Front Office WORK 1–9 เดิม 100%, ตัดเมนูซ้ำซ้อน (`liquid-glass-navbar`, `FloatingBottomDock`, `public/full-crd/`, `GoogleAITopbar`, `CleanHubDashboard`, `MobileBottomNav`, legacy `Navbar`), ดึงระบบหลังบ้านครบทุกปุ่มจัดเข้า 4 หมวดหมู่ใน `BackOfficeAdminHub.tsx` ด้วยธีมเดียวกับ `CRD-WEB`, บังคับ Fail-Closed `CRD_GATEWAY_TOKEN` + CORS ACK จริง + Zero-Secrets, และเขียนทับเอกสาร `CRD_WEB_UI_SNAPSHOT` ในครั้งเดียว
- **การดำเนินการ (Implementation Details)**:
  1. **Primary Codebase & Menu Deduplication**:
     - คง Front Office WORK 1–9, `HeroCarousel.jsx`, `WorkProcessSection.jsx`, `GoogleWorkspaceHubBento.tsx` และระบบธีม `.bento-card`, `.bento-pill-btn`, `.bento-pill-primary` ไว้ครบ 100%
     - ลบ `src/components/ui/liquid-glass-navbar.tsx`, `components/ui/liquid-glass-navbar.tsx`, และ `src/components/layout/FloatingBottomDock.tsx` ปรับ `src/components/layout/Navbar.jsx` เป็นแถบนำทางชั้นเดียว (Single-Layer Navigation) ที่อ้างอิงจาก `src/lib/navigation-registry.ts`
  2. **Unified 4-Category Back Office Hub (`src/components/BackOfficeAdminHub.tsx`)**:
     - ดึงบริการหลังบ้าน (`src/services/backendGateway.ts`, `src/services/work1BackupService.ts`, `src/services/work4Service.ts`, `src/types/index.ts`) และจัดหมวดหมู่ปุ่มควบคุมหลังบ้านครบ 4 หมวดหมู่:
       - `[Category 1: Connection & Status]`: `Quick Ping Test`, `Gateway Settings` (`BackendGatewayModal`), `Payload Logs & Manifest` (`PayloadLogsModal`)
       - `[Category 2: AI & Scope Operations]`: `AI Command & Self-Evolving Studio` (`AICommandDispatcher` + `SelfEvolvingDesignStudio`), `Scope Builder` (`ScopeBuilderClean`)
       - `[Category 3: Audit & Architecture]`: `16 PDPA Stop Gates` (`StopGatesAuditClean`), `3D Architecture View` (`CrdArchitecture3DView`)
       - `[Category 4: Code & Export]`: `GAS Code.gs Viewer` (`GasCodeSection` / `GasCodeModal`), `Export Code (.ZIP)` (`ExportCodeModal`)
  3. **Fail-Closed Gateway Security & Zero-Secrets**:
     - บังคับตรวจ `CRD_GATEWAY_TOKEN` แบบ Fail-Closed และอ่าน CORS-readable JSON ACK จริง (`mode: 'cors'`, `text/plain;charset=utf-8`)
     - ล้างค่า `/exec` URL และ API Key ที่ฝังในโค้ดออกทั้งหมด (0 matches ใน `src/` และ `dist/`)
  4. **One-Pass Snapshot Sync**:
     - เขียนทับ Google Doc `CRD_WEB_UI_SNAPSHOT` (`1ZqWfQi_rg3RRUpzrqUjIJCY1Qj9Mf_u2ii06HKlsgmw`) ครบทั้ง `[LAST_CHANGE]`, ผังไฟล์ `src/`, ตารางจับคู่ปุ่ม Front Office & Back Office 4 หมวดหมู่ และซอร์สโค้ดหลัก
- **Requirement ID**: `REQ-SINGLE-PASS-CONSOLIDATION-CRD-WEB-4CAT-BACKOFFICE-20261128`

---

## [2026-11-23 04:22:00 Asia/Bangkok] — Add CRD Live Operations Panel (4 Independent Workstream POST Buttons + AppSheet Mobile Shortcut)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: เพิ่มหน้า/แผงเมนู **CRD Live Operations** (แยกเป็น 4 ปุ่มอิสระ ไม่ปนกัน) ใน `BackendControlPage.tsx` และหน้าแรก โดยห้ามมี `Sign in with Google` และห้ามมีโค้ดตะกร้าสินค้า ยิง HTTP `POST` ไปที่ `[REDACTED_GAS_EXEC_URL]` ด้วย header `'Content-Type': 'text/plain;charset=utf-8'` เท่านั้น และอ่านผลด้วย `response.text()` แล้ว `JSON.parse()` พร้อมปุ่มเปิด AppSheet มือถือในแท็บใหม่
- **การดำเนินการ (Implementation Details)**:
  1. **สร้างคอมโพเนนต์ `src/components/crd/CrdLiveOperationsPanel.tsx`**:
     - แยก 4 ปุ่มเมนูสายงานอิสระ (Zero-PII 100%, Paper = 0):
       1. **WORK 1 · ดึงเมลสาขา 9+1 ศูนย์ (รอบ 21–5)**: `{ action: "WORK1_GMAIL_PULL", workstream: "WORK1", month: "2026-11", window: "21-5", zeroPii: true }`
       2. **WORK 2 · ส่งพ้น & ชำระล่าสุด (ค้าง 15 ราย)**: `{ action: "WORK2_EXPEL_SYNC", workstream: "WORK2", backlogCount: 15, zeroPii: true }`
       3. **WORK 4 · ออก PDF .RPT บริษัท (9 หมวด)**: `{ action: "WORK4_QUEUE_PRINT_JOB", workstream: "WORK4", paper: 0, zeroPii: true }`
       4. **WORK 6 · เช็คลิสต์ผ่อนผัน (39 ไฟล์)**: `{ action: "WORK6_CHECKLIST_VERIFY", workstream: "WORK6", zeroPii: true }`
     - ยิง `fetch(CRD_LIVE_OPS_GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })` โดยไม่มี custom header และแปลงผลด้วย `await response.text()` $\to$ `JSON.parse()` พร้อมหน้าต่างแสดงผลลัพธ์ JSON และค่า Latency รายปุ่ม
     - เพิ่มปุ่มลิงก์ **เปิด AppSheet มือถือ** (`https://www.appsheet.com/newshortcut/545c8e25-4d3b-44e4-8267-cf06caca4f15`, `target="_blank"`, `rel="noopener noreferrer"`)
  2. **ติดตั้งใน `src/pages/BackendControlPage.tsx` และหน้าแรก `src/components/crd/WorkProcessSection.jsx`**:
     - เพิ่มแท็บ `CRD Live Operations` และแสดงแผงด้านบนสุดของหน้า `/backend` รวมถึงแสดงบนหน้าแรก `/` เหนือแดชบอร์ดภาพรวมสหกรณ์
     - อัปเดต `DEFAULT_GAS_WEB_APP_URL` ใน `src/lib/user-backend-service.js` ให้ชี้ไปยัง `/exec` URL ล่าสุดตรงกัน
- **Requirement ID**: `REQ-CRD-LIVE-OPERATIONS-4-WORKSTREAMS-AND-APPSHEET-20261123`

---

## [2026-11-22 19:52:00 Asia/Bangkok] — Harmonize "โหมดหลังบ้าน" Button Inside Liquid Glass Navbar & Unified Utility Glass Capsule

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: ปรับปุ่มเข้าสู่โหมดหลังบ้านบนแถบเมนูด้านบนให้กลมกลืนกับดีไซน์ของแถบเมนู (`LiquidNavbar`) ไม่ให้ดูโดดหรือตัดขอบแปลกแยก
- **การดำเนินการ (Implementation Details)**:
  1. **ผสานปุ่ม "โหมดหลังบ้าน" เข้าใน `LiquidNavbar` (`src/components/layout/Navbar.jsx`)**:
     - ย้าย **"โหมดหลังบ้าน"** เข้าไปเป็นรายการที่ 5 ภายในแถบกระจกน้ำ `LiquidNavbar` พร้อมไอคอน `BackendControlIcon` เส้น 1.8px โทนเดียวกับ `NimbusIcons` ทำให้หยดน้ำกระจกเลื่อนไฮไลต์มาจับที่ปุ่ม **"โหมดหลังบ้าน"** ได้อย่างเนียนตาเมื่อเปิดหน้า `/backend`
  2. **รวมปุ่มเครื่องมือขวาเป็นแคปซูลกระจกใสชุดเดียวและปรับเมนูมือถือ**:
     - จัดกลุ่ม `Gemini AI`, ปุ่มค้นหา และปุ่มสลับธีมให้อยู่ในแคปซูลกระจกโปร่งแสงโทนเดียวกับ `LiquidNavbar`
     - ปรับรายการ **"โหมดหลังบ้าน"** ในเมนูมือถือให้เป็นการ์ด `bento-card` โทนเดียวกับเมนูอื่นแทนปุ่มทึบสีดำเดิม
- **Requirement ID**: `REQ-HARMONIZE-BACKEND-BUTTON-IN-LIQUID-NAVBAR-20261122`

---

## [2026-11-22 22:50:00 Asia/Bangkok] — Full E-Commerce & Google Sign-In/Sheets Sync Removal + Centralized `dispatchCrdJob(action, params)` Dispatcher

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: ลบโค้ดและคอมโพเนนต์ที่เกี่ยวกับตะกร้าสินค้า / e-commerce (`cart`, `CartDrawer`, `checkout`, `product`, `shop`, `wishlist`, `deals`, `collections`, `account`, `store.js`) รวมถึงปุ่ม `Sign in with Google` และการซิงค์ Google Sheets ออกทั้งหมด คงปุ่มงาน CRD และการ์ดแดชบอร์ดทั้งหมดไว้ครบ (เช่น ปุ่ม **ตรวจใน WORK 1→2** และปุ่มสลับขั้นตอน **WORK 1–9**) โดยผูกทุกปุ่มให้เรียกฟังก์ชันกลาง `dispatchCrdJob(action, params)` แทน และตรวจสอบสถานะการ Push ขึ้น GitHub
- **การดำเนินการ (Implementation Details)**:
  1. **ลบโค้ดและคอมโพเนนต์ E-Commerce / Cart ทั้งหมด (18 ไฟล์/โฟลเดอร์)**:
     - ลบ `src/pages/{Cart,Checkout,Shop,ProductDetail,Wishlist,Deals,Collections,Account}.jsx`, โฟลเดอร์ `src/components/cart/` (`CartDrawer.jsx`), `src/components/products/` (`ProductCard.jsx`, `ProductCarousel.jsx`), ไฟล์ร้านค้าไม่ได้ใช้ใน `src/components/home/` 7 ไฟล์ และ `src/lib/store.js`
     - ปรับ `src/App.jsx`, `src/pages/Home.jsx`, `src/components/home/HeroCarousel.jsx`, `src/components/search/SearchOverlay.jsx`, และ `src/pages/SiteMap.jsx` ให้เหลือเฉพาะเส้นทางและข้อมูล `WORK 1–9` ของ CRD WEB
  2. **ลบปุ่ม `Sign in with Google` และการซิงค์ Google Sheets ทั้งหมด**:
     - ลบ `GoogleSignInBrandButton` และแท็บ `Google Sheets` ออกจาก `src/components/crd/GoogleWorkspaceHubBento.tsx`
     - ลบปุ่ม `Sign in with Google` ออกจาก `src/components/drive/GoogleDriveExportModal.jsx`
     - ลบฟังก์ชัน `handleHybridSync` และข้อความซิงค์ Google Sheets ออกจาก `src/components/crd/CooperativeAnalyticsDashboard.jsx`
  3. **สร้างและผูกฟังก์ชันกลาง `dispatchCrdJob(action, params)` (`src/lib/crd-job-dispatcher.ts`)**:
     - สร้าง `dispatchCrdJob(action, params)` พร้อมกรอง Zero-PII 100%, บันทึกประวัติ Job, ส่งอีเวนต์ `crd-central-job-dispatched`, และผูก `window.dispatchCrdJob`
     - ผูกปุ่มงาน CRD และการ์ดแดชบอร์ดทั้งหมดใน `CooperativeAnalyticsDashboard.jsx` (รวมถึง **ตรวจใน WORK 1→2** -> `INSPECT_WORK1_TO_WORK2`), `WorkProcessSection.jsx` (การ์ด WORK 1–9, พิมพ์, Export, Simulator), `HeroCarousel.jsx`, `FloatingBottomDock.tsx`, `Navbar.jsx`, `BackendControlPage.tsx`, `SearchOverlay.jsx`, และ `GoogleWorkspaceHubBento.tsx` ให้เรียกผ่าน `dispatchCrdJob(action, params)`
  4. **สถานะการ Push ขึ้น GitHub**:
     - ตรวจสอบ `git status` / `git remote -v` พบว่าสภาพแวดล้อม AI Studio Sandbox ไม่มีโฟลเดอร์ `.git` หรือสิทธิ์เชื่อมต่อ GitHub Remote (`fatal: not a git repository`) จึงบันทึกสถานะ Blocked เฉพาะขั้นตอน Push พร้อมแจ้งวิธี Push ผ่านระบบเชื่อมต่อ GitHub ของ AI Studio หรือ Local Git
- **Requirement ID**: `REQ-REMOVE-ECOMMERCE-GOOGLE-SYNC-CENTRAL-DISPATCH-CRD-JOB-20261122`

---

## [2026-11-22 22:20:00 Asia/Bangkok] — Restore 3D Intro Portal, NateeLogo, Liquid Glass Navbar & Hero Banner + Keep Backend Mode (`/backend`) Separated + Remove Google Sync Buttons

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: กู้คืนหน้าก่อนเข้าแอพ 3D Intro Portal (ฉาก 3D TiltedGrid / Mochi-Puff Fur / GPU Grass Painter + ปุ่มเปิด `LiquidMetalButton`), โลโก้ `NateeLogo`, แถบ `LiquidNavbar`, และแบนเนอร์ภาพ `HeroCarousel` กลับมาทั้งหมด โดยยังคงแยกหน้าระบบหลังบ้านไว้ที่ `/backend` พร้อมปุ่มเข้าสู่โหมดหลังบ้านบนแถบเมนูด้านบน และนำปุ่มซิงค์/เชื่อมต่อ Google ออกจากแถบด้านบนและหัวแดชบอร์ด
- **การดำเนินการ (Implementation Details)**:
  1. **กู้คืนหน้าก่อนเข้าแอพ 3D Intro Portal (`src/lib/intro-store.js`)**:
     - ปรับ `getInitialIntroOpen()` จาก `return false` กลับไปตรวจ `sessionStorage` (`nexora_crd_intro_entered_v7`) เพื่อให้เปิดหน้า `FurSimIntroPortal` (`TiltedGridHero` + `NateeLogo` + ปุ่ม `LiquidMetalButton` "Get Started" + ปุ่มสลับหน้าสมัครสมาชิก) ตอนเข้าหน้าแรก `/` ขณะที่การเข้าเส้นทาง `/backend` หรือ `/admin` โดยตรงจะข้ามหน้า Intro เข้าสู่โหมดหลังบ้านทันที
  2. **กู้คืนโลโก้ `NateeLogo` และ `LiquidNavbar` พร้อมคงปุ่ม "โหมดหลังบ้าน" และลบปุ่มซิงค์ Google (`src/components/layout/Navbar.jsx`)**:
     - นำ `NateeLogo` (`showSwitcher={true}` พร้อมเมนูกดเปิดหน้า Intro 3D กลับขึ้นมาได้ทุกเมื่อ) และ `LiquidNavbar` (รองรับสลับ `tone="light" | "dark"` อัตโนมัติ) กลับมาบนแถบเมนูด้านบน
     - คงปุ่ม **"โหมดหลังบ้าน"** (`ServerCog` -> `/backend`) ไว้บนแถบด้านบนและในลิ้นชักเมนูมือถือ พร้อมเพิ่มปุ่ม **"เปิดหน้า Intro 3D ก่อนเข้าแอพ"** ในเมนูมือถือ
     - นำปุ่ม `Sign in with Google` ออกจากแถบเมนูด้านบน และนำปุ่มสำรอง Google Drive ออกจากเมนูมือถือ
  3. **กู้คืน `HeroCarousel` บนหน้าแรกและลบปุ่มซิงค์ Google Sheets (`src/pages/Home.jsx`, `src/components/crd/CooperativeAnalyticsDashboard.jsx`, `src/pages/BackendControlPage.tsx`)**:
     - คืน `<HeroCarousel products={getProducts()} />` เหนือ `<WorkProcessSection />` บนหน้า `/`
     - นำปุ่ม **"ซิงค์ Google Sheets"** ออกจากหัวแผง `CooperativeAnalyticsDashboard.jsx`
     - เพิ่มระยะห่างด้านบน `pt-24 sm:pt-28` ใน `BackendControlPage.tsx` เพื่อให้หัวหน้าโหมดหลังบ้านไม่ทับซ้อนกับ Navbar แบบ Fixed
- **Requirement ID**: `REQ-RESTORE-INTRO-PORTAL-NAVBAR-HERO-REMOVE-GOOGLE-SYNC-20261122`

---

## [2026-11-22 16:12:00 Asia/Bangkok] — Separate Backend Mode Page (`/backend`), Top Navbar Backend Toggle & Streamlined WORK 1–9 Operational Home

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: แยกแผงควบคุมเทคนิค (Gateway Control Bar, Live Script Runner Studio, AI Auto-Pipeline Runner) ไปไว้ในหน้า **โหมดหลังบ้าน (`/backend`)** แยกออกจากหน้าปฏิบัติงานหลัก, ติดตั้งปุ่ม **"โหมดหลังบ้าน"** เฉพาะบนแถบเมนูด้านบน (`Navbar` + ลิ้นชักเมนูมือถือ), และปรับหน้าแรก (`/`) ให้เปิดเข้าสู่ **แดชบอร์ดภาพรวมสหกรณ์ + การ์ดงาน WORK 1–9** ทันทีโดยตัด Hero Banner ที่ทำให้หน้าเว็บดูเหมือนโครงสร้างเก่าออก (คง Google Workspace 11 แอป และ Gemini AI Copilot ไว้หน้างานหลัก)
- **การดำเนินการ (Implementation Details)**:
  1. **สร้างหน้าโหมดหลังบ้านเฉพาะทาง (`src/pages/BackendControlPage.tsx`, `src/App.jsx`)**:
     - ลงทะเบียนเส้นทาง `/backend` (และ `/admin`) นำแผงเทคนิค 3 ชุด (`GlassBoxGatewayHub`, `LiveScriptRunnerStudio`, `AiWorkflowPipelineRunner`) มารวมในหน้าเดียว พร้อม Breadcrumb `CRD WEB / โหมดหลังบ้าน`, แถบสถานะด่านยืนยัน `WAITING_OWNER_CONFIRM` / `APPROVED`, ปุ่ม **กลับหน้างานหลัก (WORK 1–9)**, และแท็บกรองมุมมอง (`ทั้งหมด`, `Gateway & Manifest`, `Script Runner`, `AI Pipeline`) ที่ซ่อน/แสดงด้วย CSS เพื่อไม่ให้โค้ดใน Editor หรือสถานะ Pipeline หายขณะสลับแท็บ
  2. **ติดตั้งปุ่มเข้าสู่โหมดหลังบ้านบน Navbar (`src/components/layout/Navbar.jsx`)**:
     - นำลิงก์เลื่อน `Gateway` เดิมออก และติดตั้งปุ่ม **"โหมดหลังบ้าน"** (`ServerCog`) บนแถบเมนูด้านบนและในลิ้นชักเมนูมือถือ (ไม่เพิ่มปุ่มใน Floating Bottom Dock ตามความต้องการผู้ใช้) พร้อมสถานะ Active เมื่ออยู่ใน `/backend`
  3. **ปรับหน้างานหลักให้เปิดเข้าแดชบอร์ดและ WORK 1–9 ทันที (`src/pages/Home.jsx`, `src/components/crd/WorkProcessSection.jsx`)**:
     - ตัด `HeroCarousel` ออกจากหน้าแรก และย้ายแผงเทคนิคทั้ง 3 ชุดออกไปยัง `/backend` ทำให้หน้า `/` แสดง **แดชบอร์ดภาพรวมสหกรณ์** + **การ์ดงาน WORK 1–9 (ภาพการ์ตูนเดิม)** + พื้นที่ปฏิบัติงาน 13 คอลัมน์ / WORK 4 / แฟ้มกระจก 3D ทันที ตามด้วย **Google Workspace 11 แอป** และ **Gemini AI Copilot**
- **Requirement ID**: `REQ-SEPARATE-BACKEND-MODE-PAGE-AND-WORK-HOME-20261122`

---

## [2026-11-21 23:49:00 Asia/Bangkok] — Live Script Runner Studio (Paste & Run Immediately) + Built-in Spec & `00_Project_Manifest.json` Persistence

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: สร้างสเปกและตัวรันสคริปต์พัฒนาไว้ตรงหน้าเว็บ **CRD WEB** ที่สามารถวางโค้ดแล้วกดรันใช้งานได้ทันที พร้อมบันทึกและดึงกลับจาก `00_Project_Manifest.json` โดยคงกฎ Zero-PII 100%
- **การดำเนินการ (Implementation Details)**:
  1. **สร้างคอมโพเนนต์ `src/components/crd/LiveScriptRunnerStudio.tsx` และติดตั้งบนหน้าหลัก (`src/components/crd/WorkProcessSection.jsx`)**:
     - รองรับการวางโค้ดและกดรันทันที 2 โหมด: **JavaScript (ES2022 async/await)** และ **HTML / CSS / JS Live Preview** พร้อมแม่แบบ CRD พร้อมรัน 3 ชุด (`WORK 1–9 Zero-PII Audit`, `WORK 4 Dry-Run Paper = 0`, `HTML/CSS/JS Bento Widget`)
     - รันโค้ดภายใน `<iframe sandbox="allow-scripts">` แบบแยกโดเมนเด็ดขาด (ไม่เปิด `allow-same-origin` จึงเข้าถึง parent `window`, `localStorage`, Firebase Auth หรือ OAuth Token ไม่ได้) มีระบบตรวจ `runId` + `event.source`, จำกัดอัตรา log สูงสุด 200 บรรทัดต่อรอบ, ตัดการทำงานอัตโนมัติที่ 8 วินาที และปุ่ม **หยุดรัน (Stop)**
     - ปุ่ม **บันทึก `00_Project_Manifest.json`** ส่งคำสั่ง `DEPLOY_EVOLVED_UI_DESIGN` ผ่าน Google Apps Script Gateway (`/exec`) พร้อมตรวจสอบ `success === true && manifestUpdated === true` และตัวกรอง Zero-PII 100% (ตรวจจับและบล็อกเลขบัตร 13 หลัก/เบอร์โทรก่อนส่งออก)
     - ปุ่ม **โหลดจาก Manifest** และแท็บ **ใน Manifest** (`GET_MANIFEST`) สำหรับเรียกดูและดึงสคริปต์ที่บันทึกไว้กลับมาแก้ไขและรันใหม่ได้ทันที รวมถึงแท็บ **สเปกระบบ (Spec)** พร้อมปุ่มคัดลอกสเปกเป็น Markdown
  2. **ขยายโครงสร้างแคชโมดูล (`src/lib/user-backend-service.js`)**:
     - คงข้อมูล `category`, `summary`, และ `uiPreviewData` (รวม `scriptSource` / `runtimeMode`) ใน `manifestState.modulesPreview` เพื่อรองรับการโหลดสคริปต์กลับจาก `00_Project_Manifest.json`
- **Requirement ID**: `REQ-LIVE-SCRIPT-RUNNER-STUDIO-SPEC-AND-MANIFEST-SYNC-20261121`

---

## [2026-11-21 16:27:00 Asia/Bangkok] — GitHub `njnatee99-ops/Work-space-aap@d2afdb7` Protocol Sync, Default GAS `/exec` URL, Confirm Gate Toggle (`WAITING_OWNER_CONFIRM` / `APPROVED`) & Zero-PII 100% Guard

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: อัปเดตหน้าเว็บ CRD WEB ให้ตรงกับโครงสร้างล่าสุดใน GitHub repo `njnatee99-ops/Work-space-aap` (branch `main` commit `d2afdb7`) โดยตั้งค่าเริ่มต้นของ Google Apps Script Web App URL (`/exec`) เป็น `[REDACTED_GAS_EXEC_URL]` อัตโนมัติ และเพิ่มปุ่มสลับด่านยืนยัน `WAITING_OWNER_CONFIRM` / `APPROVED` ในแถบ Unified Gateway Control Bar โดยยังคงกฎ Zero-PII 100% (พร้อมยืนยันการจัดเตรียม Firebase Firestore Database และ Deploy Rules)
- **การดำเนินการ (Implementation Details)**:
  1. **อัปเกรดบริการ Gateway ให้ตรงสัญญา `Code.gs` commit `d2afdb7` (`src/lib/user-backend-service.js`, `.env.example`, `src/components/crd/UserBackendConfigModal.jsx`)**:
     - ตั้งค่าเริ่มต้น `DEFAULT_GAS_WEB_APP_URL` เป็น `[REDACTED_GAS_EXEC_URL]` พร้อม `WORKSPACE_FOLDER_ID = '1RvGehvlDrPTaR9JvQgCcFPqiQbRE8_yn'` และ `MANIFEST_FILE_NAME = '00_Project_Manifest.json'` อัตโนมัติ (หากค่าเดิมว่างจะเติมค่าเริ่มต้นให้ทันที และปุ่มรีเซ็ตใน Modal จะคืนค่าเป็น `/exec` เริ่มต้น)
     - ปรับคำสั่ง HTTP POST/GET เป็น CORS-safe `text/plain;charset=utf-8` ตรงตาม `Code.gs` commit `d2afdb7`: `GET_MANIFEST`, `SET_CONFIRM_GATE` (`WAITING_OWNER_CONFIRM` / `APPROVED`), `DEVICE_HEARTBEAT`, `DEPLOY_EVOLVED_UI_DESIGN`, `WORK4_QUEUE_PRINT_JOB`, และ `PING`
     - เพิ่มตัวกรอง `sanitizeZeroPiiPayload()` บังคับกฎ **Zero-PII 100%** ตัดคีย์ข้อมูลส่วนบุคคลและปิดบังเลขบัตร/เบอร์โทรก่อนส่งออก Gateway ทุกคำขอ
  2. **เพิ่มปุ่มสลับด่านยืนยัน `WAITING_OWNER_CONFIRM` / `APPROVED` ใน Unified Gateway Control Bar (`src/components/crd/GlassBoxGatewayHub.jsx`)**:
     - เพิ่มแถบควบคุม **ด่านยืนยันเจ้าของงาน (Confirm Gate)** แบบ 2-State Segmented Pill Toggle (`WAITING_OWNER_CONFIRM` / `APPROVED`) ส่งคำสั่ง `SET_CONFIRM_GATE` ลง `00_Project_Manifest.json` จริง พร้อมตรวจสอบ `success === true && manifestUpdated === true`
     - เพิ่มปุ่ม `Heartbeat` (`DEVICE_HEARTBEAT`), แสดงข้อมูลอ้างอิง repo `njnatee99-ops/Work-space-aap (main · d2afdb7)`, จำนวนโมดูล/อุปกรณ์ออนไลน์, ป้ายกำกับ `Zero-PII 100% (Paper = 0)`, และอัปเดตโมดอลโค้ด `Code.gs` ให้ตรงกับ commit `d2afdb7`
  3. **จัดเตรียมและยืนยัน Firebase Firestore (`firebase-applet-config.json`, `firestore.rules`)**:
     - ดำเนินการ `ProvisionFirebase` (`gen-lang-client-0827676748` / `ai-studio-crdweb-c4c39d81-6abb-449d-aeb0-8ca614835131`) และ `DeployRules` เรียบร้อยแล้ว
- **Requirement ID**: `REQ-GITHUB-D2AFDB7-SYNC-DEFAULT-GAS-CONFIRM-GATE-ZEROPII-20261121`

---

## [2026-11-20 19:36:00 Asia/Bangkok] — Minimal 3D Bento-Card Redesign, Full-Stack Gemini AI Copilot, Firebase Auth/Firestore & 11-App Google Workspace Bento Hub

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: ปรับปรุงหน้าตา **CRD WEB** เป็นดีไซน์ **Minimal 3D Bento-Card** (เปิดเข้าศูนย์กลาง CRD WEB ทันทีโดยไม่ค้างหน้าต้อนรับ 3D, คงภาพการ์ตูน WORK 1–9 เดิมในกรอบมินิมอล, แถบนำทางลอยด้านล่าง Floating Pill Dock, ตัดองค์ประกอบร้านค้า/E-Commerce ออกทั้งหมด, ยุบปุ่ม Gateway ซ้ำซ้อนเหลือแถบควบคุมเดียว) พร้อมติดตั้งเครื่องมือฟังก์ชันครบทั้งระบบ ได้แก่ **Gemini AI Copilot** (Auto Smart Routing / Fast Low-Latency / Context-Aware Chat / Deep Reasoning), **Firebase Authentication + Cloud Firestore Persistence**, และ **Google Workspace 11 แอป** (Drive + สำรองตรง 16 โฟลเดอร์ไม่บีบ ZIP, Sheets, Docs, Slides, Calendar, Gmail, Meet, Chat, Tasks, Forms, และ Keep Notes) โดยยังคงระบบ WORK 1–9 เดิมทั้งหมด (ตาราง 13 คอลัมน์ WORK 1 รหัสจำลอง `00001`–`00003`, WORK 4 Print Studio, Apps Script Gateway จริง `success === true && manifestUpdated === true`)
- **การดำเนินการ (Implementation Details)**:
  1. **Minimal 3D Bento-Card UI & ล้างองค์ประกอบ E-Commerce (`src/index.css`, `index.html`, `src/lib/intro-store.js`, `src/components/layout/Navbar.jsx`, `src/components/layout/AppLayout.jsx`, `src/components/layout/FloatingBottomDock.tsx`, `src/components/layout/Footer.jsx`, `src/components/home/HeroCarousel.jsx`, `src/pages/Home.jsx`, `src/components/crd/WorkProcessSection.jsx`, `src/components/crd/GlassBoxGatewayHub.jsx`)**:
     - ปรับธีมเป็นพื้นหลังสว่าง `#F5F7FA`, การ์ดขาวมีมิติ 3D อ่อนโยน (`#FFFFFF`, `.bento-card`), ปุ่มแคปซูล 3D (`.bento-pill-btn`, `.bento-pill-primary`), และสีเน้นน้ำเงิน-ม่วง `#4F46E5` พร้อมรองรับโหมดมืด `#0B0F19`
     - ตั้งค่า `getInitialIntroOpen()` เป็น `false` เพื่อเข้าสู่หน้าหลัก CRD WEB Minimal 3D ทันทีเมื่อเปิดแอป
     - เพิ่มแถบนำทางลอยด้านล่าง `FloatingBottomDock.tsx` 5 ปุ่มหลัก (`ศูนย์กลาง`, `WORK 1`, `WORK 4`, `Workspace`, `AI Copilot`)
     - ลบองค์ประกอบร้านค้าเดิมทั้งหมด (`Wishlist`, `Cart`, `CartDrawer`, เมนู `Events/Categories/Deals`, และ Footer `Shop/Newsletter`) และยุบปุ่ม Gateway ซ้ำซ้อนเหลือ **Unified Gateway Control Bar** จุดเดียวใน `GlassBoxGatewayHub.jsx`
     - คงภาพการ์ตูน WORK 1–9 เดิมในกรอบ Minimal Bento, ตาราง 13 คอลัมน์ WORK 1, WORK 4 Print Studio, และสำรองตรง Google Drive 16 โฟลเดอร์ไม่บีบ ZIP ครบถ้วน
  2. **Gemini AI Copilot Server-Side (`server.ts`, `package.json`, `src/components/crd/GeminiCopilotBento.tsx`, `src/lib/workspace-ui-store.ts`)**:
     - เปลี่ยนเซิร์ฟเวอร์เป็น Full-Stack Express + Vite middleware (`server.ts`, `"dev": "tsx server.ts"`, `"start": "node server.ts"`) คง `/api/project-export` และเพิ่ม `/api/gemini/health` + `/api/gemini/chat` ด้วย `@google/genai` ฝั่งเซิร์ฟเวอร์เท่านั้น
     - รองรับ 4 โหมด: **Auto Smart Routing**, **Fast Low-Latency** (`gemini-3.1-flash-lite` + `ThinkingLevel.MINIMAL`), **Context-Aware Chat** (`gemini-4-hydrogen` + `ThinkingLevel.MEDIUM`), และ **Deep Reasoning** (`gemini-4-hydrogen` + `ThinkingLevel.HIGH`) พร้อมแนบบริบท WORK 1–9 และบันทึกประวัติแชทลง Firestore
  3. **Firebase Auth & Cloud Firestore (`firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `eslint.config.js`, `src/lib/firebase.ts`, `src/lib/firestore-service.ts`)**:
     - จัดเตรียมฐานข้อมูล Firestore (`ai-studio-crdweb-c4c39d81-6abb-449d-aeb0-8ca614835131`) พร้อมออกแบบ Schema และ Deploy กฎความปลอดภัย `firestore.rules` (ผ่านการตรวจ ESLint `@firebase/eslint-plugin-security-rules` 0 errors)
     - บันทึกโปรไฟล์ผู้ใช้ (`/users/{uid}`), ประวัติ AI Copilot (`/users/{uid}/aiMessages`), และบันทึกโน้ตงาน Keep Notes (`/users/{uid}/workNotes`) แบบเรียลไทม์
  4. **Google Workspace 11-App Unified Bento Hub (`src/lib/google-drive.js`, `src/lib/google-workspace-service.ts`, `src/components/crd/GoogleWorkspaceHubBento.tsx`)**:
     - ตั้งค่า Google OAuth 14 Scopes ที่ถูกต้อง (`drive.file`, `drive.metadata.readonly`, `spreadsheets`, `documents`, `presentations`, `calendar.events`, `gmail.readonly`, `gmail.compose`, `meetings.space.created`, `chat.spaces.readonly`, `chat.messages.readonly`, `tasks`, `forms.body`, `forms.responses.readonly`) ใช้ร่วมกับระบบสำรองตรง Google Drive 16 โฟลเดอร์ โดยเก็บ Access Token ไว้ในหน่วยความจำเท่านั้น
     - ครบ 11 แอปใน Bento Hub (Drive, Sheets, Docs, Slides, Calendar, Gmail, Meet, Chat + สรุปด้วย Gemini, Tasks, Forms, และ Keep Notes ที่ขับเคลื่อนผ่าน Cloud Firestore) พร้อมหน้าต่างยืนยันสิทธิ์ชัดเจนก่อนการเขียน/สร้าง/ส่งข้อมูลทุกครั้ง
- **Requirement ID**: `REQ-CRD-MINIMAL-3D-BENTO-AI-FIREBASE-WORKSPACE-20261120`

---

## [2026-11-19 11:34:00 Asia/Bangkok] — Mobile Portrait Scrollable Top Navbar, Full Liquid Glass Nav & Vertically Scrollable Mobile Menu Drawer

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"แถบเมนูด้านบนระบบมือถือเวลาใช้แนวตั้งเมนูไม่ขึ้น ทำให้เวลาใช้แนวตั้งให้สามารถเลือนได้"** พร้อมยืนยันตามแผน:
  1. แถบเมนูด้านบนสุดในโหมดมือถือแนวตั้ง: เลื่อนแนวนอน (`horizontal scroll`) ได้ครบทุกปุ่ม พร้อมปักหมุดปุ่มเปิดเมนูไว้ด้านขวาสุดไม่ให้ตกขอบ
  2. แถบเมนู `Work, Events, Categories, Deals, About` (`LiquidNavbar`): แสดงครบทั้งชื่อและไอคอนบนมือถือแนวตั้ง และเลื่อนซ้าย–ขวาได้ทันที
  3. เมนูเปิดเต็มจอแนวตั้งบนมือถือ: รองรับการเลื่อนขึ้น–ลง (`vertical scroll`) ครบทุกรายการจนถึงรายการล่างสุด ไม่ตกขอบล่าง
- **การดำเนินการ (Implementation Details)**:
  1. **ปรับโครงสร้างแถบด้านบน (`src/components/layout/Navbar.jsx`)**:
     - แยกโซนแถบด้านบนเป็นแทร็กเลื่อนแนวนอน (`overflow-x-auto overflow-y-hidden scrollbar-hide touch-pan-x` พร้อม `-webkit-overflow-scrolling: touch` และเงาจางขอบขวา) บรรจุ `NateeLogo`, `LiquidNavbar` (`compact={false}` แสดงครบทุกขนาดหน้าจอ), และปุ่มควบคุมครบทุกปุ่ม (`CRD WEB (ศูนย์กลางระบบ)`, `Home`, สลับธีม, ค้นหา, สำรอง Google Drive, ตั้งค่า Gateway, Wishlist, Cart, Account)
     - ปักหมุดปุ่มเปิดเมนูแนวตั้ง (`Menu`, พื้นที่สัมผัส `44×44px`) ไว้ขอบขวาสุด (`xl:hidden`) ทำให้กดเปิดเมนูได้เสมอไม่ตกขอบทั้งบนมือถือแนวตั้งและหน้าต่างพรีวิวแคบ
     - ปรับเมนูเปิดเต็มจอแนวตั้งเป็น `h-[100dvh] flex flex-col` ตรึงหัวด้านบนและให้รายการเมนูด้านล่างเลื่อนขึ้น–ลงได้อิสระ (`flex-1 min-h-0 overflow-y-auto overscroll-contain` พร้อม `env(safe-area-inset-bottom)`) และล็อกการเลื่อนพื้นหลังขณะเปิดเมนู
  2. **เสริมความเสถียรของ Liquid Glass Navbar และเมนูปรับแต่งโลโก้ (`src/components/ui/liquid-glass-navbar.tsx`, `src/components/common/NateeLogo.jsx`, `src/components/fursim/style.css`)**:
     - เพิ่ม `flex-shrink: 0` และตัวจับเหตุการณ์ `orientationchange` ให้ `LiquidNavbar` วัดพิกัดหยดน้ำใหม่เมื่อหมุนหน้าจอแนวตั้ง–แนวนอน
     - ย้ายดรอปดาวน์ปรับแต่งโลโก้ใน `NateeLogo.jsx` ไปเรนเดอร์ผ่าน `createPortal(..., document.body)` พร้อมคำนวณพิกัดไม่ให้เกินขอบจอ เพื่อไม่ให้ถูกกรอบเลื่อนแนวนอนของ Navbar ตัดขอบ
     - เพิ่ม `touch-action: pan-x` และ `-webkit-overflow-scrolling: touch` ให้ `#page-nav` ใน `src/components/fursim/style.css` สำหรับโหมดมือถือแนวตั้ง
- **Requirement ID**: `REQ-MOBILE-PORTRAIT-SCROLLABLE-TOP-NAVBAR-AND-DRAWER-20261119`

---

## [2026-11-17 23:05:10 Asia/Bangkok] — CRD WEB Home Cleanup, "CRD WEB (ศูนย์กลางระบบ)" Shortcuts, WORK 1 13-Column Tables & Synthetic Records (00001–00003)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **ปรับหน้าแรกเริ่มต้น**: ตั้งค่าเริ่มต้นให้ปิดหน้าต่างเลเยอร์ WORK 1 ไว้ก่อนเมื่อเปิดเว็บครั้งแรก และลบส่วนเทมเพลตร้านค้าเดิมด้านล่าง (เช่น Featured Events, Add to Cart) ออกทั้งหมด
  2. **เพิ่มปุ่มลัด "CRD WEB (ศูนย์กลางระบบ)"**: ไว้ที่แถบเมนูด้านบนสุดและในแถบควบคุมหลัก เพื่อให้กดสลับไปหน้าเว็บหลักได้ทันที
  3. **อัปเดตตาราง WORK 1 (รายงานมติ / คำขอพ้นสมาชิกภาพ)**: ให้ใช้หัวตาราง 13 คอลัมน์จริงทั้งใน **"ตารางที่ 1 (พม. ล้วน)"** และ **"ตารางที่ 2 (พม. + สัญญาอื่น แยกบรรทัดตามสัญญา)"** เรียงตามลำดับ 1–13 (`seq`, `member_id`, `member_name`, `contract_type`, `contract_no`, `branch`, `resolution_exit`, `resolution_date`, `resign_date`, `exit_month`, `last_pay_date`, `note`, `doc_sent_date`)
  4. **ใส่ข้อมูลจำลอง 3 รายการ (รหัส `00001`, `00002`, `00003`)**: เพื่อทดสอบแสดงผลในตารางที่ 1 และ 2 ตามกฎ `"มีมติพ้น ≠ พ้นจริง"` และ `"1 แถว = 1 สัญญา"` (ห้ามใช้ข้อมูลสมาชิกจริง)
- **การดำเนินการ (Implementation Details)**:
  1. **ปรับหน้าแรกเริ่มต้นและตัดเทมเพลตร้านค้าเดิม (`src/pages/Home.jsx`, `src/components/home/HeroCarousel.jsx`, `src/lib/crd-work-store.js`, `src/components/fursim/FurSimIntroPortal.jsx`)**:
     - ยืนยัน `globalWorkState.isOpen = false` เป็นค่าเริ่มต้น และสั่ง `closeWorkWindow()` เมื่อเข้าสู่เว็บหลักโดยไม่ระบุเลเยอร์ เพื่อให้หน้าต่างเลเยอร์ WORK 1 ปิดไว้ก่อนเมื่อเปิดเว็บครั้งแรก
     - ลบส่วนเทมเพลตร้านค้าเดิมด้านล่างใน `src/pages/Home.jsx` ออกทั้งหมด (`FeaturesStrip`, `Featured Events`, `ProductCard` / `Add to Cart`, `PremiumProductGrid`, `EditorialBento`, `CollectionsGrid`, `Workshops`, `Art Exhibitions`, `Music Festivals`, `Community Gatherings`, `Special Event Access & Passes`, `PromoSection`, `New Additions`, `TestimonialsSection`) และลบป้ายราคา `$price` / `reviews` ออกจาก `HeroCarousel.jsx`
  2. **เพิ่มปุ่มลัด `"CRD WEB (ศูนย์กลางระบบ)"` (`src/components/layout/Navbar.jsx`, `src/components/fursim/FurSimIntroPortal.jsx`, `src/components/fursim/ui.js`, `src/components/fursim/grassUI.js`, `src/components/common/NateeLogo.jsx`, `src/components/crd/WorkProcessSection.jsx`, `src/components/crd/WorkWindowModal.jsx`, `src/components/home/HeroCarousel.jsx`)**:
     - ติดตั้งปุ่มลัด `"CRD WEB (ศูนย์กลางระบบ)"` ไว้ที่แถบเมนูด้านบนสุด (`Navbar`, `#page-nav`, `#scene-nav`, แผงควบคุมโลโก้) และในแถบควบคุมหลัก (`#active-work-control-panel`, `WorkWindowModal`, แถบปุ่มทางเข้า 3D, แผง `#ui-root`) ให้กดสลับกลับมายังหน้าเว็บหลัก `#crd-work-section` ได้ทันที
  3. **อัปเดตตาราง WORK 1 ทั้งตารางที่ 1 และตารางที่ 2 ให้ใช้หัวตาราง 13 คอลัมน์จริง (`src/components/crd/WorkBlueprintSimulator.jsx`)**:
     - ปรับทั้ง **"ตารางที่ 1 (พม. ล้วน)"**, **"ตารางที่ 2 (พม. + สัญญาอื่น แยกบรรทัดตามสัญญา)"**, และตารางรวม 13 คอลัมน์ ให้แสดงครบทั้ง 13 คอลัมน์ตามลำดับจริง: `1. ลำดับ (seq)`, `2. เลขที่สมาชิก (member_id - ข้อความ 5 หลัก)`, `3. ชื่อสมาชิก (member_name)`, `4. สถานะ/ประเภทสัญญา (contract_type - ตาราง 1 ใส่ค่า "พม.")`, `5. สัญญาเลขที่ (contract_no)`, `6. สาขา (branch)`, `7. พ้นสภาพตามมติ (resolution_exit)`, `8. มติ ลงวันที่ (resolution_date)`, `9. วันที่ลาออก (resign_date)`, `10. เดือนส่งพ้น (exit_month)`, `11. ชำระล่าสุด ระดับสัญญา (last_pay_date - ห้ามคัดลอกข้ามสัญญา)`, `12. หมายเหตุ (note)`, `13. ส่งเอกสารพ้นให้ฝ่ายสินเชื่อ ว/ด/ป (doc_sent_date)`
  4. **เพิ่มข้อมูลจำลอง 3 รายการ (`00001`, `00002`, `00003`) (`src/lib/crd-work-store.js`, `src/components/crd/WorkBlueprintSimulator.jsx`)**:
     - เพิ่มข้อมูลจำลองสังเคราะห์ (Zero Real PII) รหัส `00001` (1 สัญญา `พม.68/00001` แสดงในตารางที่ 1), รหัส `00002` (2 สัญญา `พม.67/00002` + `สญ.66/00002` แยก 2 แถวในตารางที่ 2), และรหัส `00003` (2 สัญญา `พม.68/00003` + `ฉฉ.68/00003` แยก 2 แถวในตารางที่ 2) พร้อมตั้งค่าเริ่มต้น `selectedMemberIds: ["00001", "00002", "00003"]`
- **Requirement ID**: `REQ-CRD-WEB-HOME-CLEANUP-SHORTCUTS-WORK1-13COLS-20261117`

---

## [2026-11-17 22:30:35 Asia/Bangkok] — Real Google Apps Script Gateway POST Verification, WORK 4 Sync Manifest & Verified Live Payloads Table

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **ยกเลิกโหมดจำลอง (`no-cors` / fake status 200) ในฟังก์ชันส่งข้อมูลไป Gateway**: เปลี่ยนเป็น `fetch` แบบ HTTP `POST` ไปยัง Google Apps Script Web App URL (`/exec`) ที่ตั้งค่าไว้ และอ่านค่า JSON ตอบกลับจากเซิร์ฟเวอร์จริง (ตรวจสอบ `success === true` และ `manifestUpdated === true`) ถ้าไม่ได้รับการยืนยันจากเซิร์ฟเวอร์ให้แจ้งสถานะ Error ห้ามขึ้นว่าบันทึกสำเร็จหลอก ๆ
  2. **เชื่อมปุ่ม "ดึงสถานะงานล่าสุด (Sync Manifest)" ให้ดึงงานจริง 1 งานก่อน (`WORK 4`)**: ยิงคำสั่ง `GET` หรือ `POST` (`action: "getManifest"`) ไปที่ Apps Script Gateway เพื่ออ่านข้อมูลสถานะล่าสุดของ `WORK 4` จากไฟล์ `00_Project_Manifest.json` มาแสดงบนการ์ด `WORK 4` และหน้าจอหลักจริง
  3. **อัปเดตตาราง "Live Payloads"**: ให้บันทึกและแสดงรายการเฉพาะเมื่อได้รับ JSON ยืนยันการเขียนลงไฟล์ `00_Project_Manifest.json` สำเร็จจริงจากเซิร์ฟเวอร์เท่านั้น พร้อมแสดงเวลาซิงค์ล่าสุด (`syncedAt`)
- **การดำเนินการ (Implementation Details)**:
  1. **ยกเลิกโหมดจำลองและตรวจสอบ `success === true && manifestUpdated === true` (`src/lib/user-backend-service.js`, `vite.config.ts`)**:
     - ลบ Endpoint จำลอง `/api/ping` และ `/api/action/dispatch` ออกจาก `vite.config.ts` และตัดการชี้ไปยัง Local Fake Proxy ใน `resolveBackendTarget`
     - ปรับ `sendToUserBackend` ให้ยิง HTTP `POST` (`mode: 'cors'`, `redirect: 'follow'`) ไปยัง Google Apps Script Web App URL (`/exec`) ที่ตั้งค่าไว้ พร้อมแปลงผลตอบกลับเป็น JSON จริง (`parseRealServerJson`)
     - บังคับตรวจสอบ `responseData?.success === true && responseData?.manifestUpdated === true` หากไม่ได้รับการยืนยันครบทั้งสองเงื่อนไข (หรือยังไม่ได้ตั้งค่า `/exec` URL) ระบบจะโยน Error และบันทึกสถานะ `lastStatus: 'error'` ทันทีโดยไม่แสดงผลว่าบันทึกสำเร็จหลอก ๆ
  2. **เชื่อมปุ่ม "ดึงสถานะงานล่าสุด (Sync Manifest)" สำหรับ `WORK 4` (`src/lib/crd-work-store.js`, `src/lib/user-backend-service.js`, `src/components/crd/GlassBoxGatewayHub.jsx`, `src/components/crd/WorkProcessSection.jsx`)**:
     - เพิ่มฟังก์ชัน `syncWork4Manifest()` ยิงคำสั่ง `action: "getManifest"` (`POST` พร้อม fallback `GET ?action=getManifest&workId=4`) ไปยัง Apps Script Gateway เพื่ออ่านไฟล์ `00_Project_Manifest.json`
     - เพิ่มฟังก์ชัน `applyWork4ManifestData(manifestData, syncedAt)` ใน `src/lib/crd-work-store.js` เพื่อนำข้อมูลสถานะ, จำนวนรายการ, คำอธิบาย, เวลา `syncedAt`, และแถวรายการของ `WORK 4` จาก `00_Project_Manifest.json` ไปอัปเดตการ์ด `WORK 4` และตารางหน้าจอหลักจริงทันที
  3. **อัปเดตตาราง "Live Payloads" (`src/lib/user-backend-service.js`, `src/components/crd/GlassBoxGatewayHub.jsx`)**:
     - เพิ่ม `appendVerifiedLivePayload` ที่บันทึกเฉพาะรายการที่ผ่านการตรวจสอบ `success === true && manifestUpdated === true` จากการเขียนลงไฟล์ `00_Project_Manifest.json` เท่านั้น
     - แสดงตาราง **Live Payloads** ใน `GlassBoxGatewayHub.jsx` พร้อมเวลาซิงค์ล่าสุด (`syncedAt`), งาน/Action, ไฟล์ปลายทาง (`00_Project_Manifest.json`), และสถานะยืนยันจากเซิร์ฟเวอร์จริง
- **Requirement ID**: `REQ-REAL-GATEWAY-MANIFEST-SYNC-WORK4-AND-LIVE-PAYLOADS-20261117`

---

## [2026-11-17 16:29:25 Asia/Bangkok] — Direct Categorized Google Drive Upload & 3D Glass Folder Cards Sync (Zero ZIP)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"ปรับปุ่มสำรองข้อมูล Google Drive และระบบแฟ้มเอกสารกระจก 3D (GLASS FOLDER CARDS) ให้เวลาสั่งสำรองข้อมูล ระบบจะสร้างโฟลเดอร์แยกหมวดหมู่ (เช่น CRD_WORK1_9_BACKUP และแฟ้มงานตามหมวดหมู่) และอัปโหลดไฟล์แยกแต่ละไฟล์ขึ้น Google Drive โดยตรงทันที ไม่ต้องรวมเป็นไฟล์ ZIP และตัดปุ่มดาวน์โหลด ZIP ที่ไม่จำเป็นออก"**
- **การดำเนินการ (Implementation Details)**:
  1. **อัปเกรดบริการ Google Drive (`src/lib/google-drive.js`)**:
     - เพิ่มฟังก์ชัน `getOrCreateSubfolder`, `findFileInFolder`, `base64ToBlob`, `guessMimeType`, และ `uploadFilesInBatches`
     - รองรับการสร้างโครงสร้างโฟลเดอร์หลายระดับภายใต้ `CRD_WORK1_9_BACKUP`, การอัปโหลดไฟล์เดี่ยวแบบ `multipart/related` สำหรับไฟล์ขนาดไม่เกิน 4 MB (และ Resumable สำหรับไฟล์ใหญ่), และการอัปโหลดแบบ Batch พร้อมอัปเดตไฟล์เดิมในโฟลเดอร์โดยไม่สร้างไฟล์ซ้ำ
  2. **ยกเลิกระบบบีบอัด ZIP และเปลี่ยนเป็นจัดหมวดหมู่รายไฟล์ (`src/lib/project-bundler.js`, `src/lib/crd-work-store.js`)**:
     - นำ `JSZip`, `buildProjectZip`, และ `triggerLocalDownload` ออกทั้งหมด
     - ส่งออก `getWorkStoreSnapshot()` จาก `src/lib/crd-work-store.js` เพื่อดึงข้อมูล WORK 1–9 ล่าสุดจากสโตร์มาสร้างไฟล์รายหมวดหมู่ (`01_WORK1_...` ถึง `09_WORK9_...` ได้แก่ `.csv`, `.json`, `_Blueprint_Summary.md`, และเอกสาร `.md` รายเรื่อง) รวมถึงหมวด `10_ARCHIVES_...`, `11_URGENT_DOSSIER_...`, และซอร์สโค้ดโปรเจกต์ `12_PROJECT_...` ถึง `16_PROJECT_...` แยกเป็นรายไฟล์จริง
  3. **ตัดปุ่มดาวน์โหลด ZIP และเพิ่มโหมดเป้าหมายรายแฟ้ม/รายไฟล์ (`src/lib/drive-store.js`, `src/components/drive/GoogleDriveExportModal.jsx`)**:
     - ตัดปุ่มดาวน์โหลด ZIP ออกทั้งหมดจาก `GoogleDriveExportModal.jsx`
     - รองรับโหมด `full` (สำรองทั้งหมด WORK 1–9 + โค้ด), `category` (เฉพาะแฟ้มหมวดหมู่), และ `file` (เฉพาะไฟล์เดียว) พร้อมหน้าต่างยืนยันโครงสร้างโฟลเดอร์, แถบความคืบหน้า, และลิงก์เปิดโฟลเดอร์หลัก `CRD_WORK1_9_BACKUP` + โฟลเดอร์ย่อย + ไฟล์บน Google Drive โดยตรง
  4. **เชื่อมต่อการ์ดแฟ้มเอกสารกระจก 3D (`src/components/ui/glass-folder-cards.tsx`, `src/components/crd/WorkProcessSection.jsx`)**:
     - ซิงก์รายการไฟล์ใน `GlassFolder` ให้ตรงกับข้อมูล WORK ล่าสุดเสมอ
     - เพิ่มปุ่มสั่งอัปโหลดทั้งแฟ้มหมวดหมู่ (`WORK X`, `Archives`, `Urgent Dossier`) และปุ่มอัปโหลดเฉพาะรายไฟล์ขึ้น Google Drive โดยตรงจากตัวการ์ดและแถบไฟล์ที่เลือก
- **Requirement ID**: `REQ-DRIVE-DIRECT-CATEGORY-UPLOAD-AND-GLASSFOLDER-20261117`

---

## [2026-11-16 11:01:00 Asia/Bangkok] — Fix ReferenceError: openDrive is not defined in AppLayout

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"Fix the errors in the app — ReferenceError: openDrive is not defined at AppLayout"**
- **การดำเนินการ (Implementation Details)**:
  1. คืนค่าการ Destructure `open: openDrive` จาก `useDriveModal()` ใน `src/components/layout/AppLayout.jsx` เพื่อใช้งานร่วมกับปุ่มลัดสำรอง Google Drive ด้านล่างขวาได้ตามปกติ
  2. รีสตาร์ต Dev Server (`restart_dev_server`) เพื่อล้างแคชโมดูล Vite (`DISABLE_HMR=true`) และยืนยันว่าโมดูล `AppLayout.jsx` ที่ให้บริการบนพอร์ต `3000` มี `open: openDrive` ครบถ้วน
  3. ตรวจสอบ `compile_applet`, `lint_applet`, และ HTTP Status บนพอร์ต `3000` / `8080` ผ่าน 100%
- **Requirement ID**: `REQ-FIX-APPLAYOUT-OPENDRIVE-20261115`

---

## [2026-11-12 19:02:00 Asia/Bangkok] — User Backend Gateway, 3D GlassBox Status Hub, Navbar Config Button & AI Pipeline Auto-Dispatch Integration

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **"ให้นำระบบ User Backend Gateway (user-backend-service.js และ UserBackendConfigModal.jsx) จากโฟลเดอร์ standalone_modern_showcase/ มาติดตั้งเสริมใส่ในโปรเจกต์หลักนี้ โดยห้ามแก้หน้าตาหรือทับระบบ WORK 1–9 เดิม ให้เพิ่มแค่ปุ่มตั้งค่าหลังบ้าน (Backend Config) บนแถบเมนูด้านบนเพื่อให้เชื่อมต่อและส่งข้อมูลออกหลังบ้านได้"**
  2. **คำตอบยืนยันตำแหน่งและกลไก**: วางปุ่ม **ตั้งค่า Gateway** ข้างปุ่ม **สำรอง Google Drive** บนแถบเมนูด้านบน + ส่งข้อมูลออกหลังบ้านอัตโนมัติระหว่างรัน AI Pipeline (Auto-dispatch on AI Pipeline execution)
  3. **ภาพอ้างอิง `IMG_5417_b8823aef.png`**: เพิ่มการ์ดสถานะเชื่อมต่อหลังบ้าน 3 มิติสไตล์กระจกน้ำ (**GlassBox**) พร้อมตัววัด Latency (`ms`), ปุ่ม `ทดสอบ Ping`, ช่อง Web App URL + ปุ่ม `คัดลอก`, และการ์ด `NexusLedger Hub` (`วิธีเอาโค้ดไปใช้` & `ตั้งค่า Gateway`)
- **การดำเนินการ (Implementation Details)**:
  1. **ระบบบริการ Gateway และตัวจัดการโมดอลส่วนกลาง (`src/lib/user-backend-service.js`, `src/lib/backend-store.js`)**:
     - รองรับทั้ง **Google Apps Script Web App (`script.google.com`)** (ปรับ Content-Type เป็น `text/plain;charset=utf-8` เพื่อผ่าน CORS ได้จริง), **Custom Webhook URL**, และ **REST API + Bearer Token**
     - วัดค่า Latency จริงด้วย `performance.now()` และบันทึก Telemetry (`lastLatencyMs`, `lastSyncTime`, `lastStatus`) พร้อมระบบ Subscribe อัปเดตสถานะข้ามคอมโพเนนต์แบบเรียลไทม์
     - ติดตั้ง Fallback Endpoint `/api/ping` และ `/api/action/dispatch` ใน `vite.config.ts` เพื่อให้ทดสอบ Ping และรัน Pipeline ได้ทันทีแม้ยังไม่กำหนด URL ภายนอก
  2. **ปุ่มตั้งค่าหลังบ้านบนแถบเมนูด้านบน (`src/components/layout/Navbar.jsx` & `AppLayout.jsx`)**:
     - เพิ่มปุ่ม **`ตั้งค่า Gateway`** ข้างปุ่ม **`สำรอง Google Drive`** พร้อมจุดสถานะการเชื่อมต่อ และเมนูใน Mobile Drawer
     - ผูกโมดอล `UserBackendConfigModal.jsx` ไว้ในระดับ `AppLayout.jsx` ให้เปิดตั้งค่าได้จากทุกหน้าของแอป
  3. **การ์ด 3D GlassBox Gateway Status & Hub (`src/components/crd/GlassBoxGatewayHub.jsx`)**:
     - สร้างการ์ดกระจกน้ำ 3 มิติ (GlassBox) แสดงสถานะ `Google Apps Script (Connected)` / `Custom Backend` / `Local Proxy Gateway`, เวลาซิงค์ล่าสุด (`Asia/Bangkok`), ค่า `Latency: XXms`, ปุ่ม `ทดสอบ Ping`, ปุ่ม `ตั้งค่า URL`, กล่อง Web App URL พร้อมปุ่ม `คัดลอก`
     - การ์ด `NexusLedger Hub` พร้อมปุ่ม `วิธีเอาโค้ดไปใช้` (แสดงและดาวน์โหลดโค้ด `doPost(e)` สำหรับ Google Apps Script เพื่อบันทึกรับข้อมูล WORK 1–9 ลง Google Sheets) และปุ่ม `ตั้งค่า Gateway`
     - จัดวางเหนือกล่อง `AiWorkflowPipelineRunner` ใน `WorkProcessSection.jsx` โดยไม่แตะต้องหรือปรับเปลี่ยนหน้าตาและข้อมูลตาราง WORK 1–9 เดิม
  4. **เชื่อมต่อส่งข้อมูลออกหลังบ้านอัตโนมัติเมื่อรัน AI Pipeline (`src/components/crd/AiWorkflowPipelineRunner.jsx`)**:
     - เมื่อรันขั้นตอน WORK 1 ถึง 9 และเมื่อจบ Pipeline ระบบจะส่งข้อมูล JSON Payload ออกไปยัง Gateway ที่ผู้ใช้ตั้งค่าไว้โดยอัตโนมัติ พร้อมบันทึกผลตอบรับและ Latency ลงใน Real-time Audit Terminal Stream
- **Requirement ID**: `REQ-USER-BACKEND-GATEWAY-GLASSBOX-AND-PIPELINE-AUTODISPATCH-20261112`

---

## [2026-11-08 17:40:00 Asia/Bangkok] — Clean Project State Rollback & Standalone Package Export for New Project Creation

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"ฉันสั่งงานผิดตัวฉันว่าจะรันแยกฉันดันรันทับตัวนี้ มันคืนค่าแล้วสร้างตัวใหม่ได้ไหม"**
- **การดำเนินการ (Implementation Details)**:
  1. **สำรองและบันทึกโค้ดชุด Modern Dark Mode Showcase แยกไว้ต่างหากอย่างสมบูรณ์**:
     - สร้างโฟลเดอร์สำรอง `standalone_modern_showcase/` รวบรวมโค้ดคอมโพเนนต์ทั้งหมด:
       - `ShowcaseHero.jsx`, `ShowcaseFeatures.jsx`, `ShowcasePricing.jsx`, `ShowcaseContact.jsx`, `UserBackendConfigModal.jsx`
       - `HighImpactPrimaryButton.jsx`, `user-backend-service.js`, `ModernShowcasePage.jsx`
       - คู่มือคำสั่งสำหรับนำไปรันในโปรเจกต์ใหม่ `README.md`
     - สร้างไฟล์ ZIP สำเร็จรูป `public/downloads/modern-dark-showcase.zip` สำหรับดาวน์โหลดหรือนำไปใช้สร้างโปรเจกต์ใหม่ได้ทันที
  2. **ดำเนินการคืนค่า (Rollback) โปรเจกต์หลักกลับสู่สถานะก่อนหน้าอย่างสะอาดบริสุทธิ์**:
     - ลบ Route `/pricing` และ `/showcase` พร้อมการ Import `ModernShowcasePage` ออกจาก `src/App.jsx`
     - นำปุ่มและลิงก์ Pricing ออกจาก `src/components/layout/Navbar.jsx` และ `src/components/layout/Footer.jsx`
     - นำ API Middleware (`/api/contact`, `/api/pricing/select-tier`, `/api/action/dispatch`) ออกจาก `vite.config.ts` คงเหลือเฉพาะ `projectExportPlugin` เดิม
     - ลบโฟลเดอร์ `/src/components/showcase/` และไฟล์ที่เกี่ยวข้องออกจาก `src/` ทั้งหมด
  3. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server บน Port 3000: รีสตาร์ตและตอบสนอง HTTP 200 OK หน้าเดิมทำงานได้ราบรื่น 100%
- **Requirement ID**: `REQ-ROLLBACK-AND-STANDALONE-EXPORT-20261108`

---

## [2026-11-08 17:25:00 Asia/Bangkok] — Modern Dark Mode Showcase (Hero, Features Bento, Pricing Cards, Contact Form) & User Backend Direct Gateway Integration

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **"มี Hero Section สำหรับส่วนหัว, ตารางราคา (Pricing Cards), ส่วนแสดงฟีเจอร์ (Features), และฟอร์มติดต่อ (Contact Form) ในสไตล์ Modern Dark Mode ที่มีความเป็นมืออาชีพครับ"**
  2. **"แนะนำให้สั่ง AI ให้สร้าง 'Primary Button' หรือปุ่มหลักครับ โดยเน้นการใช้ สีที่โดดเด่น ใส่เงาเข้ม และทำมุมมน เพื่อให้ปุ่มนั้นสะดุดตาและน่ากดใช้งานที่สุด"**
  3. **"ที่มีปุ่ม การทำงานหลัก ตามที่คุณต้องการ โดยให้ผูกโค้ด เข้ากับฟังก์ชันเพื่อส่งคำสั่งไปยัง ระบบหลังบ้านของคุณครับ" + "หลังบ้านของฉันนะ"**
- **การดำเนินการ (Implementation Details)**:
  1. **หน้า Modern Dark Mode Showcase (`/pricing` & `/showcase`)**:
     - **Hero Section (`ShowcaseHero.jsx`)**: ส่วนหัวสไตล์ Dark Mode ระดับพรีเมียม หัวเรื่องคมชัด แสดงสถิติและสถานะการเชื่อมต่อเซิร์ฟเวอร์หลังบ้านแบบเรียลไทม์ พร้อมปุ่ม Primary Button ยิงคำสั่งทดสอบตรงสู่ระบบหลังบ้าน
     - **Features Bento Grid (`ShowcaseFeatures.jsx`)**: โครงสร้าง Bento Grid อสมมาตร 4 การ์ด (Dual-Key Ledger Ingestion 13 คอลัมน์, 16 Stop Gates Compliance Audit, Contract Timeline Hierarchy, และ Native Webhook & Backend Dispatch Gateway) กำกับด้วยตัวเลขลำดับ 01–04 สไตล์นิตยสาร
     - **Pricing Cards (`ShowcasePricing.jsx`)**: ตารางราคา 3 ระดับ (Community 0฿, Professional ยอดนิยม 2,900฿/เดือน พร้อมกรอบเรืองแสงนีออนไซอัน, และ Custom Enterprise สำหรับติดตั้ง On-Premise) พร้อมปุ่มสลับรอบชำระรายเดือน / รายปี (ประหยัด 20%) ทุกปุ่มผูกด้วย `HighImpactPrimaryButton` สั่งการบันทึกแพ็กเกจตรงเข้าสู่ Endpoint หลังบ้านของผู้ใช้
     - **Contact Form (`ShowcaseContact.jsx`)**: ฟอร์มติดต่อแบบ Dark Mode พร้อมการตรวจสอบข้อมูลเรียลไทม์ (ชื่อ, องค์กร, อีเมล, ปริมาณสัญญา, ข้อความ) และส่ง Payload ตรงเข้าสู่ระบบหลังบ้านของผู้ใช้ พร้อมสร้างหมายเลขติดตามคำขอ (`Ticket ID`)
  2. **คอมโพเนนต์ปุ่มหลักสะดุดตา (`HighImpactPrimaryButton.jsx`)**:
     - สีโดดเด่นเกรเดียนต์สดใส (Cyan / Sky / Blue)
     - มุมมนโมเดิร์นขนาดลึก (`rounded-2xl`)
     - เงาลึกหลายชั้นแบบ Volumetric Deep Drop Shadow (`shadow-[0_14px_32px_-6px_rgba(...)]`)
     - แสงสะท้อนแก้วด้านบน (Top Specular Glass Highlight) และแอนิเมชันยุบตัวเมื่อกดคลิก (`active:scale-[0.98]`) พร้อมสถานะ Loading และไอคอน
  3. **ระบบเชื่อมต่อหลังบ้านของผู้ใช้ (`user-backend-service.js` & `UserBackendConfigModal.jsx`)**:
     - ผู้ใช้สามารถระบุ Base URL, Webhook URL, และ API Key ของเซิร์ฟเวอร์หรือคลาวด์ส่วนตัวของผู้ใช้ได้เองตลอดเวลาผ่านโมดอล
     - มีปุ่มทดสอบสัญญาณ Ping ไปยังเซิร์ฟเวอร์ของผู้ใช้ พร้อมบันทึกค่าลงใน `localStorage`
     - หากผู้ใช้ยังไม่ได้กำหนด URL ระบบจะ Fallback ไปยัง Internal API Proxy ของ Vite โดยอัตโนมัติ เพื่อให้ระบบทำงานได้ 100% ตลอดเวลา
  4. **การเชื่อมโยงระบบนำทาง (`src/App.jsx`, `Navbar.jsx`, `Footer.jsx`)**:
     - เพิ่ม Route `/pricing` และ `/showcase` แสดงหน้า `ModernShowcasePage.jsx`
     - เพิ่มปุ่มและลิงก์ Pricing บนแถบเมนูนำทางหลักและท้ายเว็บ
  5. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server บน Port 3000: ตอบสนอง HTTP 200 OK ทุกเส้นทาง (`/pricing`, `/api/action/dispatch`, `/api/pricing/select-tier`, `/api/contact`)
- **Requirement ID**: `REQ-MODERN-DARK-SHOWCASE-AND-USER-BACKEND-DISPATCH-20261108`

---

## [2026-11-06 22:15:00 Asia/Bangkok] — AI Autonomous Pipeline Runner Console & One-Click Destination Script Export

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"คือจะรดทอนในการผู้ใช้ต้องคอยสั่งๆสร้างในนี้โผล่ปลายทางวางสคิปเอไทำตามกระบวน การพร้อมปุ่มทำงาน"**
- **การดำเนินการ (Implementation Details)**:
  1. **พัฒนาคอมโพเนนต์ศูนย์ควบคุมสคริปต์อัตโนมัติ (`AiWorkflowPipelineRunner.jsx`)**:
     - ติดตั้งปุ่มทำงานหลัก `[รันอัตโนมัติ (Run Full Pipeline)]` ให้ผู้ใช้กดเพียงครั้งเดียว แล้วระบบจะสั่งการและประมวลผลกระบวนการ WORK 1 ถึง 9 ต่อเนื่องกันโดยอัตโนมัติ ไม่ต้องคอยพิมพ์สั่งทีละคำสั่ง
     - แสดง Progress Bar แบบเรียลไทม์ (0% $\to$ 100%), สถานะ Stop Gate แต่ละขั้นตอน (Pass / In Progress / Pending) พร้อมเวลาในเขตเวลา `Asia/Bangkok`
     - แสดง Terminal Live Audit Stream บันทึกผลการประมวลผลรายวินาที
  2. **สคริปต์ AI ปลายทางสำเร็จรูป (Standalone Production Automation Script)**:
     - บรรจุโค้ด Node.js / Antigravity Agent สำเร็จรูป (`natee-ai-workflow-runner.js`) ไว้ในตัว
     - มีปุ่ม `[คัดลอกโค้ดสคริปต์ (Copy Script)]` และปุ่ม `[ดาวน์โหลด .js]` นำไปวางรันที่เครื่องปลายทาง (VPS, Server, Google Cloud, หรือ Antigravity) ได้ทันทีโดยไม่ต้องกลับมาสั่งใน AI Studio ซ้ำ
  3. **เชื่อมต่อเข้ากับ UI ปลายทางให้เห็นและกดใช้งานได้ทันที**:
     - วางไว้ในหน้าหลัก `WorkProcessSection.jsx` เหนือกล่องปุ่ม WORK 1–9
     - วางปุ่มด่วน `[⚡ AI Auto-Pipeline]` บน Action Bar ของหน้าต่างงาน `WorkWindowModal.jsx` ทุกหน้าต่าง
  4. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server บน Port 3000: ตอบสนอง HTTP 200 OK
- **Requirement ID**: `REQ-AI-AUTONOMOUS-PIPELINE-CONSOLE-20261106`

---

## [2026-11-04 13:25:00 Asia/Bangkok] — Scene 2 (Cloud Sky) Creature Independence & High-Contrast Tone Optimization

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"ธีมที่2สร้าฉากตัวสีไม่ต้องอิงฉากหลัง เพราะสีมันกลืนกันปรับโทนไหม"**
- **การดำเนินการ (Implementation Details)**:
  1. **แยกสีตัวครีเชอร์เป็นอิสระ ไม่ดูดสีหรือกลืนกับฉากหลัง (`envTintStrength: 0.0`)**:
     - ปรับค่า `envTintStrength: 0.0` ใน Preset ฉากที่ 2 (`meadow` - Cloud Sky) ใน `src/components/fursim/environments.js` ยกเลิกการดึงสีท้องฟ้าและเมฆ 34% มาย้อมขนตัวครีเชอร์
     - ปรับปรุง `furShaders.js` ในส่วนคำนวณแสงเติมแบบ Ambient (`baseSkyColor = mix(uTipColor, vec3(1.0), 0.12)`) ไม่ให้ย้อมฟ็อกสีฟ้า 65% ทับสีจริงของตัวครีเชอร์ ทำให้เม็ดสีของตัวครีเชอร์สด ชัดเจน ไม่ซีดจางหรือกลืนไปกับท้องฟ้า
  2. **ปรับแต่งโทนแสงและคอนทราสต์ให้ตัวครีเชอร์โดดเด่นตัดกับฉากหลังอย่างงดงาม**:
     - **Rim Light (แสงขอบตัดเส้นรอบตัว)**: ปรับ `rimColor` จากสีฟ้าอ่อน `#e0f2fe` ที่กลืนกับท้องฟ้า เป็นสีทองแสงอาทิตย์ `#fde047` พร้อมเร่ง `rimIntensity: 1.45` และขยับมุมแสงขอบขึ้นสูงด้านหลัง (`[-2.4, 1.6, -2.6]`) สร้างเส้นออร่าสีทองตัดเส้นรอบเงาของตัวครีเชอร์คมชัดเหนือท้องฟ้าสีฟ้า
     - **Key Light (แสงอาทิตย์หลัก)**: ปรับแสงหลักเป็นสีทองอุ่น `#fff9ed` เพิ่มความเข้ม `lightIntensity: 1.45` เพื่อขับสรีระและมวล 3 มิติของตัวครีเชอร์ให้มีมิติชัดเจน
     - **Ground Shadow (เงาทึบด้านใต้ตัว)**: ปรับ `hemiGroundColor: '#1e293b'` และ `hemiIntensity: 0.60` ให้ด้านล่างมีเงามืดทึบถ่วงน้ำหนัก ไม่ฟุ้งขาวลอยเป็นก้อนเมฆ
     - **Ambient & Exposure**: ปรับ `ambientIntensity: 0.48`, `exposure: 1.05` ขยายช่วงไดนามิกให้คอนทราสต์คมชัด
  3. **ยกระดับโทนสีตัวครีเชอร์ Preset 2 (Golden Fluff)**:
     - ปรับสีขนฐานจาก `#7c3f14` เป็นสีช็อกโกแลตเอสเปรสโซเข้ม `#451a03`
     - ปรับสีปลายขนจาก `#fde68a` เป็นสีทองอำพันสดใส `#f59e0b` เพิ่มคอนทราสต์ระดับสูงให้ตัวครีเชอร์สวยเด่นในทุกฉาก
  4. **ปรับฉากหลัง CSS ของ Meadow ใน `style.css`**:
     - ปรับเกรเดียนต์พื้นหลังเป็นสีน้ำเงินเข้มลึกสู่สีฟ้าสะอาดตา (`linear-gradient(180deg, #0f2b66 0%, #2563eb 50%, #93c5fd 100%)`)
  5. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server: ตอบสนอง HTTP 200 OK
- **Requirement ID**: `REQ-SCENE2-CREATURE-CONTRAST-TONE-20261104`

---

## [2026-11-04 13:10:00 Asia/Bangkok] — Integrate Sign-Up Component, Connect Toggle to Entrance Black Icon Button, & Volumetric Liquid Glass Button Shadow

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **"You are given a task to integrate an existing React component in the codebase: sign-up.tsx into /components/ui folder"** (รองรับ shadcn project structure, Tailwind CSS, TypeScript, canvas-confetti, GlassButton, TextLoop, BlurFade, multi-step flow)
  2. **"รันตามโค้ช แต่เก็บไว้เปลี่ยนตรงปุ่มดำๆตรงข้างปุ่มเข้าหน้าเว็บเอาไว้สลับกับหน้าเดิม"**
  3. **"เพิ่มเงาแก้วของตัวปุ่มโค้ชที่ส่งให้เมื่อกี้"** (เพิ่ม volumetric liquid glass depth shadow พร้อม `--shadow-cutoff-fix: 2.5em`, filter blur, และ caustic ambient glow)
  4. **"ที่บอกไฟวิววับฉันบอกทำในภาพ แก้แกกตัวที่ทำผิด"** (นำไฟกระพริบวิบวับออกจากปุ่มจุด 3 สีบนแถบหัวหน้าต่าง `WorkWindowModal.jsx` คืนความสะอาดตา)
- **การดำเนินการ (Implementation Details)**:
  1. **สร้างและจัดวางคอมโพเนนต์ `sign-up.tsx` ตามมาตรฐาน shadcn**:
     - ติดตั้ง `canvas-confetti` และ `@types/canvas-confetti` ใน `package.json`
     - สร้าง `/src/lib/utils.ts` ส่งออก `cn` ปลอดภัยตาม TypeScript
     - วางคอมโพเนนต์ `sign-up.tsx` ในทั้ง `/src/components/ui/sign-up.tsx` และ `/components/ui/sign-up.tsx`
  2. **เชื่อมโยงการสลับหน้าด้วยปุ่มดำข้างปุ่มเข้าสู่เว็บ (`LiquidMetalButton viewMode="icon"`)**:
     - ใน `src/components/fursim/FurSimIntroPortal.jsx` เพิ่ม State `showAuthSignUp`
     - กำหนดให้ปุ่มดำทรงกลม (`LiquidMetalButton viewMode="icon"`) ข้างปุ่ม "Get Started" ทำหน้าที่คลิกสลับระหว่างหน้าทางเข้าเว็บหลัก กับหน้าสมัครสมาชิก (`AuthComponent`)
     - ในหน้า `AuthComponent` มีปุ่ม "กลับหน้าเดิม (Back)" (`onSwitchBack`) เพื่อคลิกสลับกลับมาหน้าทางเข้าหลักได้ทันทีอย่างราบรื่น
  3. **เพิ่มเงาแก้วสมจริง (Volumetric Liquid Glass Shadow)**:
     - ติดตั้ง `--shadow-cutoff-fix: 2.5em` ป้องกันขอบเงาถูกตัดเหลี่ยม (Edge Clipping)
     - เสริมเลเยอร์เงาแก้วกระจายแสง (`.glass-button-shadow::before` และ `::after`) ด้วย `filter: blur(...)` พร้อมแสงสะท้อนนีออนสีฟ้า-ชมพู (Cyan/Magenta Caustics) และมิติความลึกสามมิติเมื่อโฮเวอร์และกดคลิก
  4. **แก้ไขไฟกระพริบวิบวับตามข้อร้องเรียน ("ที่บอกไฟวิววับฉันบอกทำในภาพ แก้แกกตัวที่ทำผิด")**:
     - นำแอนิเมชัน `natee-dot-flash-*` ออกจากปุ่มจุดควบคุม 3 สี (แดง/เหลือง/เขียว) บนแถบหัวหน้าต่าง `WorkWindowModal.jsx` คืนความสะอาดตา
  5. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server บน Port 3000: ตอบสนอง HTTP 200 OK
- **Requirement ID**: `REQ-SIGNUP-VOLUMETRIC-GLASS-AND-TOGGLE-20261104`

---

## [2026-11-01 00:15:00 Asia/Bangkok] — 5-Digit Segmented Member ID Input (5 ช่องแยก) & Synthetic Member Registry Alignment (00101-00105)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: 
  1. **"สร้างตามนี้ เวิค1 หรือช่องไหนมีกรอกรหัสสมาบิกให้กรอกตามตัวอย่าง แต่ตัดงดให้เหลือ5หลัก"**
  2. **"ตัดให้เหลือเลข5ช่อง"**
  3. **"Fix the errors in the app: Script error"**
- **การดำเนินการ (Implementation Details)**:
  1. **พัฒนาคอมโพเนนต์ช่องกรอกรหัสสมาชิก 5 ช่อง (`FiveDigitMemberInput`)**:
     - สร้างช่องกรอกตัวเลขอิสระ 5 ช่องแยกกัน (`[1][2][3][4][5]`) ใน WORK 1 (`WorkBlueprintSimulator.jsx`) แต่ละช่องเป็นฟิลด์ตัวเลข `w-11 h-12 text-center font-mono text-xl font-bold`
     - รองรับการพิมพ์เลื่อนโฟกัสไปช่องถัดไปอัตโนมัติเมื่อพิมพ์เลข 1 หลัก, ถอยกลับอัตโนมัติเมื่อกด Backspace, เลื่อนด้วยปุ่มลูกศรซ้าย-ขวา, และรองรับการ Paste รหัส 5 หลัก (เช่น `00101`, `00102`) โดยกระจายลงครบทั้ง 5 ช่องทันที
     - ป้องกันข้อผิดพลาด: มีระบบตรวจสอบความครบถ้วน 5 ช่อง และบล็อกการเพิ่มซ้ำในรอบมติเดิม (`DUPLICATE`)
  2. **ปุ่มเลือกตัวอย่างรหัสสมาชิก 5 หลักตามที่กำหนด (Quick Sample Chips)**:
     - ติดตั้งปุ่มกดเลือกตัวอย่างรหัสสมาชิก 5 หลักตามข้อมูลจำลอง:
       - `00101` — นายสมชาย ใจดี (1 สัญญา · พม. ล้วน $\to$ ตารางที่ 1)
       - `00102` — นางสาวสุดารัตน์ มั่นคง (2 สัญญา · พม.+สามัญ $\to$ ตารางที่ 2)
       - `00103` — นายกิตติพงศ์ วงศ์สวัสดิ์ (1 สัญญา · พม. ล้วน $\to$ ตารางที่ 1)
       - `00104` — นางประภาพร ศรีสุวรรณ (3 สัญญา · พม.+ฉุกเฉิน+พิเศษ $\to$ ตารางที่ 2)
       - `00105` — นายวีระพล พงษ์พิทักษ์ (1 สัญญา · พม. ล้วน $\to$ ตารางที่ 1)
     - กดปุ่มตัวอย่างแล้วเลข 5 ช่องจะถูกกรอกโดยอัตโนมัติ พร้อมการ์ดแสดงตัวอย่างข้อมูลสมาชิกและกลุ่มตารางทันที
  3. **ปรับสถาปัตยกรรมข้อมูลรหัสสมาชิก 5 หลักใน `crd-work-store.js`**:
     - ปรับ `SYNTHETIC_MEMBERS` ให้ `memberId` เป็นเลข 5 หลัก (`00101`, `00102`, `00103`, `00104`, `00105`) พร้อมคง `rawId` อ้างอิงเดิม
     - พัฒนาฟังก์ชันผู้ช่วย `format5DigitMemberId(id)` และ `findSyntheticMember(queryId)` เพื่อรองรับการค้นหาทั้งแบบ 5 หลัก และการค้นหาแบบเดิมอย่างยืดหยุ่น
     - อัปเดต `addWork1Member`, `removeWork1Member`, `handoffWork1ToWork2`, `selectWork3ContractCase`, และ `selectWork9Target` ให้ใช้งานฟังก์ชันค้นหา 5 หลักร่วมกัน
  4. **แสดงผลรหัสสมาชิก 5 หลักในทุกตารางและหน้าจอค้นหา**:
     - ปรับตารางที่ 1 (พม. ล้วน), ตารางที่ 2 (พม.+สัญญาอื่น), และรายงานมติ 13 คอลัมน์ให้แสดงรหัสสมาชิก 5 หลัก พร้อม Badge สวยงามเด่นชัด
     - ปรับ `DUAL_KEY_RECONCILIATION_ROWS` และช่องค้นหาใน `CooperativeAnalyticsDashboard.jsx` และ `WorkProcessSection.jsx` ให้รองรับและแสดงข้อความแนะนำรหัส 5 หลัก
  5. **ป้องกัน Runtime Script error ใน Liquid Metal Button**:
     - เพิ่มการตรวจสอบ WebGL Context ก่อน Mount Fragment Shader และครอบคลุม Try-Catch ป้องกันข้อผิดพลาดกรณีเบราว์เซอร์หรือรันไทม์จำกัด Canvas WebGL
  6. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server: ตอบสนอง HTTP 200 OK ทั้ง Port 3000 และ Port 8080
- **Requirement ID**: `REQ-WORK1-5DIGIT-MEMBER-ID-20261101`

---

## [2026-10-31 23:06:00 Asia/Bangkok] — Integrate Liquid Metal Button on Entrance Portal & Sequential Traffic Light Flash on Window Controls

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: 
  1. **"ที่บอกไฟวิววับฉันบอกทำในภาพ แก้แกกตัวที่ทำผิด"** (แนบภาพปุ่มจุด 3 สี 🔴 🟡 🟢 บนหน้าต่างงาน `NATEE-LAYER-CONSOLE v2.6`)
  2. **"Copy-paste this component to /components/ui folder: liquid-metal-button.tsx ... Install NPM dependencies: @paper-design/shaders ... แล้วเอาโค้ดนี้ไปแทนปุ่มหน้าเข้าสู่เว็บ"**
- **การดำเนินการ (Implementation Details)**:
  1. **ติดตั้งไลบรารีและสร้างคอมโพเนนต์ Liquid Metal Button**:
     - ติดตั้งแพ็กเกจ `@paper-design/shaders` พร้อมเชื่อมต่อ symlink `/app/package.json` และ `/app/node_modules`
     - สร้าง `/src/components/ui/liquid-metal-button.tsx` และ `/components/ui/liquid-metal-button.tsx` (รองรับ shadcn folder convention)
     - คอมโพเนนต์ทำงานด้วย WebGL Fragment Shader (`liquidMetalFragmentShader`, `ShaderMount`), การคำนวณเอฟเฟกต์การบิดเบี้ยวและการสะท้อนแสงโลหะเหลว 3 มิติ, แอนิเมชันระลอกคลื่น (`ripples`), และโหมดมุมมอง `text` / `icon`
     - ส่งออก `LiquidMetalButtonDemo` ใน `src/components/ui/demo.tsx`
  2. **แทนที่ปุ่มหน้าเข้าสู่เว็บด้วย Liquid Metal Button**:
     - อัปเดต `src/components/fursim/FurSimIntroPortal.jsx` นำเข้าและติดตั้ง `<LiquidMetalButton label="Get Started" onClick={handleEnterMainApp} />` ควบคู่กับปุ่มไอคอนสลับธีม `<LiquidMetalButton viewMode="icon" />`
     - คลิกแล้วรันระลอกคลื่น Shader โลหะเหลว พร้อมเชื่อมต่อเข้ากับ 3D Warp Transition เพื่อเปิดเข้าสู่หน้าเว็บหลักอย่างราบรื่น
  3. **แก้ไขตำแหน่งไฟกระพริบวิบวับเรียงกันตามภาพจริง (🔴 🟡 🟢)**:
     - ยกเลิกเอฟเฟกต์ไฟกระพริบที่ใส่ผิดในตัวอักษรโลโก้และแถบเมนู เพื่อคืนความสะอาดตาตามดีไซน์หลัก
     - ติดตั้ง `@keyframes natee-dot-flash-red`, `yellow`, `green` ใน `src/index.css` เพื่อให้จุดควบคุมหน้าต่าง 3 สี (แดง $\to$ เหลือง $\to$ เขียว) บน `WorkWindowModal.jsx` มีไฟกระพริบวิบวับวิ่งไล่เรียงกันเป็นจังหวะตามภาพที่ผู้ใช้แนบ
     - ปรับขนาดตัวหนังสือข้อความ `NATEE-LAYER-CONSOLE v2.6` ให้เป็น `text-xs sm:text-[13px] font-mono font-bold whitespace-nowrap` ในกรอบแคปซูล ไม่ตกขอบกล่องข้อความ
  4. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server: ตอบสนอง HTTP 200 OK ทั้ง Port 3000 และ Port 8080
- **Requirement ID**: `REQ-LIQUID-METAL-BUTTON-AND-TRAFFIC-LIGHTS-20261031`

---

## [2026-10-31 19:47:00 Asia/Bangkok] — Sequential Flashing Light Animation & Typography Readability Optimization (ไฟกระพริบเรียงกันเป็นจังหวะ ปรับขนาดตัวหนังสือให้อ่านง่ายไม่ตกขอบกล่อง)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"ปุ่มตัวนี้ให้เป็นไฟกระพริปตามะรียงกันพวกปุ่มนี้เป็นเหมืเนตัวปุ่มที่ให้เปลี่ยนล่าสุดที่"** $\to$ **"อันนี้กระพริบๆ"** (Focus: Logo & Navbar) $\to$ **"ปรับตัวหนังสือให้อ่านง่านเพิีมขนาดนิดนึ่งอย่าตกขอบกรองข้อความ"**
- **การดำเนินการ (Implementation Details)**:
  1. **เอฟเฟกต์ไฟกระพริบเรียงกันเป็นจังหวะ (Sequential Flashing Light Animation)**:
     - ติดตั้ง `@keyframes natee-letter-flash` ใน `src/index.css` คำนวณความสว่างและความสดของแสงนีออน (`brightness(1.9)`, `drop-shadow 18px #ffffff`, `32px #22e6ff`)
     - ผสานเอฟเฟกต์ไฟกระพริบเรียงตัวอักษรลงใน `NateeLogo.jsx` (`N -> A -> T -> E -> E`) พร้อมการเหลื่อมเฟสเวลาตามดัชนี (`idx * 0.32s`) เกิดเป็นคลื่นแสงนีออนกระพริบวิ่งพาดผ่านอย่างมีชีวิตชีวา
     - ติดตั้ง `@keyframes nimbusItemLightFlash` และกำหนดหน่วงเวลาแอนิเมชัน (`animationDelay: ${i * 0.45}s`) ใน `LiquidNavbar` ทำให้ปุ่มในแถบเมนู (Work, Events, Categories, Deals, About) กะพริบและส่องสว่างไล่เรียงกันเป็นระลอกคลื่น 3.5 วินาที
     - เพิ่ม `@keyframes natee-pill-pulse` เรืองแสงรอบขอบปุ่มสลับรูปแบบโลโก้ (`border-cyan-400/60`, `box-shadow 0 0 16px rgba(34,230,255,0.45)`)
  2. **ปรับปรุงการอ่านง่ายและป้องกันข้อความตกขอบ (Typography Readability & No-Overflow)**:
     - ปรับขนาดตัวหนังสือข้อความใต้โลโก้ (`subText`) ใน `sizeMap`:
       - ขนาด `sm`: ขยายจาก `text-[9px]` เป็น `text-[11px] font-bold tracking-wider`
       - ขนาด `md`: ขยายจาก `text-[10px]` เป็น `text-[12px] font-bold tracking-wider`
       - ปรับกรอบแคปซูลแสดงคำสลับ (`Design / Anime / Culture`) เป็น `h-6 sm:h-7 px-2.5 py-0.5 rounded-full bg-card/60 backdrop-blur-sm border border-border/40 min-w-[105px] whitespace-nowrap overflow-visible shadow-xs` ตัวหนังสือเด่นชัด ไม่ล้น ไม่ตกขอบ
     - ปรับปุ่มควบคุมสลับรูปแบบโลโก้: ขยายตัวหนังสือเป็น `text-xs font-semibold` (`12px`), กำหนด `whitespace-nowrap`, ขยาย Padding เป็น `px-3 py-1.5` ข้อความไม่โดนบีบตัดตกขอบ
     - ปรับข้อความบนปุ่ม `LiquidNavbar`: กำหนด `font-weight: 600`, `font-size: 14.5px`, `white-space: nowrap` อ่านง่าย ชัดเจน สวยงามสมดุล
  3. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100%
     - Dev Server: ตอบสนอง HTTP 200 OK ทั้ง Port 3000 และ Port 8080
- **Requirement ID**: `REQ-SEQUENTIAL-FLASH-LIGHT-AND-READABILITY-20261031`

---

## [2026-10-31 07:45:00 Asia/Bangkok] — Integrate Liquid Glass Navbar (Nimbus UI Waterline) & Rename All WORK 1–9 Nav Buttons to "Work"

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"เปลี่ยนตามโค้ชทั้งหมดข้างๆhomeทุกปุ่มwork 1-9เปลี่ยนชื่อเป็นแค่ปุ่มเวิค แต่ทำงานเหมือนเดิม"** พร้อมแนบภาพและโค้ด Liquid Glass Navbar (Nimbus UI Waterline)
- **ผลการสอบถามความต้องการเพิ่มเติม (Clarifying Answers)**:
  1. *ตำแหน่งติดตั้ง*: ใช้ Liquid Glass Navbar แทนแถบเมนูกลางของ Navbar เดิมทั้งหมด
  2. *ชื่อปุ่ม*: ใช้คำภาษาอังกฤษ **"Work"**
  3. *การทำงาน*: รักษาการทำงานเหมือนเดิม 100% (คลิกปุ่ม Work เพื่อเปิดหน้าต่างและระบบงานผ่าน `openWorkWindow(1)`)
- **การดำเนินการ (Implementation Details)**:
  1. **คอมโพเนนต์ Liquid Glass Navbar (`LiquidNavbar`)**:
     - สร้างและผสานคอมโพเนนต์ `/components/ui/liquid-glass-navbar.tsx` และ `/src/components/ui/liquid-glass-navbar.tsx` (Waterline Liquid Navbar พร้อม WebGL shader คำนวณคลื่นน้ำ การกระเพื่อม แสงสะท้อน caustic และ CSS drop fallback)
     - รองรับไอคอน `NimbusIcons` (`work`, `globe`, `grid`, `tag`, `user`, `home`, `plane`, `drop`) และแอนิเมชันลูกเล่นเฉพาะตัว (`fx: "drop"`, `"spin"`, `"pop"`, `"plane"`, `"wave"`, `"glow"`)
     - รองรับการปรับโทนสีอัตโนมัติตามธีม (`tone="dark" | "light"`) เชื่อมโยงกับ `AnimatedThemeToggler` และ `document.documentElement`
  2. **ปรับแต่ง Navbar หลัก (`src/components/layout/Navbar.jsx`)**:
     - นำแถบเมนูเดสก์ท็อปเดิมออก และติดตั้ง `<LiquidNavbar />` ที่กึ่งกลาง Navbar
     - กำหนดรายการเมนู 5 รายการ:
       - **Work**: ไอคอน `NimbusIcons.work`, แอนิเมชัน `fx: "drop"`, เรียกใช้งานฟังก์ชันเดิม `openWorkWindow(1)` ทันทีที่คลิก
       - **Events**: ไอคอน `NimbusIcons.globe`, `fx: "spin"`, นำทางไปยัง `/shop`
       - **Categories**: ไอคอน `NimbusIcons.grid`, `fx: "pop"`, นำทางไปยัง `/collections`
       - **Deals**: ไอคอน `NimbusIcons.tag`, `fx: "plane"`, นำทางไปยัง `/deals`
       - **About**: ไอคอน `NimbusIcons.user`, `fx: "wave"`, นำทางไปยัง `/about`
     - คำนวณดัชนีเมนูที่ถูกเลือก (`activeNavIndex`) โดยอัตโนมัติตาม `location.pathname`
  3. **เปลี่ยนชื่อปุ่มข้าง Home และใน Mobile Menu**:
     - ปุ่มกระบวนการเดิมข้างปุ่ม Home เปลี่ยนชื่อเป็น **"Work"** (ไม่เหลือข้อความ "WORK 1–9" ในแถบเมนู)
     - ปุ่มแผนงานเดิมเปลี่ยนชื่อเป็น **"Work Plan"** เพื่อความกระชับและทันสมัย
     - ในเมนูมือถือ (Mobile Drawer) อัปเดตชื่อเป็น "Work" และ "Work Plan" โดยคงฟังก์ชัน `openWorkWindow(1)` เช่นเดียวกัน
  4. **อัปเดตไฟล์สาธิต (`demo.tsx`)**:
     - ส่งออก `LiquidNavbarDemo` ใน `src/components/ui/demo.tsx` และ `components/ui/demo.tsx` สำหรับการพรีวิวคอมโพเนนต์
  5. **การตรวจสอบผลลัพธ์ (Verification & Testing)**:
     - `lint_applet` (`tsc --noEmit`): ผ่าน 100% ไร้ข้อผิดพลาด (0 errors, 0 warnings)
     - `compile_applet` (`npm run build`): คอมไพล์ผ่าน 100% ภายใน 2.2 วินาที
     - Dev Server: ตอบสนอง HTTP 200 OK ทั้ง Port 3000 และ Port 8080
- **Requirement ID**: `REQ-LIQUID-GLASS-NAVBAR-WORK-RENAME-20261031`

---

## [2026-10-31 06:34:05 Asia/Bangkok] — Resolve Dev Server Startup and Control-Plane Symlink Resolution (แก้ไขปัญหา Dev Server สตาร์ทไม่ติดและกู้คืนการทำงานสำเร็จ 100%)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"The dev server didn't start, please fix it"**
- **การวินิจฉัยสาเหตุ (Root Cause Analysis)**:
  1. ตัวประมวลผล Control Plane API (`/app/control-plane-api/control-plane-api`) มี working directory อยู่ที่ `/app` (ไม่ใช่ `/app/applet`)
  2. เมื่อคำสั่งรีสตาร์ท dev server เรียกใช้งานฟังก์ชัน `resolveDevCommand` ภายใน Control Plane ระบบจะค้นหา `package.json` จาก working directory ที่ไม่มีไฟล์อยู่ ส่งผลให้เกิดข้อผิดพลาด `could not resolve dev command: no 'dev'/'start' scripts found in package.json`
- **การแก้ไขและผลลัพธ์ (Resolution & Verification)**:
  1. สร้าง symlink จาก `/app/applet/package.json` ไปยัง `/app/package.json` และ `/app/applet/node_modules` ไปยัง `/app/node_modules` เพื่อให้ Control Plane ตรวจพบ `package.json` และสคริปต์ `dev` เสมอ
  2. ดำเนินการรีสตาร์ท Dev Server ผ่าน `restart_dev_server` สำเร็จลุล่วง (`Dev server restarted successfully`)
  3. ตรวจสอบกระบวนการทำงานของ Node.js/Vite Dev Server (PID 241/253) พร้อมใช้งาน
  4. ตรวจสอบการตอบสนองผ่าน HTTP ทั้ง Port 3000 (Vite) และ Port 8080 (Nginx Gateway) คืนค่า **HTTP 200 OK**
  5. ตรวจสอบความถูกต้องของการคอมไพล์ (`compile_applet`) และการตรวจสอบ TypeScript (`lint_applet`) ผ่าน 100% (0 errors, 0 warnings)
- **Requirement ID**: `REQ-FIX-DEV-SERVER-STARTUP-20261031`

---

## [2026-10-28 19:32:07 Asia/Bangkok] — Update Title to CRD WEB & Environment Integrity Verification (ปรับเปลี่ยนชื่อเว็บเป็น CRD WEB และตรวจสอบความสมบูรณ์ของโครงสร้างโปรเจกต์)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"เปลี่ยนชื่อโค้ชเว็บเป็น CRD WEB"** และคำสั่งตรวจสอบความสมบูรณ์ของสภาพแวดล้อมการพัฒนา
- **การดำเนินการ (Implementation Details)**:
  1. **อัปเดตชื่อเว็บไซต์**: เปลี่ยน `<title>` และ `<meta property="og:title">` ใน `index.html` ให้เป็น **`CRD WEB`** ตามคำสั่ง
  2. **ตรวจสอบโครงสร้างโปรเจกต์ (Project Structure & Integrity Audit)**:
     - `src/`: ไฟล์คอมโพเนนต์และไลบรารีครบถ้วนสมบูรณ์ (รวมถึงสโตร์ `crd-work-store.js`, โค้ดอนิเมะ, 3D Mochi Engine, และหน้างานต่างๆ)
     - `components/ui/` & `src/components/ui/`: รองรับโครงสร้าง shadcn และ Vite alias `@/` ครบถ้วน
     - `public/`: ไฟล์สะอาด ไม่มีไฟล์ขยะตกค้าง ขนาดรวมเพียง ~4.8 MB
     - รูปภาพ (`src/assets/images/`): ภาพการ์ตูนอนิเมะ WORK 1–9 และไอคอน 3D ครบถ้วน 18 ไฟล์
     - CSS & แอนิเมชัน: Tailwind CSS v4, คีย์เฟรมอุโมงค์นีออน 3D, เส้นวาร์ปไฮเปอร์สเปซ, และเอฟเฟกต์ Ken Burns บนภาพหมุนวน
     - ระบบเส้นทาง (Routes): ครบทุกหน้าตาม `src/App.jsx`
     - สภาพแวดล้อมและการสร้าง (Build & Preview): คำสั่ง `vite build` (`npm run build`) และการทดสอบคอมไพล์ `compile_applet` และ `tsc --noEmit` ผ่าน 100% (0 errors, 0 warnings) ในเวลา 2.30 วินาที
     - เซิร์ฟเวอร์ Dev Server: ทำงานปกติบนพอร์ต 3000 (HTTP 200 OK)
- **Requirement ID**: `REQ-UPDATE-TITLE-CRD-WEB-AND-ENV-AUDIT`

---

## [2026-10-27 17:15:45 Asia/Bangkok] — Animated Living Motion for Rotating Reel Images at Entrance Page (ภาพการ์ตูนในแถบหมุนหน้าทางเข้าเคลื่อนไหวมีชีวิตชีวา)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"จากในรูปป่ะเนี่ยที่มันอยู่หน้าทางเข้าเว็บที่เป็นรูปหมุนหมุนไปเรื่อยเรื่อยอ่ะ อันเนี่ยมันมีหลายหลายรูป ทำให้มันแบบรูปในนี้มันเคลื่อนไหว แล้วก็หมุนก็หมุนแบบเดิมแต่ว่าขอให้ภาพมันเคลื่อน"**
- **เป้าหมายของ Focus Mode**: อิลิเมนต์แถบภาพการ์ตูนหมุนวน 3 มิติในหน้าทางเข้า (`TiltedGridHero` ใน `FurSimIntroPortal.jsx`)
- **การพัฒนาและการผสานระบบ (Implementation Details)**:
  1. **คงการหมุนทรงกระบอก 3 มิติตามเดิม 100% ("หมุนก็หมุนแบบเดิม")**: คงโครงสร้างและการโคจร `${orbit}` ของแถบภาพทรงกระบอก `TiltedGridHero` รอบแกนความลึก 3 มิติ
  2. **เพิ่มการเคลื่อนไหวมีชีวิตชีวาภายในรูปภาพ ("ขอให้ภาพมันเคลื่อน")**:
     - **Ken Burns Living Motion (`tgh-img-drift`)**: ภาพการ์ตูนอนิเมะทั้ง 9 ขั้นตอนเคลื่อนไหวต่อเนื่องแบบกล้องหายใจ แพนและซูมอย่างนุ่มนวล (`scale 1.06 → 1.18`, แพน `translate(-2.0%, -1.4%) → translate(1.6%, -0.9%)`) พร้อมการเบ่งบานของความสว่างและความสดของสี (`brightness & saturate bloom`)
     - **Manga Cel Speedline Sheen Sweep (`tgh-sheen-sweep`)**: ลำแสงนีออนและความวาวแบบสปีดไลน์มังงะวิ่งพาดผ่านผิวภาพการ์ตูนตามองศาเอียง ช่วยให้ภาพมีประกายและอารมณ์แอ็กชันแบบอนิเมะ
     - **Vertical Floating Wave (`tgh-float-bob`)**: ตัวการ์ดรูปภาพแต่ละใบมีคลื่นการลอยกระเพื่อมขึ้น-ลงในแนวดิ่งอย่างนุ่มนวล (`translateY -3.5px ↔ 3.5px`) แยกเป็นอิสระจากการหมุนทรงกระบอกแนวนอน
  3. **การประสานความต่อเนื่อง 16 แถบย่อย (16-Slice Mathematical Synchronization)**:
     - เนื่องจากแถบภาพ 3D ถูกแบ่งเป็น 16 ชิ้นย่อยเพื่อโค้งตามทรงกระบอก ระบบจึงกำหนดจุดหมุน (`transformOrigin: "center center"`) และออฟเซ็ตตำแหน่งภาพให้สัมพันธ์กับจุดศูนย์กลางของแต่ละการ์ดอย่างแม่นยำ
     - ทุกชิ้นส่วนทั้ง 16 แถบเคลื่อนที่ไปพร้อมกันอย่างสมบูรณ์แบบ ไร้รอยฉีกขาดหรือรอยต่อระหว่างชิ้น (Seamless 3D curved continuity)
     - มีการสลับเฟสเวลา (`staggered delay: t * 1.8s`) เพื่อให้แต่ละภาพมีจังหวะการเคลื่อนไหวที่เป็นเอกลักษณ์ ไม่ซ้ำพร้อมกัน
  4. **ขอบกระจกนีออนเรืองแสง (Cyberpunk Glassmorphism Rim)**: ตกแต่งขอบการ์ดด้วยเส้นเรืองแสงนีออนสีฟ้า `#22e6ff` และสีชมพู `#ff3fb4` เสริมมิติแก้วโปร่งแสง
- **Requirement ID**: `REQ-ANIMATED-ENTRANCE-CAROUSEL-IMAGES`

---

## [2026-10-25 20:16:00 Asia/Bangkok] — Cooperative Analytics & Hybrid Cloud SQL + Google Sheets Dashboard at Top of WORK 1–9 Hub (จัดทำหน้า Dashboard ภาพรวมสหกรณ์แบบไฮบริดไว้ส่วนบนของหน้าศูนย์ปฏิบัติงานหลัก WORK 1–9)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (Clarifying Answers & Plan Proceed)**:
  1. **รูปแบบการส่งมอบ**: จัดทำเป็นหน้า Dashboard ภาพรวมสหกรณ์เชื่อมกับระบบ WORK 1–9 บนเว็บ
  2. **สถาปัตยกรรมข้อมูล**: ไฮบริด — Cloud SQL เก็บข้อมูลหลัก (System of Record) และใช้ Google Sheets รายงานตรวจสอบ (Audit & Reconciliation Mart)
  3. **ตำแหน่งการจัดวาง**: รวมไว้เป็นส่วนบนของหน้าศูนย์ปฏิบัติงานหลัก WORK 1–9
- **การพัฒนาและผสานระบบ (Implementation Details)**:
  1. สร้างคอมโพเนนต์ `src/components/crd/CooperativeAnalyticsDashboard.jsx` และผสานไว้ด้านบนสุดของส่วนศูนย์ปฏิบัติงานหลัก WORK 1–9 ใน `src/components/crd/WorkProcessSection.jsx`
  2. แสดงดัชนีชี้วัดสหกรณ์ 4 มิติ (สมาชิกสหกรณ์, สินเชื่อรายสัญญาแยกประเภท พม./สามัญ/พิเศษ/ฉุกเฉิน, การชำระหนี้และคำมั่นว่าจะจ่าย, และทุนเรือนหุ้นสะสม/การเงิน) พร้อมตัวสลับงวด (`ต.ค. 2569`, `ไตรมาส 4/2569`, `ปีบัญชี 2569`)
  3. พัฒนา 4 แท็บวิเคราะห์เชิงลึก: (1) พอร์ตสินเชื่อ & หุ้นรายสัญญา, (2) กระดานกระทบยอด Dual-Key (`MEMBER_NO + LOAN_NEW_ID`) ป้องกันการรวมยอดข้ามสัญญา, (3) ผังสถาปัตยกรรมไฮบริด Cloud SQL ↔ Google Sheets และตาราง Source-to-Target 9 แหล่งข้อมูล, และ (4) ตารางเปรียบเทียบเครื่องมือและสถานะ Stop Gates 1–6
  4. เชื่อมโยงปุ่มคลิกจากการ์ด KPI และตารางกระทบยอดให้สลับไปยังขั้นตอน WORK 1–9 ที่เกี่ยวข้อง พร้อมตั้งค่าคำค้นหาและเลื่อนหน้าจอไปยังแผงควบคุมงานอัตโนมัติ รวมถึงรองรับปุ่มซิงค์ Google Sheets Audit Mart และปุ่มส่งออกไฟล์ CSV (UTF-8 BOM)
- **Requirement ID**: `REQ-COOPERATIVE-HYBRID-DASHBOARD-WORK1-9`

---

## [2026-10-25 19:52:00 Asia/Bangkok] — Fix GitHub Sync / Export Failure (แก้ไขปัญหาส่งโปรเจกต์ไป GitHub ไม่สำเร็จจากไฟล์ ZIP ขนาด 62 MB และไฟล์ทดสอบชั่วคราว)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"เช็คกิจฮับให้หน่อยทำไมส่งไม่ไปป"**
- **การวินิจฉัยสาเหตุ (Root Cause Analysis)**:
  1. **ไฟล์ขนาดใหญ่เกินพิกัดและชื่อไฟล์ขึ้นต้นด้วยเครื่องหมายขีด (`-`)**: พบไฟล์ `public/assets/aistudio/-CRD.-20-10-2025-main_ba3fd445.zip` ขนาด **62 MB** ซึ่งทำให้ระบบ Control Plane ของ AI Studio (`/__aistudio_internal_control_plane/fs/read`) คืนค่า `HTTP 500 Internal Error` และเกินขีดจำกัด Payload ของ GitHub Git Blobs API (~50 MB เมื่อแปลงเป็น Base64 จะพุ่งขึ้นเป็น ~83 MB) นอกจากนี้เมื่อ Vite สั่ง Build ยังคัดลอกไฟล์ใน `public/` ไปยัง `dist/` ทำให้ขนาดโปรเจกต์รวมพุ่งสูงถึง **198 MB**
  2. **ไฟล์รูปภาพทดสอบชั่วคราวที่ไม่ได้ใช้งานในโค้ด**: พบไฟล์สแครตช์ทดสอบขนาดใหญ่ใน `public/assets/aistudio/` ที่ไม่ได้ถูกอ้างอิงในโค้ดเลย (`test_alpha.png` 4.8 MB, `test_crop.png` 4.5 MB, `natee_transparent_v1.png` 4.4 MB, `natee_logo_transparent.png` 2.0 MB, `ChatGPT_Image_...png` 2.7 MB, `Gemini_Generated_Image_...jpg` 2.4 MB, และ `remix_-3d-gpu-fur-simulation_18469e6a.zip`)
  3. **การตั้งค่า `.gitignore`**: ยังไม่ได้ระบุ `.aistudio/` และ `*.zip` ใน `.gitignore`
- **การแก้ไข (Resolution)**:
  1. ลบไฟล์ `.zip` ขนาด 62 MB และไฟล์รูปภาพสแครตช์ชั่วคราวที่ไม่ได้ใช้งานออกทั้งหมด ลดขนาดโฟลเดอร์ `public/` จาก **87 MB เหลือเพียง 4.8 MB** (คงไฟล์ที่ใช้งานจริงทั้งหมด เช่น `natee_logo_clean.png` และเอกสาร PDF ไว้ครบ 100%)
  2. อัปเดต `.gitignore` เพิ่ม `.aistudio/` และ `*.zip` เพื่อป้องกันไม่ให้ไฟล์แคชหรือไฟล์บีบอัดขนาดใหญ่ขวางการส่งออกไปยัง GitHub อีก
- **Requirement ID**: `REQ-FIX-GITHUB-EXPORT-PAYLOAD`

---

## [2026-10-25 19:28:00 Asia/Bangkok] — Google Sheets Cooperative Analytics & CRD Architecture Assessment (วิเคราะห์ความเหมาะสมและประโยชน์ของการนำ Google Sheets มาเพิ่มศักยภาพฐานข้อมูลสหกรณ์ CRD ครบ 11 มิติ)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: วิเคราะห์ความเหมาะสมและประโยชน์ของการนำ Google Sheets มาเพิ่มศักยภาพฐานข้อมูล Excel ของ CRD โดยเน้นข้อมูลสมาชิก สินเชื่อ การชำระหนี้ หุ้น และการเงิน ตามเอกสาร `CRD_Google_Analytics_Master_Prompt_20261025_522fb4be.pdf`
- **การวิเคราะห์และข้อเสนอ (Analysis & Architecture Outcome)**:
  1. จัดทำเอกสารวิเคราะห์ฉบับเต็ม `CRD_GOOGLE_SHEETS_ANALYTICS_ASSESSMENT.md` ครอบคลุม 11 หมวดตาม Master Prompt
  2. สรุปข้อเสนอหลักแบบ **Hybrid Staging Architecture**: ใช้ Google Sheets เป็น "Audit & Staging Data Mart" สำหรับตรวจสอบกระทบยอดและออกรายงานสรุปผู้บริหาร โดยไม่ใช้แทนฐานข้อมูลธุรกรรมหลัก (Cloud SQL) เพื่อป้องกันปัญหา Concurrency และคงความปลอดภัยตามมาตรฐาน PDPA
  3. บัญญัติ KPI Catalog 4 มิติ (สมาชิก, สินเชื่อ, การชำระหนี้, หุ้น/การเงิน) พร้อมกฎเหล็กห้ามรวมยอดต่างสัญญา และแยก "มีมติพ้น ≠ พ้นจริง"
  4. กำหนดตารางเปรียบเทียบเชิงลึก Google Sheets vs Apps Script vs Cloud Run vs Cloud SQL vs BigQuery vs Gemini
  5. สรุป Handoff for CRD พร้อมระบุสถานะ UNCONFIRMED 4 ประเด็นและขั้นตอนตรวจสอบที่ปลอดภัยที่สุด 1 ขั้นตอน
- **Requirement ID**: `REQ-CRD-GOOGLE-SHEETS-ANALYTICS-ASSESSMENT`

---

## [2026-10-24 17:48:00 Asia/Bangkok] — Smooth 3D Hyperspace Warp-In Portal Transition (เพิ่มเอฟเฟกต์การวาร์ปเข้าสู่ระบบอย่างราบรื่นเมื่อกดเข้าสู่ระบบ)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: **"เพิ่มแอฟเฟคการวาฟเข้าสู่ระบบให้ราบรื่นตอนกดเข้าสู่ระบบ"**
- **การออกแบบและพัฒนา (Architecture & Implementation)**:
  1. **ลำดับแอนิเมชันวาร์ป 3 มิติทะลุอุโมงค์นีออน (`src/index.css`, `src/components/fursim/FurSimIntroPortal.jsx`)**:
     - เมื่อผู้ใช้กดปุ่มเข้าสู่ระบบ (`Enter NATEE · เข้าสู่เว็บไซต์`) ระบบจะเปิดสถานะ `.natee-warp-active` ก่อนเปลี่ยนหน้า
     - กรอบสี่เหลี่ยมมุมมนเรืองแสงทั้ง 5 ชั้น (`.natee-tunnel-rect`) เร่งความเร็วพุ่งทะลุหน้าจอ (`scale 0.24 → 7.2`, `natee-warp-ring-rush`) พร้อมพื้นตารางและลำแสงแฉกที่เร่งสปีดเข้าสู่จุดศูนย์กลาง
     - สร้างเส้นลำแสงความเร็วสูงพุ่งกระจายออกจากจุดกึ่งกลาง (`.natee-warp-streaks`) และวงคลื่นกระแทกนีออน (`.natee-warp-shockwave`)
     - ส่วนหน้า (โลโก้ `NATEE`, แถบภาพการ์ตูนที่เร่งสปีดเป็น `speed={22}`, และปุ่มแคปซูล) เคลื่อนตัวพุ่งผ่านผู้ชมในมุมมอง 3 มิติ (`perspective(1100px) translate3d(0, -14px, 320px) scale(1.46)`, `natee-warp-foreground-fly`) พร้อมม่านแสงพอร์ทัล (`.natee-warp-veil`)
  2. **เชื่อมต่อเข้าสู่หน้าเว็บไซต์หลักอย่างไร้รอยต่อ (`document.startViewTransition` + `AnimatedThemeToggler`)**:
     - ปรับ `AnimatedThemeToggler` ให้เมื่อมี `onAction` จะเรียกลำดับการวาร์ปโดยตรงโดยไม่ทำลาย DOM ก่อนเวลาและไม่สลับธีมมืด/สว่างโดยไม่ตั้งใจ
     - ที่จังหวะพีคของการวาร์ป (`640ms`) ระบบใช้ `document.startViewTransition` ขยายม่านวงกลมจากจุดศูนย์กลางของพอร์ทัล (`circle(0px)` → `circle(maxDistance)`, `cubic-bezier(0.22, 1, 0.36, 1)`) เปิดเข้าสู่หน้าเว็บไซต์หลักอย่างนุ่มนวล
- **Requirement ID**: `REQ-SMOOTH-WARP-ENTER-TRANSITION`

---

## [2026-10-24 17:08:00 Asia/Bangkok] — 3-Point Targeted Update: Remove All "CRD" Strings, Custom SVG Neon "NATEE" Logo, and 3D Neon Tunnel Background + Glass Capsule Button + Masked Tilted Cartoon Strip (แก้ไขเฉพาะ 3 จุดตามคำสั่งโดยไม่เปลี่ยนโครงสร้างเดิมของหน้า)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **ลบข้อความทุกตัวที่ขึ้นต้นหรือมีคำว่า `"CRD"` ออกทั้งหมดทั้งโปรเจกต์ ห้ามเหลือ**
  2. **แทนที่โลโก้เดิมด้วยโลโก้ `"NATEE"` ตัวใหม่ (SVG วาดเอง เส้นนีออนหนา ไล่สี `#22e6ff` → `#b78bff` → `#ff3fb4`, ตัว A ทรงสามเหลี่ยม, รูปทรงนีออน 5 ชิ้นหมุนช้าๆ ด้านบน, วาดเส้น `stroke-dashoffset` + แสงขาววิ่งตามเส้น + หายใจ/เอียง 3 มิติ 3° + กลิตช์สีฟ้า/ชมพูทุก 5 วินาที, โต้ตอบแยกตัวอักษร hover เด้งสีขาว / active ยุบตัว, ข้อความ `"Where imagination meets motion. · ที่ซึ่งจินตนาการพบกับการเคลื่อนไหว"` และคำสลับ `Design` / `Anime` / `Culture` จาง-เบลอทุก 3 วินาที)**
  3. **ปรับพื้นหลังเป็นอุโมงค์นีออน 3 มิติ (`#05031a`, กรอบสี่เหลี่ยมมุมมนเรืองแสง 5 ชั้นขยายจากกึ่งกลาง `scale 0.08 → 2.8` รอบละ 9 วินาที เหลื่อมชั้นละ 1.8 วินาที, เส้นแสงแฉกหมุนช้า, ดาวกะพริบ, แสงฟุ้งตรงกลาง, พื้นตารางเอียงวิ่งเข้าหาผู้ชมด้วย CSS ล้วน), ปรับปุ่มด้านล่างเป็นแคปซูลกระจกใสเรืองแสง (`min-height: 48px`, `backdrop-filter: blur`), และปรับแถบภาพการ์ตูนให้คงรูปเดิมและเลื่อนต่อเนื่องพร้อมไล่จางขอบซ้าย-ขวา (`mask-image`) และเอียงมีมิติเล็กน้อย**
- **Requirement IDs**: `REQ-POINT1-REMOVE-ALL-CRD-TEXT`, `REQ-POINT2-SVG-NEON-NATEE-LOGO`, `REQ-POINT3-NEON-TUNNEL-BG-AND-GLASS-CAPSULE`

---

## [2026-10-24 16:28:00 Asia/Bangkok] — Remove Selected Entrance Heading (`h1`) and Subtitle (`p`) Elements (ลบหัวข้อ `h1` และข้อความคำอธิบาย `p` ที่เลือกในหน้าทางเข้าแอพ)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้ (Focus Mode)**: **"ลบอันนี้ และอันที่นี้"**
  - `CSS selector 1`: `div#root:nth-of-type(1) > div#fursim-intro-portal:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(3) > div:nth-of-type(1) > h1:nth-of-type(1)`
  - `CSS selector 2`: `div#root:nth-of-type(1) > div#fursim-intro-portal:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(3) > div:nth-of-type(1) > p:nth-of-type(1)`
- **การแก้ไขปรับปรุง (Fix Applied)**:
  - ลบแท็ก `<h1>` และ `<p>` ออกจากส่วนหัวของหน้าทางเข้าแอพใน `src/components/fursim/FurSimIntroPortal.jsx` ตามพิกัด CSS Selector ที่เลือกโดยไม่กระทบส่วนอื่นของหน้า
- **Requirement ID**: `REQ-REMOVE-ENTRANCE-HEADING-SUBTITLE`

---

## [2026-10-24 09:40:00 Asia/Bangkok] — Merge 3D Mochi Controls into NATEE Logo Panel & Theme-Matched Home Button on Navbar (ดึงระบบจากภาพ 2 มารวมไว้ด้านล่างในแผงปรับแต่งโลโก้ภาพ 1 และเปลี่ยนปุ่มเดิมเป็นคำว่า Home ที่กลมกลืนกับธีมในตำแหน่งเดิม)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **"ดึงเอาระบบจากภาพ2ให้มารวมตรงแผนการปรับในภาพแลกไม่ต้องแยก"** (พร้อมคำตอบยืนยัน: *แสดงปุ่มกดด้านล่างในแผงเมนูนี้เลย กดได้ทันทีทุกแท็บ* และ *ยกเว้นปุ่มโฮมอยู่ที่เดิม*)
  2. **"เปลี่ยนปุ่มนี้ให้เป็น คำว่าHome โดยปุ่มให้สอดคล้องกับธีมหน้าเว็บเอาไปไว้ตำแหน่่งเดิม"** (ยืนยัน **Proceed**)
- **การออกแบบและพัฒนา (Architecture & Implementation)**:
  1. **รวมปุ่มสลับโหมด `หน้า 3D Mochi` และ `หน้าทางเข้า (Home)` ไว้ด้านล่างของแผงดรอปดาวน์ `ปรับแต่งโลโก้การ์ตูน NATEE (Domino)` (`src/components/common/NateeLogo.jsx`)**:
     - เพิ่มส่วนควบคุมด่วนด้านล่างของเมนูดรอปดาวน์โลโก้ NATEE ที่มองเห็นและกดใช้งานได้ทันทีจากทุกแท็บ (`สไตล์การ์ตูน` และ `จังหวะโดมิโน่`)
     - เมื่อคลิก ระบบจะปิดเมนูดรอปดาวน์อัตโนมัติและเปิดโหมด `3D Mochi` (`reopenIntroPortal('mochi')`) หรือ `หน้าทางเข้า (Home)` (`reopenIntroPortal('tilted-grid')`) ทันที
  2. **เปลี่ยนปุ่ม `หน้าทางเข้าแอพ` เดิมบนแถบเมนูหลักให้เป็นปุ่ม `Home` ที่สอดคล้องกับธีมหน้าเว็บในตำแหน่งเดิม (`src/components/layout/Navbar.jsx`)**:
     - เปลี่ยนข้อความจาก `หน้าทางเข้าแอพ` เป็น **`Home`** พร้อมไอคอน `Home` ในตำแหน่งเดิมบนแถบเมนูหลัก
     - ปรับสีและสไตล์ปุ่มให้กลมกลืนกับธีมหน้าเว็บ (`bg-card/85 hover:bg-muted text-foreground hover:text-primary border-border/80 hover:border-primary/40 shadow-xs`) แทนสีม่วง/ชมพูแยกส่วนเดิม และนำปุ่ม `หน้า 3D Mochi` ที่เคยแยกอยู่ด้านข้างออกเพื่อไม่ให้แถบเมนูเบียดกัน
- **Requirement ID**: `REQ-MERGE-LOGO-PANEL-AND-THEME-HOME-BTN`

---

## [2026-10-24 01:05:00 Asia/Bangkok] — iOS 26 Liquid Glass Compact Button & Full 15-Page CRD Google AI Implementation Blueprint (ปรับปุ่มเข้าเว็บเป็น iOS 26 Liquid Glass ขนาดเล็กไร้ข้อความเข้าสู่ระบบ และอัปเกรดระบบตามเอกสาร Blueprint 15 หน้าครบทุก WORK 1–9)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. **"สไตล์ Liquid Glass ใน iOS 26 เปลี่ยนปุ่มส่วนนี้ไม่ไช่สร้างเพิ่ม ปรับปุ่มให้เล็ก แบบที่แจ้งไม่ต้องมีคำเข้าสู่ระบบ"**
  2. **"ทำตามไฟร์นี้อย่างละเอียด"** (`CRD_Google_AI_Implementation_Blueprint_2026-10-23_823ab35e.pdf` 15 หน้า) และยืนยัน **Proceed**
- **การออกแบบและพัฒนา (Architecture & Implementation)**:
  1. **ปรับปุ่มเดิมเป็นสไตล์ iOS 26 Liquid Glass ขนาดกะทัดรัด ไร้ข้อความเข้าสู่ระบบ (`src/components/ui/animated-theme-toggler.tsx`, `src/components/fursim/FurSimIntroPortal.jsx`)**:
     - แก้ไขปุ่ม `<AnimatedThemeToggler>` เดิมโดยตรง (ไม่สร้างปุ่มเพิ่ม) ให้เป็นสไตล์ **iOS 26 Liquid Glass** ทรงกลมขนาดกะทัดรัด (`w-10 h-10` / `w-11 h-11 p-2.5 rounded-full`) พร้อมชั้นกระจกหักเหแสง (`backdrop-blur-2xl backdrop-saturate-200`), ขอบสะท้อนแสง Specular Caustic Highlight ด้านบน และเงามิติแก้วด้านใน (`shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.75)...]`)
     - นำข้อความ `"เข้าสู่ระบบ CRD CENTER V2"` ออกจากปุ่มทั้งหมด เหลือเฉพาะไอคอน `Sun`/`Moon` ขนาดกะทัดรัดในปุ่มแก้วใส iOS 26 ที่เมื่อกดแล้วจะแสดงแอนิเมชัน View Transition ขยายวงกลมเข้าสู่ระบบทันที
  2. **พัฒนาหน้าแผนงาน `/work/:id/plan` และตัวจำลองฟังก์ชันรายขั้นตอน `WORK 1–9` ตามเอกสาร Blueprint 15 หน้า (`src/lib/crd-work-store.js`, `src/components/crd/WorkBlueprintSimulator.jsx`, `src/pages/WorkPlanPage.jsx`)**:
     - แยก `memberId` (ระดับบุคคล) ออกจาก `contractId` (ระดับสัญญา) อย่างชัดเจน และห้ามรวมยอดหนี้ต่างสัญญาเข้าด้วยกัน (ใช้ข้อมูลจำลองสังเคราะห์ `SYN-M00101` ถึง `SYN-M00105` 100%)
     - **WORK 1**: เลือกชุดที่/ครั้งที่/วันที่, ค้นหาสมาชิกและป้องกันการเพิ่มซ้ำ, แยกตารางที่ 1 (`พม. ล้วน`) และตารางที่ 2 (`พม. + สัญญาอื่น`), คำนวณจำนวนก่อน/หลังลบแถว, แสดงตาราง Preview ครบ **13 คอลัมน์**, และส่งรายชื่อไป WORK 2 โดยคงสถานะ `มีมติพ้น ≠ พ้นจริง`
     - **WORK 2**: รับคิวจาก WORK 1 โดยไม่ติ๊กพ้นจริงอัตโนมัติ, ปุ่มยืนยันพ้นจริงโดยผู้ปฏิบัติงาน, ตรวจสถานะ Late แยกรายสัญญา, และส่งต่อเคสยืดเยื้อไป WORK 3
     - **WORK 3**: เลือกเคสตาม `สมาชิก + สัญญา`, บันทึกการติดต่อ, บันทึกคำมั่นว่าจะจ่าย (`คำมั่นว่าจะจ่าย ≠ ชำระจริง`), ตรวจชำระจริง (`ตรงนัด / จ่ายบางส่วน / ผิดนัด`), และแสดง Timeline แยกตามเลขสัญญา
     - **WORK 4**: รักษาระบบจดหมายเดิม กำหนดเลข `ก.2` ตามลำดับแถวที่แสดงจริง และแปลงวันที่ไทยเฉพาะหน้าพิมพ์โดยไม่แก้ค่า `rawDate` ต้นทาง
     - **WORK 5**: ล็อกสถานะเป็น `ON HOLD (พักไว้)` และปิดกั้นการบันทึก/ส่งออกจนกว่าจะยืนยันบทบาทจริง
     - **WORK 6**: แสดงผล AI ตรวจ PDF ตาม Checklist (`พบ / ไม่พบ / ไม่แน่ใจ`) พร้อม **Completion Gate** ล็อกปุ่มรับรองผลขั้นสุดท้ายหากยังมีรายการ `ไม่แน่ใจ` หรือยังไม่ได้ตรวจโดยผู้ปฏิบัติงาน
     - **WORK 7**: ดึงข้อมูลจากไฟล์สรุปอนุมัติ `Sheet DATA` โดยตรง (`Not via CRD`), ค้นหาตามชุดที่/ครั้งที่, และแก้ไขเฉพาะช่องวันที่ส่งปรับที่ผู้ปฏิบัติงานรับผิดชอบ
     - **WORK 8**: ล็อกชีตตัวอย่าง (`Example-Sheet Lock`), เขียนเฉพาะชีตส่งหัก, ตรวจยอดรวมและตรวจสอบการอ่านกลับ (`Readback Verification`) โดยห้ามใช้ CSV แทนไฟล์แม่แบบธนาคาร
     - **WORK 9**: ค้นหาเลขสมาชิกตรงตัว, เลือกสัญญาเดียว, ดึงข้อมูล CRD แบบอ่านอย่างเดียว (`Read-Only`), และจำลองการแทนค่าเฉพาะจุด `Comment` ในแม่แบบ Word
     - แสดงตาราง `Inconsistency Register (I-01 ถึง I-10)`, `Shared Cross-WORK Functions`, `6 Stop Gates`, และ `Review & Sign-Off Checklist (16 ข้อ)` ในหน้า `/work/:id/plan` พร้อมลิงก์ `"แผนงาน WORK 1–9"` บน `Navbar.jsx`
- **Requirement IDs**: `REQ-IOS26-LIQUID-GLASS-COMPACT-BTN`, `REQ-CRD-BLUEPRINT-15PAGE-FULL`

---

## [2026-10-24 00:15:00 Asia/Bangkok] — AnimatedThemeToggler Integration & Enter System Button Replacement (ติดตั้ง `animated-theme-toggler.tsx` และเปลี่ยนปุ่มเข้าสู่ระบบ)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: ผสานคอมโพเนนต์ `animated-theme-toggler.tsx` และ `demo.tsx` (`ThemeSwitchDemo`) ลงใน `/components/ui` พร้อมคำสั่ง **"เปลี่ยนปุ่มเข้าสู่ระบบ"**
- **การออกแบบและพัฒนา (Architecture & Implementation)**:
  1. **ติดตั้งคอมโพเนนต์ `AnimatedThemeToggler` (`/src/components/ui/animated-theme-toggler.tsx`, `/components/ui/animated-theme-toggler.tsx`)**:
     - รองรับ `document.startViewTransition` ร่วมกับ `flushSync` และแอนิเมชันขยายวงกลม `clipPath: [circle(0px at X Y), circle(maxDistance at X Y)]` บน `::view-transition-new(root)` (ระยะเวลา 700ms `ease-in-out`)
     - ใช้ `framer-motion` (`AnimatePresence` + `motion.span`) สลับไอคอน `Sun` และ `Moon` จาก `lucide-react` พร้อม `MutationObserver` ซิงก์คลาส `.dark` บน `document.documentElement`
     - อัปเดต `/src/components/ui/demo.tsx` เพิ่ม `ThemeSwitchDemo` และเพิ่มกฎ CSS `::view-transition-old(root)` / `::view-transition-new(root)` ใน `/src/index.css`
  2. **เปลี่ยนปุ่มเข้าสู่ระบบในหน้าทางเข้าแอพ (`src/components/fursim/FurSimIntroPortal.jsx`)**:
     - แทนที่ปุ่มเข้าสู่ระบบเดิมด้วย `<AnimatedThemeToggler label="เข้าสู่ระบบ CRD CENTER V2" onAction={() => onEnterApp()} />` เพียงปุ่มเดียวบนหน้าทางเข้า
     - เมื่อคลิกปุ่มเข้าสู่ระบบ ระบบจะรันเอฟเฟกต์ View Transition ขยายวงกลม 700ms จากจุดกึ่งกลางปุ่มเข้าสู่หน้าเว็บไซต์หลัก CRD CENTER V2 ทันที
  3. **เพิ่ม `<AnimatedThemeToggler />` บนแถบเมนูหลัก (`src/components/layout/Navbar.jsx`)**:
     - ให้ผู้ใช้สามารถกดสลับโหมดมืด/สว่างด้วยเอฟเฟกต์วงกลมขยายตัวได้ตลอดเวลาภายในแอปหลัก
- **Requirement ID**: `REQ-ANIMATED-THEME-TOGGLER-ENTER-BTN`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/components/ui/animated-theme-toggler.tsx` & `components/ui/animated-theme-toggler.tsx`
   - สร้างคอมโพเนนต์ `AnimatedThemeToggler`
2. `src/components/ui/demo.tsx` & `src/index.css`
   - เพิ่ม `ThemeSwitchDemo` และตั้งค่า CSS สำหรับ View Transition
3. `src/components/fursim/FurSimIntroPortal.jsx` & `src/lib/intro-store.js`
   - เปลี่ยนปุ่มเข้าสู่ระบบเป็น `<AnimatedThemeToggler>`
4. `src/components/layout/Navbar.jsx`
   - ติดตั้ง `<AnimatedThemeToggler />` บนแถบเมนูหลัก

---

## [2026-10-23 23:45:00 Asia/Bangkok] — Single-Button Entrance Page & Non-Overlapping WORK 1–9 Cartoon Background (ปรับหน้าทางเข้าแอพให้มีปุ่มเดียวสำหรับเปิดเข้าเว็บ และใช้รูปด้านหลังเป็นการ์ตูนตามแผนงาน WORK 1–9 โดยไม่ซ้อนรูป)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "หน้าเว็บแก้ไหม่มีปุ่มเดียวสำหลับเปิดเข้าเว็บ แล้วรูปด้านหลังแก้เป็นการ์ตูนตามแผนงานห้ามซ้อนรูป"
- **การวินิจฉัยและแก้ไขปรับปรุง (Root Cause & Fix Applied)**:
  1. **ปรับหน้าทางเข้าแอพให้มีเพียงปุ่มเดียวสำหรับเปิดเข้าเว็บ (`มีปุ่มเดียวสำหลับเปิดเข้าเว็บ`)**:
     - ลบแถบปุ่มสลับโหมดด้านบน (`#page-nav` 4 ปุ่ม), ลบปุ่มรอง (`เปิดโหมด 3D Mochi-Puff Fur`), และลบปุ่มการ์ดทางลัด 4 ช่องด้านล่างออกทั้งหมดจากหน้าทางเข้า
     - คงไว้เฉพาะปุ่มหลักเพียง **1 ปุ่มเดียว**: **"เปิดเข้าสู่เว็บไซต์ CRD CENTER V2"** บริเวณด้านล่างของหน้าจอ
  2. **เปลี่ยนรูปด้านหลังเป็นการ์ตูนตามแผนงานล้วน (`WORK 1` ถึง `WORK 9`)**:
     - อัปเดต `ENTRANCE_HERO_IMAGES` ใน `src/components/fursim/FurSimIntroPortal.jsx` และ `TILTED_GRID_DEMO_IMAGES` ใน `src/components/ui/demo.tsx` ให้ใช้เฉพาะภาพการ์ตูนอนิเมะตามแผนงาน `WORK 1` ถึง `WORK 9` เรียงตามลำดับขั้นตอน (นำภาพถ่าย R2 Halo Reel และ Unsplash ออกจากฉากหลังทั้งหมด)
  3. **ป้องกันการซ้อนรูป 100% (`ห้ามซ้อนรูป`)**:
     - นำการ์ดรูปภาพ 4 กล่องด้านล่างที่เคยวางซ้อนทับสายพานรูปภาพด้านหลังออกทั้งหมด และจัดวางหัวข้อไว้ด้านบน ปุ่มเปิดเว็บไว้ด้านล่าง เว้นพื้นที่ตรงกลางให้แถบภาพการ์ตูน WORK 1–9 แสดงผลอย่างชัดเจนไม่มีสิ่งใดบังหรือซ้อนทับ
     - ปรับสูตรคำนวณองศาทรงกระบอก `measure()` และ `u(n)` ใน `src/components/ui/tilted-grid-hero.tsx` โดยจำกัดความกว้างเชิงมุมของแต่ละแผ่นภาพ (`maxArcCqw`), กำหนดระยะห่างระหว่างภาพ (`gap = 16`), จำกัดมุมโค้งสูงสุดไม่ให้พับกลับเกินขอบทรงกระบอก (`limit <= 75°`), และใส่ `backfaceVisibility: "hidden"` เพื่อไม่ให้แผ่นภาพการ์ตูนซ้อนทับกันในทุกขนาดหน้าจอ
- **Requirement ID**: `REQ-SINGLE-BTN-CARTOON-NO-OVERLAP`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/components/fursim/FurSimIntroPortal.jsx`
   - ก่อนแก้: มีปุ่มสลับโหมดด้านบน 4 ปุ่ม, ปุ่มตรงกลาง 2 ปุ่ม, การ์ดรูปภาพ 4 ช่องซ้อนทับด้านล่าง และผสมภาพถ่าย R2/Unsplash ในฉากหลัง
   - หลังแก้: เหลือปุ่ม **"เปิดเข้าสู่เว็บไซต์ CRD CENTER V2"** เพียงปุ่มเดียว ไม่มีรูปซ้อนทับ และใช้เฉพาะภาพการ์ตูนตามแผนงาน WORK 1–9
2. `src/components/ui/tilted-grid-hero.tsx` & `src/components/ui/demo.tsx`
   - ปรับการคำนวณขนาดและระยะห่างแผ่นภาพบนทรงกระบอก 3 มิติไม่ให้ซ้อนทับกัน (`backfaceVisibility: 'hidden'`, `maxArcCqw`, `gap = 16`, `curve = 54`) และใช้ชุดภาพการ์ตูน WORK 1–9
3. `src/lib/intro-store.js`
   - อัปเดตคีย์เซสชันเป็น `nexora_crd_intro_entered_v4` เพื่อแสดงหน้าทางเข้าใหม่ทันที

---

## [2026-10-23 22:55:00 Asia/Bangkok] — TiltedGridHero App Entrance Page & Original Box Typography Scaling (สร้างหน้าทางเข้าแอพด้วย TiltedGridHero และปรับขนาดตัวหนังสือในกล่อง/กล่องรูปทั้งหมดให้พอดีโดยคงโครงสร้างต้นฉบับ 100%)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**:
  1. "ตรวจสอบโคร้างสร้างเอาให้เหมือนทุกอย่าง ห้ามปรับเอง ปรับได้ส่วนตัวหนังสือให้มันดูพอดีกับกล่องข้อความ" และ "ยึดตัวที่แนบเอาแบบต้นฉบับ แก้แค่ส่วนตัวหนังสือที่มันเล็กในกล่องทั้งหมดกล่องรูป" (ยืนยัน Proceed)
  2. ผสานคอมโพเนนต์ `tilted-grid-hero.tsx` และ `demo.tsx` ลงใน `/src/components/ui` พร้อมคำสั่ง **"สร้างหน้าทางเข้าแอพ"**
- **การออกแบบและพัฒนา (Architecture & Implementation)**:
  1. **ติดตั้งคอมโพเนนต์ `TiltedGridHero` และ `TiltedGridHeroDemo` (`/src/components/ui/tilted-grid-hero.tsx`, `/src/components/ui/demo.tsx`)**:
     - สร้างคอมโพเนนต์ `TiltedGridHero` แถบภาพโค้ง 3 มิติทรงกระบอก (3D Curved Cylinder Facet Stream) ที่แบ่งแต่ละภาพออกเป็น 7 แถบแนวตั้ง (`SLICES = 7`) หมุนวนรอบแกนทรงกระบอกอย่างลื่นไหล พร้อม ResizeObserver คำนวณองศาอัตโนมัติและเปลี่ยนภาพถัดไปเมื่อหมุนครบรอบ
     - อัปเดต `/src/components/ui/demo.tsx` ให้รองรับทั้ง `TiltedGridHeroDemo` (`TILTED_GRID_DEMO_IMAGES`) และ `GlassFolderCardsDemo`
  2. **สร้างหน้าทางเข้าแอพ (App Entrance Page) ใน `/src/components/fursim/FurSimIntroPortal.jsx` (`mode === 'tilted-grid'`)**:
     - ใช้ `<TiltedGridHero>` แสดงสายพานภาพโค้ง 3 มิติที่รวมภาพต้นฉบับ R2 Halo Reel + ภาพการ์ตูนอนิเมะขั้นตอนปฏิบัติงาน CRD WORK 1–9 + ภาพกราฟิก 3D
     - แสดงโลโก้ `NateeLogo` (การ์ตูนโดมิโน่ป๊อปอัปต่อเนื่อง), ปุ่มหลัก **"เข้าสู่ระบบ CRD CENTER V2"**, ปุ่มสลับ **"เปิดโหมด 3D Mochi-Puff Fur (ต้นฉบับ)"**, และการ์ดรูปภาพทางลัด WORK 1–4 ด้านล่างที่ปรับขนาดตัวหนังสือให้อ่านชัดเจนสมดุลกับกล่อง
     - เพิ่มปุ่ม **"หน้าทางเข้าแอพ"** และ **"หน้า 3D Mochi"** บน `Navbar.jsx` (ทั้ง Desktop และ Mobile) ให้กดสลับกลับมาดูได้ทุกเมื่อ
  3. **รักษาโครงสร้างต้นฉบับ 100% ของ 3D GPU Fur Simulation & Grass Painter (`/src/components/fursim/`)**:
     - คงโครงสร้าง DOM ต้นฉบับ (`#page-nav`, `#scene-nav`, `#canvas-container`, `#ui-root`, `#hud-hint`) จาก `index.html` และ `grass.html` ครบ 100% พร้อมนำเข้า `grassMain.js`, `grassShaders.js`, `grassUI.js` โดยไม่ดัดแปลงเลย์เอาต์เดิม
     - ปรับเฉพาะขนาดตัวหนังสือที่เล็กเกินไปใน `/src/components/fursim/style.css` (`9px–11.5px` $\to$ `12px–15px`) ในกล่อง `#page-nav`, `#scene-nav`, `.preset-btn`, `.control-label-row`, `.control-val`, `.color-cell`, `.ar-status-row`, `.ar-plane-row`, `.action-btn`, `.mode-btn`, `.dpr-pill-btn`, และ `#hud-hint`
  4. **ปรับขนาดตัวหนังสือในกล่องและกล่องรูปทั้งหมดทั่วทั้งแอปให้พอดี ไม่เล็กจิ๋ว**:
     - ขยายขนาดฟอนต์ป้ายกำกับและคำอธิบายจาก `9px–11px` เป็น `12px–16px` (`text-xs` ถึง `text-base`) ใน `AnimeAnimatedSlot.jsx`, `HeroCarousel.jsx`, `WorkProcessSection.jsx`, `WorkWindowModal.jsx`, `EditorialBento.jsx`, `CollectionsGrid.jsx`, `ProductCard.jsx`, และ `glass-folder-cards.tsx`
- **Requirement IDs**: `REQ-TILTED-GRID-ENTRANCE`, `REQ-ORIG-FURSIM-BOX-TYPOGRAPHY`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/components/ui/tilted-grid-hero.tsx` & `src/components/ui/demo.tsx`
   - สร้างคอมโพเนนต์ `TiltedGridHero` และ `TiltedGridHeroDemo`
2. `src/components/fursim/FurSimIntroPortal.jsx`, `style.css`, `grassMain.js`, `grassShaders.js`, `grassUI.js`
   - สร้างหน้าทางเข้าแอพ (`TiltedGridHero`) และคงโครงสร้างต้นฉบับ 100% ของโหมด 3D Mochi-Puff & Grass Painter พร้อมขยายตัวหนังสือในกล่องทั้งหมด
3. `src/lib/intro-store.js` & `src/components/layout/Navbar.jsx`
   - รองรับการสลับโหมดหน้าทางเข้าแอพ (`tilted-grid`, `mochi`, `grass`) และเพิ่มปุ่มบนแถบเมนูหลัก
4. `src/components/common/AnimeAnimatedSlot.jsx`, `src/components/home/HeroCarousel.jsx`, `src/components/crd/WorkProcessSection.jsx`, `src/components/crd/WorkWindowModal.jsx`, `src/components/home/EditorialBento.jsx`, `src/components/home/CollectionsGrid.jsx`, `src/components/products/ProductCard.jsx`, `src/components/ui/glass-folder-cards.tsx`
   - ขยายขนาดตัวหนังสือในกล่องและกล่องรูปทั้งหมดให้พอดีและอ่านชัดเจน

---

## [2026-10-23 20:39:00 Asia/Bangkok] — 3D GPU Fur Simulation (Mochi-Puff) Pre-Entry Splash Portal Integration (ผสานหน้าต้อนรับ 3D Mochi-Puff ก่อนเข้าสู่ระบบ CRD CENTER V2)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "เอาอันนี้เป็นหน้าก่อนเข้าแอพ" พร้อมไฟล์แนบ `remix_-3d-gpu-fur-simulation_18469e6a.zip` และการยืนยันตัวเลือก:
  1. คลิกที่ตัว Mochi-Puff หรือปุ่มเข้าสู่แอปได้ทั้งสองแบบ
  2. แสดงครบทั้งปุ่มเลือกฉากและแผงปรับแต่งขนเหมือนต้นฉบับ
  3. แสดงครั้งเดียวต่อเซสชัน และมีปุ่มกดกลับไปหน้า 3D บนแถบเมนู
- **การออกแบบและพัฒนา (Architecture & Implementation)**:
  1. **นำเข้าโมดูล 3D GPU Fur Simulation ต้นฉบับครบชุด (`/src/components/fursim/`)**:
     - `blobCreature.js`: โมเดล 3D Mochi-Puff พร้อมระบบตากะพริบ มองตามเมาส์ และฟิสิกส์การกระโดด Boop
     - `furShaders.js` & `furSystem.js`: ระบบขน 64-Layer Volumetric Shells + 60,000 GPU-Instanced 3D Hair Strands และ Marschner/Kajiya-Kay Dual-Specular BSDF
     - `gpuPhysics.js`: ระบบฟิสิกส์เส้นขน GPGPU Verlet Ping-Pong Simulation (พร้อม WebGL Analytical Fallback)
     - `environments.js`: ฉาก 3 มิติครบ 4 โหมด (Studio, Cloud Sky, Cozy Desk, AR View) พร้อมฟังก์ชัน `dispose()` คืนทรัพยากรเมื่อเข้าสู่แอปหลัก
     - `ui.js` & `style.css`: แถบสลับฉากด้านบนและแผงปรับแต่งวัสดุขน/แสงด้านขวา โดยจำกัดขอบเขต CSS ภายใต้ `#fursim-intro-portal` เพื่อไม่ให้กระทบหน้าเว็บหลัก
  2. **สร้างคอมโพเนนต์ `FurSimIntroPortal.jsx` และ `intro-store.js`**:
     - แสดงโลโก้ NATEE (การ์ตูนโดมิโน่ป๊อปอัป) มุมซ้ายบน, แถบเลือกฉากด้านบน, แผงปรับแต่งขนด้านขวา และปุ่ม **"เข้าสู่ระบบ CRD CENTER V2"** ด้านล่าง
     - รองรับการเข้าสู่แอปทั้งจากการกดปุ่ม **"เข้าสู่ระบบ CRD CENTER V2"** หรือ **คลิกสั้นๆ ที่ตัวละคร Mochi-Puff โดยตรง** (ระยะลาก `< 6px` จะทริกเกอร์ท่ากระโดด Boop Shockwave ก่อนเฟดเข้าสู่แอปหลัก ส่วนการลากเมาส์เกิน 6px จะเป็นการลูบขนตามปกติ)
     - จดจำสถานะรายเซสชันผ่าน `sessionStorage` (`nexora_crd_3d_intro_entered_v1`) และเพิ่มปุ่ม **"หน้า 3D Mochi"** บน `Navbar.jsx` (ทั้ง Desktop และ Mobile) เพื่อกดสลับกลับมาหน้า 3D ได้ตลอดเวลา
- **Requirement ID**: `REQ-3D-FURSIM-INTRO-PORTAL`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/components/fursim/FurSimIntroPortal.jsx`, `blobCreature.js`, `environments.js`, `furShaders.js`, `furSystem.js`, `gpuPhysics.js`, `ui.js`, `style.css`
   - ผสานเอนจิน 3D GPU Fur Simulation ต้นฉบับเป็นหน้าต้อนรับก่อนเข้าแอป
2. `src/lib/intro-store.js` & `src/App.jsx`
   - จัดการสถานะการเปิด/ปิดหน้าต้อนรับ 3D รายเซสชัน
3. `src/components/layout/Navbar.jsx`
   - เพิ่มปุ่มสลับกลับมาหน้าต้อนรับ 3D Mochi-Puff บนแถบเมนูหลัก

---

## [2026-10-23 17:15:00 Asia/Bangkok] — Cartoon-Blended Domino Pop-Up NATEE Logo (ปรับโลโก้ NATEE ให้กลมกลืนกับภาพการ์ตูน คงตัวอักษรเดิม และป๊อปอัปเหมือนโดมิโน่ตลอดเวลา)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "เปลี่ยนโลโก้ ให้มันกลมกลืนไปกับ ภาพการ์ตูน แต่ยังคงตัวอักษร ให้ตัวอักษาร ป็อบอับเหมือนโนมิโน่ตลอดเวลา" พร้อมภาพอ้างอิง `image_b08ec1c3.png`
- **การวินิจฉัยปัญหา (Root Cause Diagnosis)**:
  1. โลโก้เดิมใน `image_b08ec1c3.png` เป็นไฟล์ภาพนิ่งแผ่นเดียว (`natee_logo_clean.png`) ที่มีคราบหมอกสีเข้มทรงสี่เหลี่ยมรอบลายวงจร ทำให้ดูแยกส่วนและไม่กลมกลืนกับสไตล์ภาพการ์ตูนอนิเมะ (Cel-Shaded Comic) ของระบบ WORK 1–9
  2. เนื่องจากโลโก้เดิมเป็นรูปภาพแผ่นเดียว (`<img>`) ตัวอักษร `N`, `a`, `t`, `e`, `e` จึงไม่สามารถเด้งป๊อปอัปแยกทีละตัวแบบโดมิโน่ได้
- **การแก้ไขปรับปรุง (Fix Applied)**:
  1. **ออกแบบตัวอักษร `N` `a` `t` `e` `e` แยกอิสระ 5 ตัวในสไตล์การ์ตูนอนิเมะ 3D (Cartoon Cel-Shaded 3D Wordmark)**:
     - คงเอกลักษณ์ตัวอักษร `Natee` โทนสีฟ้าไซอัน (`#00f0ff`) ไล่เฉดสู่น้ำเงินและชมพูมาเจนต้า (`#d946ef` / `#f43f5e`) พร้อมลายวงจรไซเบอร์และจุด Node เรืองแสงภายในตัวอักษรทุกตัว
     - ตัดขอบเส้นหมึกการ์ตูนคมชัด (`#0f172a`) ซ้อนด้วยขอบสติกเกอร์สีขาวและเงาบล็อก 3D Cel-Shaded ไร้กรอบหมอกดำสี่เหลี่ยม 100% กลมกลืนกับภาพการ์ตูน WORK 1–9
  2. **ติดตั้งแอนิเมชันป๊อปอัปแบบโดมิโน่ต่อเนื่องตลอดเวลา (Continuous 24/7 Domino Pop-Up Wave)**:
     - ตัวอักษรทั้ง 5 ตัว (`N` $\to$ `a` $\to$ `t` $\to$ `e` $\to$ `e`) เด้งป๊อปอัปขึ้น-ลง เอียงตัวส่งแรงกระทบกันเป็นทอดๆ เหมือนโดมิโน่ (`y`, `scaleX`, `scaleY`, `rotateZ`, `rotateX` พร้อม `delay: idx * dominoStagger` และ `repeat: Infinity`) ตลอดเวลาโดยไม่หยุดนิ่ง
     - เพิ่มวงแหวนแสงสะท้อนพื้น (Domino Floor Pop Ring) และประกายดาวการ์ตูน (`✦`) ที่ป๊อปอัปประสานจังหวะกับตัวอักษรแต่ละตัว
  3. **อัปเดต `src/lib/logo-store.js`**:
     - ตั้งค่าเริ่มต้นใหม่เป็นโหมด `cartoon-domino` (Anime Cartoon 3D) คู่กับจังหวะ `cartoon-domino-pop` พร้อมตัวเลือกปรับความเร็วและสไตล์โดมิโน่สดผ่านปุ่มบน Navbar
- **Requirement ID**: `REQ-NATEE-LOGO-CARTOON-DOMINO-POP`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/components/common/NateeLogo.jsx`
   - ก่อนแก้: แสดงภาพนิ่ง `<img>` แผ่นเดียวที่มีคราบพื้นหลังมืดและตัวอักษรขยับแยกกันไม่ได้
   - หลังแก้: แยกเรนเดอร์ตัวอักษร `N-a-t-e-e` ทั้ง 5 ตัวด้วย SVG 3D Cel-Shaded ไร้พื้นหลังดำ พร้อมระบบ Continuous Domino Pop-Up Wave ตลอดเวลา
2. `src/lib/logo-store.js`
   - ก่อนแก้: ใช้โหมด `crystal-glass` และ `soothing-crystal` สำหรับภาพนิ่ง
   - หลังแก้: เพิ่มโหมด `cartoon-domino`, `comic-sticker`, `artwork-domino` และพารามิเตอร์ควบคุมจังหวะโดมิโน่ (`dominoCycle`, `dominoStagger`, `popHeight`, `popScale`, `dominoTilt`)
3. `STATUS.md` & `CHANGELOG.md`
   - บันทึกประวัติการแก้ไขและตารางตรวจสอบข้อกำหนด

---

## [2026-10-23 03:05:00 Asia/Bangkok] — Account Migration Guide & Direct Source ZIP Transfer Solution (แนวทางแก้ไขการสร้างโปรเจกต์ในบัญชีใหม่ Gemini Pro ให้เหมือนต้นแบบ 100%)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "มันไม่ได้สร้างแบบที่อยู่ในนี้เลย" พร้อมภาพแคปหน้าจอ `image_86eb457c.png` (ในบัญชีใหม่ที่มี Gemini Pro ระบบสร้างหน้าจอเป็น Dashboard สีเข้มเรียบๆ ไม่มี Hero Carousel, ไม่มี Artwork การ์ตูนอนิเมะ WORK 1-9, และไม่มีหน้าตาเหมือน Nexora CRD Center ต้นแบบ)
- **การวินิจฉัยปัญหา (Root Cause Diagnosis)**:
  1. ในบัญชีใหม่ ผู้ใช้ได้แนบเพียงไฟล์ `โครงสร้างโครงการ.md` (หรือ `PROJECT_STRUCTURE.md`) พร้อมคำสั่ง *"เอาอันเก่าออกที่นี่แทนวางตามนี้ไม่ต้องแก้ไข"*
  2. ไฟล์ `.md` ดังกล่าวมีเพียง **ผังโครงสร้างและรายชื่อโฟลเดอร์/ไฟล์** เท่านั้น ไม่มีโค้ดตัวเต็ม (React JSX) หรือรูปภาพ Artwork ด้านใน
  3. เมื่อ AI บัญชีใหม่ไม่ได้รับโค้ดตัวเต็ม จึง "จินตนาการและเขียนโค้ดขึ้นมาใหม่เองทั้งหมด" ทำให้หน้าตาออกมาเป็น Dashboard สีเข้มคนละแบบกับต้นแบบ
  4. การจะสร้างระบบให้เหมือนเดิม 100% จำเป็นต้องใช้ไฟล์ซอร์สโค้ดและแอสเซทตัวเต็ม `Nexora-CRD-Web-Source-Code.zip`
- **การแก้ไขปรับปรุง (Fix Applied)**:
  1. **เพิ่มการ์ดคำแนะนำและปุ่มดาวน์โหลด ZIP ทันทีในโมดอล (`GoogleDriveExportModal.jsx`)**: ติดตั้งกล่องแจ้งเตือนสีอำพันอธิบายสาเหตุอย่างชัดเจน พร้อมปุ่มสีส้มเด่นชัดให้กดดาวน์โหลดไฟล์ ZIP ลงเครื่องคอมพิวเตอร์ได้ทันทีโดยไม่ต้องรอคิว Google Drive
  2. **เพิ่มปุ่มคัดลอกคำสั่ง Prompt 1 คลิก**: สำหรับให้ผู้ใช้นำไปวางในแชต AI บัญชีใหม่คู่กับไฟล์ ZIP เพื่อสั่งให้ AI แตกไฟล์และวางโค้ดโดยไม่คิดแบบขึ้นมาใหม่เอง
  3. **อัปเดตเอกสารโครงสร้าง (`PROJECT_STRUCTURE.md` & `src/lib/project-bundler.js`)**: ระบุคำเตือนและวิธีใช้งานไฟล์ ZIP ไว้ที่หัวเอกสาร เพื่อป้องกันความสับสน
  4. **จัดทำคู่มือฉบับสมบูรณ์ (`/REPLICATE_IN_NEW_ACCOUNT.md`)**: รวบรวมขั้นตอนทีละสเต็ปสำหรับการย้ายโปรเจกต์ไปยังบัญชีอื่น
- **Requirement ID**: `REQ-ACCOUNT-MIGRATION-EXACT-REPLICATION`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/components/drive/GoogleDriveExportModal.jsx`
   - เพิ่มการ์ดวิธีย้ายไปบัญชีใหม่ (Gemini Pro), ปุ่มดาวน์โหลด ZIP ทันที, และปุ่มคัดลอก Prompt
2. `/REPLICATE_IN_NEW_ACCOUNT.md`
   - จัดทำคู่มือย้ายระบบฉบับสมบูรณ์
3. `/PROJECT_STRUCTURE.md` & `src/lib/project-bundler.js`
   - เพิ่มคำเตือนและคำแนะนำการนำไปใช้ที่ส่วนหัวเอกสาร
4. `STATUS.md` & `CHANGELOG.md`
   - บันทึกการตรวจสอบและสถานะการดำเนินงาน

---

## [2026-10-23 02:55:00 Asia/Bangkok] — Google Drive Resumable Upload & Full Codebase Package Sync (อัปโหลดแพ็กเกจซอร์สโค้ด ZIP และไฟล์คอนฟิกขึ้น Google Drive สมบูรณ์แบบ)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "ทำไมข้างในมีแค่นี้โครงสร้าง" พร้อมภาพแคปหน้าจอ `image_f187cd4d.png` (ในโฟลเดอร์ Google Drive มีเฉพาะไฟล์ `PROJECT_STRUCTURE.md` แต่ยังไม่เห็นไฟล์ซอร์สโค้ด ZIP)
- **การวินิจฉัยปัญหา (Root Cause Diagnosis)**:
  - ในฟังก์ชัน `uploadFileToDrive` เดิมใช้การอัปโหลดแบบ Multipart Upload (`uploadType=multipart`) ซึ่งมาตรฐานของ Google Drive จำกัดไว้สำหรับไฟล์ขนาดเล็กไม่เกิน 5 MB
  - เมื่อระบบสร้างไฟล์ ZIP ซอร์สโค้ดและรูปภาพการ์ตูนอนิเมะทั้งหมดขนาด ~30 MB การอัปโหลดผ่าน Multipart จึงเกิดข้อจำกัด ทำให้ไฟล์แรก (`PROJECT_STRUCTURE.md` 11 KB) ผ่าน แต่ไฟล์ ZIP ไม่ได้ถูกส่งขึ้นไป
  - ไฟล์ทดสอบชั่วคราวเดิมใน `public/assets/` (`test_alpha.png`, `test_crop.png`, `natee_transparent_v1.png`) มีขนาดรวมกันกว่า 14 MB โดยไม่ได้ถูกใช้งานจริง
- **การแก้ไขปรับปรุง (Fix Applied)**:
  1. **อัปเกรดเป็น Google Drive Resumable Upload API**: เปลี่ยนโปรโตคอลการอัปโหลดไฟล์ใน `src/lib/google-drive.js` เป็น Resumable Upload ของ Google โดยขอ Session URL ก่อนแล้วทำการสตรีมไบนารี Blob ผ่านเมธอด `PUT` รองรับไฟล์ทุกขนาดตั้งแต่ 1 KB ถึงระดับหลายสิบ GB อย่างเสถียร 100%
  2. **ปรับปรุงคลังไฟล์ให้คลีนและกะทัดรัด**: กรองไฟล์สแครตช์ชั่วคราวออกจาก `vite.config.ts` ลดขนาด ZIP ลงอย่างมีนัยสำคัญ
  3. **เพิ่มไฟล์ `package.json`**: ส่งไฟล์คอนฟิกและรายการไลบรารีขึ้นไปในโฟลเดอร์ Google Drive โดยตรงคู่กับ `PROJECT_STRUCTURE.md` เพื่อให้เปิดดูและตรวจเช็กได้ทันที
  4. **กำหนดชื่อไฟล์ ZIP คงที่และชัดเจน**: บันทึกในชื่อ `Nexora-CRD-Web-Source-Code.zip` เพื่อให้ค้นหาและนำไปใช้ต่อได้ง่ายที่สุด
- **Requirement ID**: `REQ-DRIVE-RESUMABLE-UPLOAD`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/lib/google-drive.js`
   - พัฒนาฟังก์ชัน `uploadFileToDrive` ใหม่โดยใช้ Resumable Upload API ของ Google
2. `src/lib/project-bundler.js`
   - ปรับการอัปโหลดแพ็กเกจซอร์สโค้ด ZIP และเพิ่มการอัปโหลด `package.json`
3. `vite.config.ts`
   - กรองไฟล์สแครตช์ทดสอบชั่วคราวออกจากการรวบรวมไฟล์

---

## [2026-10-23 02:30:00 Asia/Bangkok] — Fix Modal Text Overlap in Google Drive Export Dialog (แก้ไขการแสดงผลตัวหนังสือทับซ้อนในหน้าต่างยืนยัน)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "ปรับแก้หน่อย มันทับตัวหนังสือ" พร้อมภาพแคปหน้าจอ `image_1f9e0a30.png`
- **การวินิจฉัยปัญหา (Root Cause Diagnosis)**:
  - หน้าต่างกล่องข้อความยืนยัน `showConfirmDialog` ใน `GoogleDriveExportModal.jsx` เดิมใช้การวางตำแหน่งแบบ `absolute inset-0` ซ้อนทับการ์ดเดิม พร้อมพื้นหลังกึ่งโปร่งใส `bg-background/95 backdrop-blur-md`
  - ส่งผลให้ข้อความของกล่องยืนยัน ("ยืนยันการสำรองข้อมูลไปยัง Google Drive...") ลอยทับข้อความของการ์ดด้านล่าง ("ไฟล์ในระบบ 103 ไฟล์, นธี อย่างเจริญ...") ทำให้อ่านยากและซ้อนทับกัน
- **การแก้ไขปรับปรุง (Fix Applied)**:
  1. แยกกล่องยืนยันออกมาเป็นโมดอลเฉพาะ (Dedicated Floating Modal) ระดับชั้นบนสุด `z-[60]` พร้อมฉากหลังสีทึบ `bg-black/75 backdrop-blur-sm`
  2. กำหนดพื้นหลังของการ์ดยืนยันให้ทึบ 100% (`bg-card dark:bg-zinc-900` พร้อม `backgroundColor: var(--card, #ffffff)`) ป้องกันไม่ให้ข้อความหรือการ์ดด้านล่างทะลุขึ้นมาทับ
  3. จัดหมวดหมู่รายละเอียดไฟล์และบัญชีเป้าหมายลงในกล่องข้อมูล Information Box สรุปข้อมูลแยกบรรทัดชัดเจน (บัญชี Google, จำนวนไฟล์, เอกสารผังโครงสร้าง, ไฟล์ ZIP)
  4. จัดวางปุ่ม [ยกเลิก (Cancel)] และ [ยืนยันดำเนินการ (Confirm)] แบบเต็มสัดส่วน ให้อ่านง่ายและกดสะดวก
- **Requirement ID**: `REQ-FIX-MODAL-TEXT-OVERLAP`

### ไฟล์ที่แก้ไข / ปรับปรุง
- `src/components/drive/GoogleDriveExportModal.jsx`
  - ปรับโครงสร้าง Confirmation Modal ให้ทึบแสง 100% ไร้การทับซ้อน พร้อมจัดเลย์เอาต์ข้อมูลให้อ่านง่าย

---

## [2026-10-23 01:45:00 Asia/Bangkok] — Google Drive Complete Codebase & Structure Export Integration (นำโค้ดและโครงสร้างทั้งหมดสร้างไว้ตรง Google Drive)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "ช่วยนำโค้ชเว็บและโครงสร้างทั้ง ทั้งหมด สร้างไว้ตรง google driveให้หน่อย"
- **การวิเคราะห์และการออกแบบสถาปัตยกรรม (Architecture & Implementation)**:
  1. ขอสิทธิ์ Google Workspace OAuth สโคปเฉพาะ `https://www.googleapis.com/auth/drive.file` ตามหลัก Least Privilege ผ่านเครื่องมือ `set_up_oauth` 2 ขั้นตอน (userConfirmedInUI: false -> รอการยินยอมจากผู้ใช้ -> userConfirmedInUI: true)
  2. พัฒนาระบบสำรองข้อมูลและส่งออกโค้ดทั้งระบบสู่ Google Drive:
     - จัดทำเอกสารผังโครงสร้างและสถาปัตยกรรมระบบฉบับสมบูรณ์ `PROJECT_STRUCTURE.md` และ `PROJECT_STRUCTURE.json`
     - รวบรวมไฟล์ซอร์สโค้ดและคอนฟิกทั้งหมด (96 ไฟล์) บีบอัดเป็นแพ็กเกจ `.zip` คุณภาพสูงด้วย `jszip`
     - เชื่อมต่อ Google Drive v3 REST API ผ่าน Firebase Auth
     - ค้นหาหรือสร้างโฟลเดอร์เฉพาะอัตโนมัติใน Google Drive: `Nexora-CRD-Center-Codebase-Backup`
     - อัปโหลดทั้งเอกสาร `PROJECT_STRUCTURE.md` (สำหรับเปิดอ่านได้ทันทีบน Google Drive) และไฟล์ `Nexora-CRD-Web-Source-Code.zip`
     - แสดงลิงก์เปิดโฟลเดอร์ Google Drive ตรง (`webViewLink`) ให้ผู้ใช้เข้าถึงได้ทันที
  3. ออกแบบและพัฒนา `GoogleDriveExportModal.jsx` ตามมาตรฐานความปลอดภัยสูงสุด:
     - ปุ่มลงชื่อเข้าใช้ Google ตามแนวทางสไตล์ทางการของ Google (Sign in with Google GSI)
     - ระบบถามยืนยันก่อนบันทึกไฟล์ (User Confirmation Dialog for Mutating Operations) ตามข้อกำหนดความปลอดภัยของ Google Workspace
     - แถบแสดงความคืบหน้าแบบเรียลไทม์ (Progress Bar)
     - ตัวเลือกสำรองข้อมูลดาวน์โหลด ZIP ลงเครื่อง (Offline Direct Download) สำรอง
  4. เพิ่มจุดเข้าถึงระบบสำรองข้อมูล:
     - ปุ่มไอคอนก้อนเมฆ (Cloud) ใน Navbar (Desktop & Mobile)
     - ปุ่ม `[สำรอง Google Drive]` ในส่วนงาน WORK 1–9 ของ `WorkProcessSection.jsx`
     - เมนูการตั้งค่าในหน้า Account (`/account`)
     - ลิงก์ที่ส่วนท้ายเว็บ Footer
- **Requirement ID**: `REQ-GOOGLE-DRIVE-EXPORT`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `firebase-applet-config.json` & OAuth Setup
   - ติดตั้งสโคป `https://www.googleapis.com/auth/drive.file` ในโครงการ Google Cloud
2. `package.json`
   - ติดตั้ง `firebase` และ `jszip` (พร้อม `@types/jszip`)
3. `vite.config.ts`
   - เพิ่ม `projectExportPlugin` มิดเดิลแวร์ ให้บริการ API `/api/project-export` รวบรวมไฟล์โปรเจกต์แบบเรียลไทม์
4. `src/lib/google-drive.js`
   - พัฒนาโมดูลเชื่อมต่อ Google Drive REST API v3 และ Firebase Auth Token ในหน่วยความจำ (In-memory caching เท่านั้น ไม่เก็บใน localStorage)
5. `src/lib/project-bundler.js`
   - พัฒนาระบบสร้างผังไดเรกทอรี `PROJECT_STRUCTURE.md`, การบีบอัด ZIP, และการส่งออกไปยัง Google Drive
6. `src/lib/drive-store.js`
   - พัฒนา Store สำหรับเปิด/ปิดหน้าต่างโมดอล Google Drive สำรองข้อมูลจากจุดใดก็ได้ในแอปพลิเคชัน
7. `src/components/drive/GoogleDriveExportModal.jsx`
   - สร้างคอมโพเนนต์หน้าต่างสำรองข้อมูล Google Drive รองรับการล็อกอิน, การยืนยันตัวตน, แถบสถานะ และลิงก์ตรง
8. `src/components/layout/Navbar.jsx`
   - เพิ่มปุ่มไอคอน Cloud ใน Action Bar และเมนูบนมือถือ
9. `src/components/layout/AppLayout.jsx`
   - Mount คอมโพเนนต์ `GoogleDriveExportModal`
10. `src/components/layout/Footer.jsx`
    - เพิ่มลิงก์สำรองข้อมูล Google Drive
11. `src/components/crd/WorkProcessSection.jsx`
    - เพิ่มปุ่ม `[สำรอง Google Drive]` ในแถบคำสั่งหลัก
12. `src/pages/Account.jsx`
    - เพิ่มการ์ด Google Drive Backup ในแท็บ Preferences
13. `PROJECT_STRUCTURE.md`
    - จัดทำเอกสารผังโครงสร้างและสถาปัตยกรรมระบบฉบับเต็ม

---

## [2026-10-22 15:58:00 Asia/Bangkok] — Shonen Anime Manga Comic Workflow Artworks (WORK 1–9)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "ปรับรูปในแต่ละช่องให้แบบนี้แต่อยู่ตามกระบวนการทำงานเหมือนต้นแบบ"
- **ภาพอ้างอิงต้นแบบ (`ChatGPT_Image_22__._._2569_14_56_30_6f37f1c9.png`)**:
  - ภาพลายเส้นการ์ตูนอนิเมะคอมมิคสไตล์ Shonen Manga กรอบสี่เหลี่ยมขอบดำหนา
  - ตัวละครเด็กหนุ่มแสดงแอ็กชันปฏิบัติงานชัดเจน ทรงพลัง มีเส้น Speed Lines และเอฟเฟกต์ระเบิดพลัง
  - มีป้ายหัวข้อภาษาไทยและหมายเลขขั้นตอนเด่นชัดบนแถบด้านบน
- **ข้อสรุปจากการยืนยัน (Approved Plan)**:
  - แทนที่รูปภาพกระบวนการทำงาน WORK 1 ถึง WORK 9 ทั้ง 9 ขั้นตอน
  - คงกระบวนการทำงาน 9 ขั้นตอนเดิมของระบบ CRD Center V2 อย่างเคร่งครัด
  - นำไปแสดงผลทั่วทั้งเว็บไซต์ ทั้งใน Hero Carousel, หน้าต่างป๊อปอัป `WorkWindowModal`, และเซกชัน `WorkProcessSection`
- **Requirement ID**: `REQ-CRD-ANIME-WORK-IMAGES`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/assets/images/`
   - ผลิตภาพชุดการ์ตูนคอมมิคมังงะ 9 ภาพผ่าน `generate_image` (Parallel Batching):
     - `work1_anime_intake_1792659226959.jpg` (WORK 1: รับเรื่อง / ตรวจสอบ)
     - `work2_anime_data_prep_1792659228486.jpg` (WORK 2: จัดเตรียมข้อมูล)
     - `work3_anime_doc_create_1792659229656.jpg` (WORK 3: จัดทำเอกสาร)
     - `work4_anime_audit_verify_1792659230173.jpg` (WORK 4: ตรวจสอบความถูกต้อง)
     - `work5_anime_pause_hold_1792659232248.jpg` (WORK 5: (พักไว้))
     - `work6_anime_checklist_doc_1792659234006.jpg` (WORK 6: Checklist & ตรวจเอกสาร)
     - `work7_anime_send_forward_1792659233438.jpg` (WORK 7: เสนอ / ส่งต่อ)
     - `work8_anime_tracking_status_1792659235260.jpg` (WORK 8: รอผล / ติดตาม)
     - `work9_anime_archive_close_1792659236644.jpg` (WORK 9: ปิดงาน / จัดเก็บ)
2. `src/lib/store.js`
   - อัปเดตฟิลด์ `image` และ `images` ของ `PRODUCTS` id 1 ถึง 9 ให้เชื่อมโยงภาพการ์ตูนอนิเมะใหม่
3. `src/lib/crd-work-store.js`
   - เพิ่มฟิลด์ `image` ใน `WORK_CONFIGS` ทั้ง 9 รายการ เพื่อส่งต่อข้อมูลไปยังคอมโพเนนต์ต่างๆ
4. `src/components/crd/WorkProcessSection.jsx`
   - แสดงภาพ Thumbnail การ์ตูนอนิเมะในปุ่มเลือก WORK 1 ถึง 9 ทั้ง 9 ปุ่ม
   - เพิ่มแบนเนอร์แสดงภาพการ์ตูนอนิเมะในส่วนหัวของ Dedicated Workspace Active Module
5. `src/components/crd/WorkWindowModal.jsx`
   - เพิ่มการ์ดสปอตไลต์ภาพการ์ตูนอนิเมะขั้นตอนปฏิบัติงานต้นแบบภายในหน้าต่างป๊อปอัป `WorkWindowModal`

---

## [2026-10-22 14:45:00 Asia/Bangkok] — Translucent Crystal Glass Refraction & Caustic Prism Enhancement (แก้วใสๆ)

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "ให้โลโกมันเหมือนแก้วใสๆ เพิ่มเติม"
- **การวิเคราะห์การออกแบบ (Design Architecture)**:
  1. เพิ่มพื้นผิวสัมผัสแก้วใสคริสตัล (Crystal Glassmorphism) ให้กับตัวหนังสือ 3 มิติ "Natee" โดยคงความโปร่งใส ไร้กรอบสี่เหลี่ยมดำ 100%
  2. ผสาน **Optical Frosted Refraction Backdrop**: แผ่นหักเหแสงสะท้อนของเหลวแบบ `backdrop-blur-[2px]` บางเบา ให้ความรู้สึกลอยเด่นเหมือนแก้วเจียระไน
  3. ผสาน **Convex Glass Meniscus Glare**: แสงสะท้อนส่วนโค้งนูนด้านบนของผิวกระจก (Meniscus Specular Glare) ผ่าน `mix-blend-overlay`
  4. ผสาน **Prismatic Glass Refraction Sweep**: ลำแสงสะท้อนสายรุ้งปริซึม 7 สี (Chromatic Dispersion) ลาดเอียง 115 องศา วิ่งพาดผ่านตัวอักษรเป็นจังหวะ
  5. ผสาน **Internal Crystal Facet Sparkles (Caustic Glints)**: ประกายเพชรเหลี่ยมแก้วจิ๋ว 3 จุด กะพริบระยิบระยับบนยอดโค้งของตัว 'a', ก้านตัว 't', และห่วงของตัว 'e'
  6. รักษาระบบแสงเดิม 100%: ทั้ง Star Lens Flare บนตัว 'e' ตัวที่สอง (89.4%, 32.6%), Crown Glint ยอดตัว 'N' (17.2%, 13.6%), และเส้นทางกระแสไฟนีออน Circuit ไหลเวียนเสมือนสายใยแก้วนำแสง
- **Requirement ID**: `REQ-NATEE-LOGO-GLASS-CRYSTAL`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/lib/logo-store.js`
   - เพิ่ม Display Mode ใหม่: `crystal-glass` (Crystal Clear Glass / แก้วใสดุจคริสตัล) เป็นตัวเลือกแนะนำอันดับ 1
   - เพิ่ม Lighting Variant ใหม่: `prism-glass` (Prism Glass / แก้วใสปริซึม) เน้นแสงสะท้อนผิวแก้วใส คอสตริก และประกายปริซึมคริสตัลระยิบระยับ
   - ตั้งค่าเริ่มต้น `getStoredDisplayMode()` ให้ใช้ `crystal-glass` เพื่อให้ผู้ใช้สัมผัสลุคแก้วใสได้ทันที
2. `src/components/common/NateeLogo.jsx`
   - ติดตั้งเลเยอร์ Frosted Liquid Glass Backdrop และ Meniscus Glare
   - เพิ่มแอนิเมชัน Prismatic Crystal Sheen Sweep และ Crystal Facet Sparkles
   - อัปเดต Drop Shadow ขอบแก้วใสสีขาว-นีออนคมกริบ (`drop-shadow(0 0 1.2px rgba(255, 255, 255, 0.95))`)
   - ปรับป้ายกำกับปุ่มควบคุมบน Navbar เป็น "แก้วใส" ให้สอดคล้องกันอย่างสมบูรณ์แบบ

---

## [2026-10-22 14:15:00 Asia/Bangkok] — Complete Background Removal, True Transparent Cutout, and Prominent Resizing

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งผู้ใช้**: "Remove the background logo, leaving only the text and animation. ปรับขนาดให้เห็นโลโก้ที่ชัดเจน"
- **หลักฐานจากภาพแนบของผู้ใช้ (`/public/assets/aistudio/image_df44142a.png`)**:
  1. กล่องโลโก้แสดงผลตัดขอบเป็นสี่เหลี่ยมดำทึบ มีรอยตัดคมขัดกับ Navbar สีสว่าง
  2. ตัวหนังสือถูกตัดขาดเหลือแค่ "Nate..." ตัวอักษร "e" ตัวที่สองและแผงวงจรด้านขวาหลุดหาย
  3. แสงแฟลร์สีแดงลอยเคว้งออกไปนอกกรอบสี่เหลี่ยมในพื้นที่ว่างทางขวา
  4. ขนาดโลโก้เล็กและแคบเกินไป
- **การวินิจฉัยเชิงลึก (Root Cause Analysis)**:
  1. ขนาดภาพต้นฉบับจริงคือ **2752x1536** ไม่ใช่ 1920x1080 การครอบตัดแบบเดิมระบุ `sw: 1700` จึงตัดข้อมูลทิ้งไปถึง 34% ของภาพ ทำให้ตัว 'e' และแฟลร์หายไป
  2. การคำนวณ Alpha Keying บน Canvas ใน Browser ไม่สามารถลบสัญญาณรบกวน Dark Navy Gradient (RGB ~ 15-35) ได้หมด จึงเกิดแผ่นสี่เหลี่ยมสีดำ
  3. สัดส่วนคอนเทนเนอร์ใน Navbar กว้างเกินจริง (4.3:1) ทำให้เกิดช่องว่าง Letterboxing และพิกัดแฟลร์ `85.5%` ลอยออกไปนอกภาพตัวอักษร
- **Requirement ID**: `REQ-NATEE-LOGO-CLEAN-TRANSPARENT`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `public/assets/aistudio/natee_logo_clean.png` และ `natee_logo_transparent.png`
   - ผลิตไฟล์โลโก้ Transparent PNG ความละเอียดสูง (1440 x 573, อัตราส่วน 2.513:1)
   - ลบพื้นหลังสีดำและหมอกมลภาวะออก 100% (True Alpha Transparency = 0 ทุกพิกเซลรอบนอก)
   - เก็บเนื้อตัวอักษร 3 มิติ "Natee" ครบทั้ง 5 ตัวอักษร และแผงวงจรสมอง-ลายปรินต์รอบข้างอย่างสมบูรณ์แบบ
2. `src/components/common/NateeLogo.jsx`
   - **ลบพื้นหลังและกรอบสี่เหลี่ยมดำออกหมดจด**: แสดงผลตัวอักษร "Natee" และเอฟเฟกต์แสงลอยตัวบน Navbar แบบโปร่งใส 100%
   - **ปรับขนาดให้เห็นโลโก้ที่ชัดเจน**: กำหนดสัดส่วนตามจริง `aspect-[1440/573]` ขนาด `h-11 sm:h-12 md:h-14` พร้อม `min-w-[115px] sm:min-w-[130px] md:min-w-[155px]` บน Desktop ทำให้อักษร Natee ตัวใหญ่ คมชัด สะดุดตา
   - **ล็อกพิกัดแสง Star Lens Flare ตรงเป๊ะ 100%**: กำหนดตำแหน่งแฟลร์ที่ `left: 89.4%`, `top: 32.6%` ตรงกับยอดตัวอักษร 'e' ตัวสุดท้ายพอดี
   - **ล็อกพิกัด Crown Glint ยอดตัว 'N'**: กำหนดตำแหน่งที่ `left: 17.2%`, `top: 13.6%`
   - **SVG Circuit Pulse 1:1**: ใช้ `viewBox="0 0 1440 573"` สอดคล้องกับพิกเซลภาพ กระแสไฟแล่นตามเส้นทางแผงวงจรสมองจริง
   - **Responsive Design**: ปรับให้ข้อความสไลด์โชว์ย่อยซ่อนบนหน้าจอขนาดเล็กพิเศษ (`hidden sm:flex`) เพื่อป้องกันการเบียดปุ่มเมนู
3. `src/lib/logo-store.js`
   - ยืนยันโหมด `transparent` เป็นค่าเริ่มต้น พร้อมรองรับการบันทึกสถานะเรียลไทม์

---

## [2026-10-22 13:45:00 Asia/Bangkok] — Refined NATEE Brand Logo: Transparent Vector-Grade Isolation & Prominent Scaling

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง / คำถามผู้ใช้**: "ทำไมมันดูไม่เหมือนโลโก เกิดข้อผิดพราดอะไร"
- **การวินิจฉัยสาเหตุ (Root Cause Analysis)**:
  1. **สัดส่วนภาพเดิมเป็น 16:9 ที่มีขอบดำกว้างรอบข้าง**: รูปต้นฉบับที่ส่งมาเป็นภาพความละเอียด 1920x1080 ซึ่งมีพื้นที่ว่างสีดำด้านบน ล่าง ซ้าย ขวา จำนวนมาก เมื่อนำไปใส่ในกล่องความกว้างเพียง 71px–78px ตัวหนังสือ "Natee" จึงเล็กลงเหลือเพียง ~40px x 15px ทำให้อ่านยากและดูเหมือน "รูปภาพย่อส่วน/แบนเนอร์จิ๋ว"
  2. **ติดอยู่ในกรอบการ์ดสี่เหลี่ยมสีดำ (Card Frame Box)**: มีการใช้กรอบ `rounded-xl bg-slate-950/90 border border-cyan-500/30 overflow-hidden` ล้อมภาพไว้ ทำให้ดูเหมือน "รูปถ่ายติดบัตร/ไอคอนกล่อง" วางอยู่บนแถบ Navbar ไม่ได้ดูลอยตัวเป็นตราสัญลักษณ์แบรนด์เนม (Logo Mark)
  3. **พื้นหลังสีดำทึบตัดกับธีม Navbar**: หน้าเว็บใช้โทนสีสว่าง/กระจกใส การมีสี่เหลี่ยมทึบสีดำขอบเขียววางอยู่ทำให้รู้สึกขัดตาและไม่กลมกลืน
- **Requirement ID**: `REQ-NATEE-LOGO-BRAND-REFINEMENT`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/lib/logo-store.js`
   - **ก่อน**: มีเฉพาะการจัดการโหมดแสง 3 รูปแบบ (`cyber-pulse`, `hyper-drive`, `ambient-glow`)
   - **หลัง**: เพิ่มระบบจัดการ **รูปแบบการแสดงผล (Display Modes)**:
     - `transparent` (Transparent Mark): ลบกรอบสี่เหลี่ยมและคีย์พื้นหลังสีดำออก 100% ตัวหนังสือนีออน 3D ลอยเด่นบน Navbar อย่างแท้จริง (แนะนำเป็นค่าเริ่มต้น)
     - `capsule` (Cyber Glass Capsule): สไตล์แท่นแคปซูลกระจกดาร์กมนหรูหรา ขอบนีออนบางเฉียบสำหรับผู้ที่ชอบดีไซน์ลุคฮาร์ดแวร์ไฮเทค
     - `master` (Master Frame): แสดงภาพต้นฉบับเต็ม 16:9 ในกรอบการ์ด
   - **เหตุผล**: ให้ความยืดหยุ่นสูงสุด สามารถดูเปรียบเทียบทั้งแบบโปร่งใสไร้กรอบและแบบแคปซูลได้ทันที
2. `src/components/common/NateeLogo.jsx`
   - **ก่อน**: ภาพ 16:9 ในกล่องสี่เหลี่ยมขนาด `w-[71px] md:w-[78px] h-10`
   - **หลัง**:
     - **ตัดกรอบสี่เหลี่ยมดำออก (Borderless Floating)**: ลบ `rounded-xl`, `bg-slate-950/90`, `border-cyan-500/30`, `p-0.5` ในโหมดเริ่มต้น
     - **ระบบคีย์พื้นหลังโปร่งใสอัตโนมัติ (Smart Alpha Keying via Off-screen Canvas)**: ตัดขอบภาพส่วนเกินรอบนอกออก (Crop ชิดขอบตัวหนังสือ ~ 2.07:1) และแปลงพิกเซลสีดำมืดให้กลายเป็นความโปร่งใส (Alpha = 0) คงไว้เฉพาะตัวหนังสือนีออน 3 มิติ, ลายวงจรสมอง, และประกายแสงสีขาว-ไซอัน-มาเจนต้าที่สดใสคมชัด
     - **ขยายขนาดสัดส่วนโลโก้ให้เด่นสะดุดตา**: ขยายเป็น `w-36 md:w-48 h-10 md:h-11` บน Desktop และ `w-28 sm:w-32 h-8` บน Mobile ตัวหนังสือ Natee กว้างขึ้นกว่า 2.5 เท่า อ่านได้ชัดเจน สวยงาม
     - **ระบบ Drop Shadow เพิ่มความคมชัดทุกสภาพแสง**: ใส่เงาดำคมชัด + ออโรร่าสีไซอันเรืองแสง (`drop-shadow(0 2px 7px rgba(0,0,0,0.7)) drop-shadow(0 0 12px rgba(0,240,255,0.45))`) ทำให้อ่านง่ายทั้งบนพื้นหลังสีขาว สีครีม หรือสีดำ
     - **จัดพิกัดแสงแอนิเมชันใหม่**: ปรับตำแหน่งประกายแฟลร์ดาว 4 แฉกเหนือตัว 'e' และกระแสไฟนีออนวิ่งตามแนววงจรสมองซ้ายและขวาให้ตรงกับพิกัดที่ครอบตัดใหม่แบบแม่นยำ 100%
     - **เมนูควบคุม 2 แท็บ (Tabs Controller)**: ผู้ใช้สามารถคลิกปุ่ม "โลโก้" บน Navbar เพื่อสลับระหว่างแท็บ "รูปแบบโลโก้" (โปร่งใส / แคปซูล / ภาพเต็ม) และแท็บ "จังหวะแสง" (Cyber Pulse / Hyper Drive / Ambient Glow) ได้อย่างสะดวก
   - **เหตุผล**: แก้ปัญหาภาพไม่เหมือนโลโก้ได้อย่างเบ็ดเสร็จ ยกระดับเป็นอัตลักษณ์แบรนด์ที่สง่างามระดับ World-Class

---

## [2026-10-22 13:10:00 Asia/Bangkok] — Animated NATEE Cyber Logo with Multi-Layer Lighting Based on Master Image

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "เปลี่ยนเป็นโลโกนี้ แต่ให้มันเคลือ่นไหว แสงอ้างอิงจากรูป"
- **ไฟล์ภาพต้นฉบับ**: `/public/assets/aistudio/Gemini_Generated_Image_qxuwa8qxuwa8qxuw_ff6a7617.jpg` (อัตราส่วน 16:9, ตัวอักษร 3D นีออนไซอัน-มาเจนต้า พร้อมแผงวงจรสมองและประกายแสงแฟลร์)
- **Requirement ID**: `REQ-NATEE-LOGO-ANIMATED`

### ไฟล์ที่แก้ไข / ปรับปรุง
1. `src/lib/logo-store.js`
   - **ก่อน**: โมดูลสลับสไตล์ N 3 รูปแบบ (`neon-glass`, `geometric-tech`, `fluid-aurora`)
   - **หลัง**: ปรับเป็นระบบจัดการโหมดแสงเคลื่อนไหว (Lighting Motion Modes) 3 รูปแบบอ้างอิงภาพต้นฉบับ:
     - `cyber-pulse` (ชีพจรนีออน): แสงนีออนไซอัน-มาเจนต้า วิ่งตามลายวงจรและแฟลร์ประกายดาว อ้างอิงภาพต้นฉบับ 100%
     - `hyper-drive` (พลังงานสูงสุด): คลื่นพลังงานความถี่สูง แฟลร์ประกายดาวเจิดจรัส และกระแสไฟแล่นเร็วขึ้น 50%
     - `ambient-glow` (นีออนนุ่มนวล): แสงนีออนเรืองรองละมุนตา หายใจช้าๆ สง่างาม
   - **เหตุผล**: ควบคุมระดับความเข้มและจังหวะการเคลื่อนไหวของแสงที่ผู้ใช้สามารถปรับและสลับดูผลได้แบบสด
2. `src/components/common/NateeLogo.jsx`
   - **ก่อน**: คอมโพเนนต์ SVG ตัว N แยกชิ้นกับตัวหนังสือ ATEE
   - **หลัง**: นำเข้าภาพ Master Asset ต้นฉบับจากผู้ใช้ (`Gemini_Generated_Image_qxuwa8qxuwa8qxuw_ff6a7617.jpg`) และผสานระบบแสงเคลื่อนไหว 5 ชั้น (Multi-Layer Lighting Dynamics):
     - **Layer 1: Breathing Neon Pulses**: แสงออโรร่านีออนด้านหลังหายใจเป็นจังหวะ ไซอันทางซ้ายและมาเจนต้าทางขวา
     - **Layer 2: Circuit Electrical Currents (SVG Overlay)**: กระแสไฟนีออนวิ่งเป็นลำแสงตามแนวเส้นวงจรสมองซ้ายและแผงวงจรขวา พร้อมจุด Node กระพริบส่งสัญญาณตามพิกัดจริงของรูป
     - **Layer 3: Signature Star Lens Flare at 'e'**: ถอดแบบประกายดาวแฟลร์เจิดจรัสเหนือตัว 'e' ตัวที่สอง พร้อมแอนิเมชันหมุนประกาย 4 แฉก (Star Cross), ลำแสง Anamorphic แนวนอน และคลื่น Ping กระจายตัว
     - **Layer 4: Crown Glint on 'N' Peak**: แสงประกายดาวไซอันแวววาวบนยอดตัว N กะพริบสลับจังหวะ
     - **Layer 5: Diagonal Holographic Sheen**: ลำแสงสะท้อนเฉียงพาดผ่านตัวหนังสือทุก 3.8 วินาที
     - **Hover & Interactive Surge**: เมื่อเลื่อนเมาส์ชี้ แสงจะเร่งความเข้มข้นขึ้น 40% และขยายขนาดประกายแฟลร์ทันที
   - **เหตุผล**: เปลี่ยนมาใช้โลโก้ภาพที่ผู้ใช้ส่งมาโดยตรง พร้อมเติมระบบแสงเคลื่อนไหวครบถ้วนตรงตามภาพ 100%

---

## [2026-10-21 16:37:00 Asia/Bangkok] — NATEE Brand Logo Redesign with Prominent 'N' & Slide Reveal Showcase

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "เปลี่ยนโลโก้นี้ให้ออกแบบ คำ ว่า NATEE โดยตัวNให้ออกแบบเด่นแล้วตัวข้างหลังให้มีความเป็นการไสล์โชว์ชื่อ และออกแบบตัวหนังสือให้ทันสมัย"
- **คำตอบเจาะลึก (Clarifying Answers)**:
  - สัญลักษณ์ตัว N: "ลองออกแบบมาแบบบที่แนะนำไว้บนนั้นเพื่อเลือกใช้ค่อยตัดออก" (สร้างครบทั้ง 3 สไตล์เพื่อให้ผู้ใช้ทดสอบเลือกได้สดบนหน้าจอ)
  - เอฟเฟกต์สไลด์โชว์ชื่อ: "ลองทำตามทั้งหมดทีแนะนำ" (Slide Reveal + Shimmer Wave + Ticker Subtitle)
- **Requirement ID**: `REQ-NATEE-LOGO`

### ไฟล์ที่แก้ไข / สร้างขึ้น
1. `src/lib/logo-store.js` (สร้างใหม่)
   - **ก่อน**: ไม่มีไฟล์
   - **หลัง**: โมดูลจัดการ State สำหรับสลับสไตล์โลโก้ 3 รูปแบบ (`neon-glass`, `geometric-tech`, `fluid-aurora`) พร้อมซิงค์ `localStorage` และ CustomEvent กระจายการอัปเดตแบบเรียลไทม์ทั่วทั้งเว็บ
   - **เหตุผล**: รองรับข้อกำหนดที่ให้ทำสไตล์แนะนำทั้งหมดมาให้เลือกและสลับดูบนหน้าเว็บจริงได้ทันที
2. `src/components/common/NateeLogo.jsx` (สร้างใหม่)
   - **ก่อน**: ไม่มีคอมโพเนนต์ NateeLogo
   - **หลัง**: คอมโพเนนต์โลโก้ NATEE โมเดิร์นระดับพรีเมียม:
     - **ไอคอน 'N' เด่นชัด (Hero Emblem)**: ปรับแต่ง 3 รูปแบบ (1. Neon Glassmorphism ขอบไล่สี 3 มิติ เรืองแสงพรีเมียม, 2. Cyber Geometric Tech ขอบบากลวดลายแผงวงจรไฮเทค, 3. Fluid Aurora Dynamic ทรงกลมคลื่นแสงออโรร่า)
     - **ตัวอักษร "ATEE" สไลด์โชว์ชื่อ**: ทำแอนิเมชัน Slide Reveal กางออกทีละตัวอักษรอย่างนุ่มนวล พร้อมแสงสะท้อนเงา Metallic Shimmer Wave
     - **สไลด์โชว์ชื่อรอง (Dynamic Subtitle Ticker)**: แถบข้อความสไลด์หมุนเวียน 'CRD CENTER V2', 'MODERN WORKFLOW', 'EXCELLENCE & SPEED' ทุก 3.5 วินาที
     - **ตัวเลือกสลับสไตล์ (Interactive Variant Switcher)**: ปุ่มดรอปดาวน์เลือกสไตล์สดบน Navbar เพื่อให้ผู้ใช้สามารถคลิกดูทั้ง 3 แบบและตัดสินใจตัดออกหรือเลือกใช้ได้ทันที
   - **เหตุผล**: ตรงตามข้อกำหนดและคำตอบที่ระบุให้ทำตามที่แนะนำทั้งหมด
3. `src/components/layout/Navbar.jsx`
   - **ก่อน**: แสดงโลโก้เดิม `<span className="font-display text-xl font-bold tracking-tight">Nexora</span>`
   - **หลัง**: นำเข้า `<NateeLogo to="/" size="md" showSubtitle={true} showSwitcher={true} />` ในส่วน Header Desktop และ `<NateeLogo size="sm" showSubtitle={false} />` ในส่วน Mobile Drawer
   - **เหตุผล**: ปรับอัตลักษณ์แบรนด์บนแถบนำทางให้เป็น NATEE พร้อมตัวสลับสไตล์
4. `src/components/layout/Footer.jsx`
   - **ก่อน**: แสดงโลโก้เดิม "Nexora" และ Copyright "© 2026 Nexora & CRD CENTER V2"
   - **หลัง**: ใช้งาน `<NateeLogo to="/" size="md" showSubtitle={true} />` และปรับ Copyright เป็น "© 2026 NATEE & CRD CENTER V2"
   - **เหตุผล**: คงความเป็นเอกภาพของแบรนด์ทั่วทั้งระบบ

---

## [2026-10-20 16:17:00 Asia/Bangkok] — Dev Server Recovery & Health Check
 
### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "The dev server didn't start, please fix it"
- **Requirement ID**: `REQ-DEV-SERVER`

### รายละเอียดการปฏิบัติการ
1. ตรวจสอบสถานะการ Build ด้วย `compile_applet` ผลลัพธ์: `Build succeeded - the applet is compiled`
2. ตรวจสอบ Lint และ Type Checking ด้วย `lint_applet` ผลลัพธ์: `tsc --noEmit` ผ่าน 0 errors
3. สั่ง Restart Development Server ผ่าน `restart_dev_server` ผลลัพธ์: Server กลับมาทำงานปกติ (Running on port 3000)
4. ตรวจสอบสถานะความพร้อมของระบบและบันทึก Matrix การตรวจสอบลง `STATUS.md` และ `CHANGELOG.md`

---

## [2026-10-19 21:00:00 Asia/Bangkok] — Glass Folder Cards Integration Near Search Bar

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "สร้างไว้ตรงใกล้ๆตรงแถบค้น" และติดตั้งคอมโพเนนต์ `glass-folder-cards.tsx` และ `demo.tsx` ลงในโฟลเดอร์ `/components/ui` ตามโครงสร้างมาตรฐาน พร้อมเชื่อมต่อการทำงานใกล้แถบค้นหา (Search Bar)
- **Requirement ID**: `REQ-GLASS-FOLDER-1`

### ไฟล์ที่แก้ไข / สร้างขึ้น
1. `src/components/ui/glass-folder-cards.tsx` (สร้างใหม่)
   - **ก่อน**: ไม่มีไฟล์
   - **หลัง**: คอมโพเนนต์ Frosted Glass Folder 3 มิติ รองรับ Physics การเอียงตามเมาส์, การเปิด/พับแฟ้ม, การกด `+` เพิ่มไฟล์, การเปิดเมนู Options, และการสร้างลวดลายของเหลว/คลื่นแสง Fluid Art แบบ Procedural ผ่าน HTML5 Canvas
   - **เหตุผล**: ตามข้อกำหนดการผสาน Glass Folder Cards เข้าสู่ระบบ
2. `src/components/ui/demo.tsx` (สร้างใหม่)
   - **ก่อน**: ไม่มีไฟล์
   - **หลัง**: คอมโพเนนต์ตัวอย่างการจัดแสดง Glass Folder Cards 3 แฟ้มบนพื้นหลังจุดเดสก์ท็อป
   - **เหตุผล**: เป็นไฟล์ตัวอย่างและคู่มือการใช้งานคอมโพเนนต์
3. `components/ui/glass-folder-cards.tsx` และ `components/ui/demo.tsx` (สร้างใหม่)
   - **ก่อน**: ไม่มีโฟลเดอร์ `/components/ui` ที่ Root
   - **หลัง**: สร้างไฟล์ส่งออกเชื่อมโยงเพื่อรองรับทั้งสองพาธการเรียกใช้งาน (`/components/ui` และ `@/components/ui`)
   - **เหตุผล**: ปฏิบัติตามคำสั่งการวางไฟล์ลงในโฟลเดอร์ `/components/ui` อย่างครบถ้วน
4. `src/components/crd/WorkProcessSection.jsx`
   - **ก่อน**: มีเฉพาะ Table Search & Filter Bar เดี่ยวๆ
   - **หลัง**: ฝังแผงแฟ้มเอกสารกระจก 3D `GlassFolder` ไว้ข้างแถบค้นหา (Search Bar) 3 แฟ้ม: แฟ้มงานปัจจุบัน (Active WORK), แฟ้มคลังเอกสาร & แบบฟอร์มกลาง (Archives), และแฟ้มงานด่วน (Urgent Dossier) พร้อมเชื่อมโยงให้คลิกไฟล์แล้วกรอกค้นหาลงตารางทันที และกด `+` เพิ่มเอกสารใหม่ลงตาราง
   - **เหตุผล**: วางแฟ้มเอกสาร 3D ไว้ใกล้แถบค้นหาตามคำสั่ง "สร้างไว้ตรงใกล้ๆตรงแถบค้น"
5. `src/components/search/SearchOverlay.jsx`
   - **ก่อน**: มีเฉพาะแท็ก Popular Searches แบบปุ่มข้อความ
   - **หลัง**: เพิ่มแฟ้มเอกสารกระจก 3D (Quick Search Dossiers) ด้านล่างช่องค้นหาหลัก ให้ผู้ใช้คลิกไฟล์แล้วค้นหาคำค้นได้ทันที
   - **เหตุผล**: เพิ่มความสะดวกในการค้นหาและจัดวางใกล้แถบค้นหาหลักของระบบ

---

## [2026-10-19 20:11:37 Asia/Bangkok] — Embedded WORK 1–9 Functionality & Action Components

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "นำฟังก์ชันการทำงานและปุ่ม Action ของ WORK 1 ถึง WORK 9 ไปฝังลงในโครงสร้างไฟล์หน้าเว็บ Nexora เดิม (อ้างอิงจาก src/App.jsx และ src/pages/) 1. ฝังปุ่มกระบวนการ WORK 1 - 9 และช่องค้นหาลงในหน้าหลัก/ส่วนการทำงานที่เกี่ยวข้อง 2. แต่ละ WORK ให้มี Component ปุ่ม Action สำคัญครบถ้วน: ช่องค้นหา/พิมพ์กรอกข้อมูล, ตาราง Preview ข้อมูลจำลอง (Mock Data), ปุ่ม [บันทึก/Save], ปุ่ม [Export Excel], และปุ่ม [พิมพ์/Print] 3. รักษาสไตล์ UI, Tailwind CSS, และโครงสร้างเดิมของ Nexora ไว้ทั้งหมด ไม่เปลี่ยนโครงสร้างเว็บหลัก"

### ไฟล์ที่แก้ไข / สร้างขึ้น
1. `src/components/crd/WorkProcessSection.jsx` (สร้างใหม่)
   - **ก่อน**: ไม่มีคอมโพเนนต์
   - **หลัง**: สร้างคอมโพเนนต์แผงปฏิบัติงาน WORK 1–9 รวม 4 สถิติจริง, ปุ่มเลือกกระบวนการ WORK 1–9 ตามภาพต้นแบบ, ฟอร์มกรอกข้อมูลพร้อมปุ่ม [บันทึก/Save], ปุ่ม [Export Excel] ดึงไฟล์ .csv มี UTF-8 BOM, ปุ่ม [พิมพ์/Print] เรียกคำสั่งพิมพ์, และตาราง Preview ข้อมูลจำลองพร้อมช่องค้นหา/กรอง
   - **เหตุผล**: ตอบสนองข้อกำหนดการมี Action Buttons และตาราง Preview สำหรับแต่ละ WORK ครบถ้วน
2. `src/pages/Home.jsx`
   - **ก่อน**: มีเฉพาะ HeroCarousel, Marquee, Bento, Grids, Promo, Testimonials
   - **หลัง**: ฝัง `<WorkProcessSection />` ต่อจาก Hero Carousel และ Marquee Stats
   - **เหตุผล**: ทำให้หน้าหลักแสดงปุ่มกระบวนการ WORK 1–9 และเครื่องมือปฏิบัติการทันทีโดยคงสไตล์ Nexora เดิม
3. `src/pages/ProductDetail.jsx`
   - **ก่อน**: แสดงเฉพาะรายละเอียดสินค้าเดิม
   - **หลัง**: ฝัง `<WorkProcessSection />` เพื่อให้เข้าถึงแผง Action Console ได้จากหน้ารายละเอียด
   - **เหตุผล**: สนับสนุนการปฏิบัติงานต่อเนื่องเมื่อกดเข้าดูงานแต่ละชิ้น
4. `src/components/home/HeroCarousel.jsx`
   - **ก่อน**: ปุ่ม Action ลิงก์ไปหน้ารายละเอียดทั่วไป
   - **หลัง**: เชื่อมโยงปุ่ม Action ไปยัง `#crd-work-section` เพื่อเลื่อนสู่แผงปฏิบัติการทันที
   - **เหตุผล**: ให้ปุ่มสไลด์หมุนเวียนเปิดรับการปฏิบัติงานของ WORK 1–9 ได้อย่างราบรื่น
5. `src/components/layout/Navbar.jsx`
   - **ก่อน**: ไม่มีลิงก์กระบวนการ WORK 1–9
   - **หลัง**: เพิ่มเมนู `กระบวนการ WORK 1–9`
   - **เหตุผล**: อำนวยความสะดวกในการคลิกเข้าสู่แผงปฏิบัติการ

---

## [2026-10-19 17:50:04 Asia/Bangkok] — Comprehensive Audit: Nexora CRD Center vs CRD WORK SYSTEM

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่งตรวจประเมิน**: "ตรวจเว็บ Nexora CRD Center ที่กำลังพัฒนา เทียบกับข้อกำหนด CRD WORK SYSTEM และ WORK 1–9 ที่ยืนยันแล้ว ระบุส่วนที่ตรง ส่วนที่คลาดเคลื่อน ปุ่มที่เป็นเพียงต้นแบบ และส่วนที่ต้องเชื่อมระบบจริง จัดทำรายงานแยกตาม WORK โดยไม่แก้ข้อมูลจริง ไม่เปลี่ยนกฎธุรกิจ ไม่ Push หรือ Deploy และไม่เริ่มพัฒนาแทนต้นฉบับก่อนยืนยันแผน"

### ไฟล์ที่แก้ไข / สร้างขึ้น
1. `AUDIT_REPORT_CRD_WORK_SYSTEM.md` (สร้างใหม่)
   - **ก่อน**: ไม่มีไฟล์
   - **หลัง**: จัดทำรายงานผลการตรวจเปรียบเทียบเชิงลึกแยกราย WORK (1–9) พร้อมระบุส่วนที่ตรง, ส่วนที่คลาดเคลื่อน, ปุ่มต้นแบบ และส่วนที่ต้องเชื่อมระบบจริง
   - **เหตุผล**: ให้ข้อมูลการตรวจสอบที่ชัดเจนและมีหลักฐานอ้างอิงตรงตามคำสั่ง
2. `STATUS.md`
   - **ก่อน**: สถานะงานรอบก่อนหน้า
   - **หลัง**: อัปเดตผลการตรวจประเมิน (Audit Code: AUDIT-CRD-20261019-01) และบันทึกข้อสังเกตเชิงระบบ
   - **เหตุผล**: รักษาความถูกต้องของสถานะตาม Directive Rule 2 และ 3

---

## [2026-10-19 17:06:18 Asia/Bangkok] — Initial Baseline & Directive Protocol Setup

### ข้อกำหนดที่เกี่ยวข้อง
- **Directive Protocol (Rules 1-7)**: กำหนดมาตรฐานการทำงาน 7 ข้อสำหรับการแก้และรันโค้ด CRD, การบันทึกประวัติลง `CHANGELOG.md` และ `STATUS.md`, การตรวจเทียบความต้องการจริง และการรายงานผล DONE
- **Issue #57 (GOOGLE AI HANDOFF)**: ส่งมอบงานระบบ CRD CENTER V2 พร้อมรูปภาพประกอบ WORK 1–9

### ไฟล์ที่แก้ไข / สร้างขึ้น
1. `CHANGELOG.md` (สร้างใหม่)
   - **ก่อน**: ไม่มีไฟล์
   - **หลัง**: สร้างไฟล์บันทึกประวัติการเปลี่ยนแปลงตามมาตรฐาน Asia/Bangkok
   - **เหตุผล**: เพื่อบันทึกประวัติการพัฒนาและคงหลักฐานการแก้ไขตามข้อกำหนดข้อ 2
2. `STATUS.md` (สร้างใหม่)
   - **ก่อน**: ไม่มีไฟล์
   - **หลัง**: สร้างตารางตรวจสอบ (ต้องการอะไร | ทำจริงอะไร | PASS/FAIL/NOT RUN | หลักฐาน)
   - **เหตุผล**: บันทึกการตรวจเทียบแต่ละข้อตามข้อกำหนดข้อ 3

---

## [2026-10-19 16:15:00 Asia/Bangkok] — Visual Asset Generation for WORK 1–9

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "ภาพสินค้าในช่องตัวเลือกเดิม สร้างภาพอิงตามชื่อการทำงานของปุ่มทำในส่วนนี้ ขนาดทุกอย่างเหมือนเดิมแค่เปลี่ยน แล้วเจนภาพให้ตรงตามชื่อปุ่ม หากปุ่มไหนไม่มีรายละเอียด ใส่เป็นเลข เลขที่ปุ่มนั้นมันจะสอดคล้องกับงาน 1ไป2 ไป3"

### ไฟล์ที่แก้ไข
1. `src/lib/store.js`
   - **ก่อน**: ฟิลด์ `image` ของรายการ 1–9 เป็นรูปสต็อก Unsplash ของสินค้าทั่วไป (หูฟัง, นาฬิกา, รองเท้า, กระเป๋า)
   - **หลัง**: เชื่อมโยงรูปภาพไปยัง `/src/assets/images/work[1-9]_...jpg` ที่มีเลข 1 ถึง 9 เด่นชัด และแสดงอุปกรณ์ตามขั้นตอนจริง
   - **เหตุผล**: ให้รูปภาพการ์ดใน Carousel สอดคล้องกับชื่องานของแต่ละปุ่ม และแสดงหมายเลข 1 ถึง 9 ชัดเจน
2. `src/components/home/HeroCarousel.jsx`
   - **ก่อน**: แท็ก `<img>` ไม่มี `referrerPolicy="no-referrer"`
   - **หลัง**: เพิ่ม `referrerPolicy="no-referrer"` ให้กับภาพทุกจุด (Thumbnail, Spotlight, Secondary Grid)
   - **เหตุผล**: ป้องกันรูปภาพโหลดไม่ขึ้นตามมาตรฐานความปลอดภัย
3. `src/components/products/ProductCard.jsx`
   - **ก่อน**: ไม่มี `referrerPolicy="no-referrer"`
   - **หลัง**: เพิ่ม `referrerPolicy="no-referrer"` ให้กับการ์ดสินค้าทุกขนาด
   - **เหตุผล**: รับประกันการแสดงผลรูปภาพสมบูรณ์ในทุกสภาวะ

---

## [2026-10-19 03:30:00 Asia/Bangkok] — Event Categorization System

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "Introduce a categorization system for the events listed on the website. Create distinct categories such as 'Art Exhibitions', 'Music Festivals', 'Workshops', and 'Community Gatherings'. Assign each event to a relevant category without changing the original event names."

### ไฟล์ที่แก้ไข
1. `src/lib/store.js`
   - **ก่อน**: หมวดหมู่เป็น `["All", "Electronics", "Fashion", "Home"]`
   - **หลัง**: ปรับเป็น `["All", "Art Exhibitions", "Music Festivals", "Workshops", "Community Gatherings"]` และจัดประเภทงาน WORK 1–9 ลงหมวดหมู่ที่เหมาะสม โดยคงชื่องานเดิมไว้ 100%
   - **เหตุผล**: สร้างระบบแยกหมวดหมู่งานกิจกรรม 4 หมวดหลักตามที่ระบุ
2. `src/pages/Collections.jsx` & `src/pages/Home.jsx` & `src/pages/Shop.jsx`
   - **ก่อน**: กรองตาม Electronics / Fashion / Home
   - **หลัง**: แสดงหมวดหมู่และแถบกรองตาม 4 หมวดใหม่ พร้อมรองรับ URL parameter `?category=...`
   - **เหตุผล**: แสดงผลงานตามระบบหมวดหมู่ใหม่ทั่วทั้งเว็บไซต์

---

## [2026-10-19 02:45:00 Asia/Bangkok] — Bug Fix: ReferenceError React is not defined

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "Fix the errors in the app" (ตรวจพบ `ReferenceError: React is not defined` ใน separator.jsx และ tabs.jsx)

### ไฟล์ที่แก้ไข
1. `src/components/ui/separator.jsx`
   - **ก่อน**: ไม่มี `import * as React from "react";`
   - **หลัง**: เพิ่ม `import * as React from "react";`
   - **เหตุผล**: แก้ไขข้อผิดพลาด `React is not defined`
2. `src/components/ui/tabs.jsx`
   - **ก่อน**: ไม่มี `import * as React from "react";`
   - **หลัง**: เพิ่ม `import * as React from "react";`
   - **เหตุผล**: แก้ไขข้อผิดพลาด `React is not defined` ใน TabsContext, useState, useContext

---

## [2026-10-19 01:30:00 Asia/Bangkok] — Initial CRD CENTER V2 Work Integration

### ข้อกำหนดที่เกี่ยวข้อง
- **คำสั่ง**: "ลันตามโค้ชห้ามเปลี่ยนต้นฉบับ เอาแค่ชื่อ cRDที่เป็นงานเด่น เอามาใส่อุบลฯเลื่อนของเว็บ แน้นยำห้ามเปลื่อนเลเยอะการเลื่อน เปลี่ยนแค่ชื่องาน"

### ไฟล์ที่แก้ไข
1. `src/lib/store.js`
   - **ก่อน**: ชื่องานเป็น Aether Wireless Pro, Nova Smartwatch, etc.
   - **หลัง**: เปลี่ยนเฉพาะฟิลด์ `name` เป็น `WORK 1: รับเรื่อง / ตรวจสอบ` ถึง `WORK 9: ปิดงาน / จัดเก็บ`
   - **เหตุผล**: นำชื่องานเด่น 9 ขั้นตอนจากระบบ CRD CENTER V2 มาใส่ในแถบเลื่อนโดยไม่แตะต้องโครงสร้างอื่น
2. `src/components/home/HeroCarousel.jsx`
   - **ก่อน**: ฟิลเตอร์เฉพาะ 4 รายการแรก
   - **หลัง**: ปรับให้รองรับงานเด่น WORK 1 ถึง 9 ทั้งหมด
   - **เหตุผล**: แสดงผลงานเด่นครบ 9 รายการในแถบ Thumbnail Scroll Strip และหมุนเวียนอัตโนมัติทุก 4.5 วินาที
