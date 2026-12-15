# Rule: CRD UI/UX Design Governance (`ui-ux-pro-max` + `impeccable`)

At the start of any UI/UX design, component, layout, or design-documentation task in canonical `CRD WEB` repository (`m3c07n05-code/Work-space-aap`, branch `main`), apply both project-local design skills together with mandatory CRD safety and visual invariants:

## 1. Installed Project-Local Design Skills & References

1. **UI/UX Pro Max** ([`.agent/skills/ui-ux-pro-max/SKILL.md`](../skills/ui-ux-pro-max/SKILL.md)):
   - Search design patterns, typography, color contrast, UX/React/Tailwind rules before designing or modifying UI:
     ```bash
     python3 .agent/skills/ui-ux-pro-max/scripts/search.py "<query>" --design-system -p "CRD WEB"
     ```
   - Domain & stack lookups:
     ```bash
     python3 .agent/skills/ui-ux-pro-max/scripts/search.py "<keyword>" --domain ux
     python3 .agent/skills/ui-ux-pro-max/scripts/search.py "<keyword>" --stack react
     ```
2. **Impeccable** ([`.agent/skills/impeccable/SKILL.md`](../skills/impeccable/SKILL.md), hooks in `.agents/hooks.json`, telemetry **OFF**):
   - Always read [`DESIGN.md`](../../DESIGN.md) (and `.impeccable/design.json`) and run `.agent/skills/impeccable/scripts/impeccable context` before visual edits.
   - Use `/impeccable document`, `/impeccable critique`, `/impeccable audit`, `/impeccable polish`, `/impeccable harden`, and `/impeccable adapt` (Operate mode for dashboards/workbenches).
   - Keep telemetry permanently disabled (`npx impeccable telemetry off`).

## 2. Mandatory CRD Design & Safety Invariants (Non-Overridable)

1. **100% Zero-PII & Zero-Secrets**:
   - Strictly prohibited from rendering, storing, logging, or committing real member names, 5-digit `Mem_ID` values, Thai national IDs, loan/contract IDs, debt amounts, `CRD_GATEWAY_TOKEN`, `GEMINI_API_KEY`, `GH_PAT`, webhook URLs (`/exec`), or credentials in any UI component, `DESIGN.md`, `.impeccable/design.json`, or snapshot. Use synthetic/aggregate Zero-PII data only.
2. **Bright Light-Tone Liquid Glass System**:
   - Preserve the canonical light canvas `#F4F7FB` (`.crd-canvas-frost`, `--background: 214 44% 97%`), frosted-white translucent cards (`.bento-card`, `.crd-glass-card`, `LiquidCard`), Indigo/Violet primary accents (`#4F46E5` / `#4338CA` via `.bento-pill-primary`, `.crd-btn-primary`), and semantic status badges (`.crd-badge-verified` emerald `#047857`, `.crd-badge-pending` amber `#B45309`, `.crd-badge-fail` rose `#BE123C`).
   - Preserve the 3-Board Workspace (`Front Office`, `Back Office`, `Security & Gateway`) with desktop `LiquidGlassNavbar` + mobile `FloatingBottomDock` (Nimbus Waterline `LiquidNavbar`) and `max-w-[min(94vw,2240px)]` responsive containers.
   - Typography: `Plus Jakarta Sans` + `Sarabun` + `JetBrains Mono` (`tabular-nums` for metrics/counts; `Anton` reserved strictly for `.crd-display-condensed`).
   - Enforce WCAG light-mode text contrast (`>= 4.5:1`), visible `:focus-visible` outlines, `prefers-reduced-motion` support, and `0px` horizontal overflow on `390px` mobile and `>=1280px` desktop.
3. **Protected Paths & Operational Boundaries**:
   - Do **NOT** modify `src/`, `api/`, `dist/`, or `Code.gs` (`branch-portal/gas/Code.gs`, `gas-sync/GasSync.gs`) during rule, skill, or `DESIGN.md` updates unless explicitly instructed for feature implementation.
   - Strictly preserve `NO_AUTO_PRINT` (`Paper = 0`, Draft-Only WORK 4 A6), `NO_AUTO_SEND`, `NO_MOCK_SUCCESS`, and Fail-Closed Owner Gate / Stop-Gate guards.
4. **Verification Gate**:
   - Verify `npm run lint` (`tsc --noEmit`), `npx eslint .`, `python3 .agent/skills/ui-ux-pro-max/scripts/search.py`, and Zero-PII/Zero-Secrets scan before concluding, and log outcomes to Doc B per `.agent/rules/crd-docb-post-run.md`.
