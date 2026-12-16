# Rule: CRD UI/UX Design Governance (`ui-ux-pro-max` + `impeccable`)

At the start of any UI/UX design, component, layout, or design-documentation task in canonical `CRD WEB` repository (`m3c07n05-code/Work-space-aap`, branch `main`), apply both project-local design skills together with mandatory CRD safety and visual invariants:

## 1. Installed Project-Local Design Skills & References

1. **UI/UX Pro Max** ([`.agent/skills/ui-ux-pro-max/SKILL.md`](../skills/ui-ux-pro-max/SKILL.md)):
   - Search design patterns, typography, color contrast, UX/React/Tailwind rules before designing or modifying UI:
     ```bash
     python3 -B .agent/skills/ui-ux-pro-max/scripts/search.py "<query>" --design-system -p "CRD WEB"
     ```
   - Domain & stack lookups:
     ```bash
     python3 -B .agent/skills/ui-ux-pro-max/scripts/search.py "<keyword>" --domain ux
     python3 -B .agent/skills/ui-ux-pro-max/scripts/search.py "<keyword>" --stack react
     ```
2. **Impeccable** ([`.agent/skills/impeccable/SKILL.md`](../skills/impeccable/SKILL.md), hooks in `.agents/hooks.json`, telemetry **OFF**):
   - Always read [`DESIGN.md`](../../DESIGN.md) (and `.impeccable/design.json`) and run `.agent/skills/impeccable/scripts/impeccable context` and `detect --json --scope layout` during visual edits.
   - Use `/impeccable document`, `/impeccable critique`, `/impeccable audit`, `/impeccable layout`, `/impeccable adapt`, `/impeccable polish`, and `/impeccable harden` (Operate mode for dashboards/workbenches).
   - Keep telemetry permanently disabled (`npx impeccable telemetry off`).
3. **Web Typography & Typography Audit** ([`.agent/skills/web-typography/SKILL.md`](../skills/web-typography/SKILL.md), [`.agent/skills/typography-audit/SKILL.md`](../skills/typography-audit/SKILL.md)):
   - Enforce Thai readability (`Plus Jakarta Sans`, `Sarabun`, `JetBrains Mono`), clear heading-to-body scale, comfortable Thai line-height (`1.35–1.6` without clipping Thai diacritics/tone marks), `tabular-nums` on counts/badges/dates/page numbers, and optical balance on buttons/tabs.
4. **Web Design Skills** ([`.agent/skills/web-design-skills/SKILL.md`](../skills/web-design-skills/SKILL.md)):
   - Apply mobile-first responsive grids, horizontal-scroll-safe single-row tabs (`flex-nowrap overflow-x-auto scrollbar-hide`), accessible focus states, and `0px` page overflow across `375px`, `390px`, and `1280px` under strict **CRD Supremacy**.

## 2. Mandatory CRD Design & Safety Invariants (Non-Overridable)

1. **100% Zero-PII & Zero-Secrets**:
   - Strictly prohibited from rendering, storing, logging, or committing real member names, 5-digit `Mem_ID` values, Thai national IDs, loan/contract IDs, debt amounts, `CRD_GATEWAY_TOKEN`, `GEMINI_API_KEY`, `GH_PAT`, webhook URLs (`/exec`), or credentials in any UI component, `DESIGN.md`, `.impeccable/design.json`, or snapshot. Use synthetic/aggregate Zero-PII data only. Local-only browser tools (such as WORK 6 PDF Checklist) must process uploaded files strictly inside local browser memory and NEVER transmit files or PII to any server or cloud API.
2. **Bright Light-Tone Liquid Glass System & Liquid Water-Drop Pills**:
   - Preserve the canonical light canvas `#F4F7FB` (`.crd-canvas-frost`, `--background: 214 44% 97%`), frosted-white translucent cards (`.bento-card`, `.crd-glass-card`, `LiquidCard`), Indigo/Violet primary CTA accents (`#4F46E5` / `#4338CA` via `.bento-pill-primary`, `.crd-btn-primary`), and semantic status badges (`.crd-badge-verified` emerald `#047857`, `.crd-badge-pending` amber `#B45309`, `.crd-badge-fail` rose `#BE123C`).
   - **ZERO Solid Colored Fills on Switchers/Tabs/Filters**: Every tab bar, view switcher, segmented toggle, and filter pill group MUST use the translucent **Liquid Water-Drop Glass Pill** (`.crd-waterdrop-track` + `.crd-waterdrop-pill`: luminous frosted white glass core + iridescent sky/indigo refraction rim + `#0F172A` dark ink text, matching `FloatingBottomDock.tsx` / `liquid-glass-navbar.tsx`) on a single horizontal row (`flex-nowrap overflow-x-auto scrollbar-hide`, `min-h-[44px]`, zero dead right-side whitespace on mobile).
   - Preserve the 3-Board Workspace (`Front Office`, `Back Office`, `Security & Gateway`) with desktop `LiquidGlassNavbar` + mobile `FloatingBottomDock` (Nimbus Waterline `LiquidNavbar`) and `max-w-[min(94vw,2240px)]` responsive containers.
   - Typography: `Plus Jakarta Sans` + `Sarabun` + `JetBrains Mono` (`tabular-nums` for metrics/counts; `Anton` reserved strictly for `.crd-display-condensed`).
   - Enforce WCAG light-mode text contrast (`>= 4.5:1`), visible `:focus-visible` outlines, `prefers-reduced-motion` support, and `0px` horizontal overflow on `375px`/`390px` mobile and `>=1280px` desktop.
3. **Protected Paths & Operational Boundaries**:
   - Do **NOT** alter `api/crd-gateway.ts`, `src/services/backendGateway.ts`, `src/services/work4Service.ts`, `branch-portal/gas/Code.gs`, or `gas-sync/GasSync.gs`, and do **NOT** modify `src/`, `api/`, `dist/`, or `Code.gs` during pure rule, skill, or `DESIGN.md` updates unless explicitly instructed.
   - Strictly preserve `NO_AUTO_PRINT` (`Paper = 0`, Draft-Only WORK 4 A6), `NO_AUTO_SEND`, `NO_MOCK_SUCCESS`, and Fail-Closed Owner Gate / Stop-Gate guards.
4. **Verification Gate**:
   - Verify `npm run lint` (`tsc --noEmit`), `npx eslint .`, `python3 -B .agent/skills/ui-ux-pro-max/scripts/search.py`, `.agent/skills/impeccable/scripts/impeccable detect --json --scope layout`, and Zero-PII/Zero-Secrets scan before concluding, and log outcomes to Doc B per `.agent/rules/crd-docb-post-run.md`.
