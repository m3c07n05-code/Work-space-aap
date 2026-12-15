---
name: CRD WEB Operational & AI Suite
description: Bright Light-Tone Liquid Glass 3-Board Operational Workbench for WORK 1–9, Google Workspace, GAS Gateway, and Zero-PII Analytics
colors:
  frost-canvas: "#f4f7fb"
  frost-surface: "#f9fbfe"
  frost-deep: "#eef3fa"
  surface-white: "#ffffff"
  indigo-core: "#4f46e5"
  indigo-deep: "#4338ca"
  indigo-light: "#4f7cff"
  indigo-ink: "#1e1b4b"
  sky-refract: "#00a2ff"
  ink-slate: "#0f172a"
  ink-body: "#334155"
  emerald-verified: "#047857"
  amber-pending: "#b45309"
  rose-fail: "#be123c"
  dark-canvas: "#020617"
typography:
  condensed-display:
    fontFamily: "Anton, Impact, 'Plus Jakarta Sans', Sarabun, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.02em"
  display:
    fontFamily: "'Plus Jakarta Sans', Sarabun, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Plus Jakarta Sans', Sarabun, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
  title:
    fontFamily: "'Plus Jakarta Sans', Sarabun, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "'Plus Jakarta Sans', Sarabun, Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'JetBrains Mono', ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
rounded:
  md: "12px"
  lg: "16px"
  xl: "24px"
  bento: "28px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.indigo-core}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-body}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  card-bento:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-slate}"
    rounded: "{rounded.bento}"
    padding: "24px"
  pill-navbar:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-slate}"
    rounded: "{rounded.pill}"
    padding: "5px"
    height: "54px"
  modal-panel:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-slate}"
    rounded: "{rounded.xl}"
    padding: "24px"
---

# Design System: CRD WEB Operational & AI Suite

## Overview

**Creative North Star: "Luminous Frost Workbench"**

CRD WEB is an Operate-mode console (`WORK 1–9`, `WORK 4` A6 Studio, 10 Branch Hubs, GAS Engine, and Fail-Closed Gateway). Ice-white frosted panels float over `#f4f7fb` with indigo and sky-blue refractions for high daytime scanability.

`src/App.tsx` and `src/components/gateway/CrdCategoryWorkspace.tsx` open directly into the 3-Board Workspace (`Front Office`, `Back Office`, `Security & Gateway`) with WebGL `LiquidNavbar` pills, tabular numerals, Fail-Closed status pills (`พร้อมใช้`/`รอยืนยัน`/`ล็อกอยู่`), 100% Zero-PII/Zero-Secrets, and Draft-Only print safety (`Paper = 0`).

**Key Characteristics:**
- Light-Frost canvas (`#f4f7fb`/`#f9fbfe`/`#eef3fa`) with `.bento-card` surfaces (`rgba(255,255,255,0.86)`).
- Nimbus `LiquidNavbar` & `LiquidToggle` (WebGL refraction + CSS fallback).
- Two-tier pills: Indigo Primary (`#4f46e5`) and Frosted Secondary (`rgba(255,255,255,0.82)`).
- Semantic status polarity (`#047857`/`#b45309`/`#be123c`) synced via `useCrdGateSync`.
- Wide desktop (`max-w-[min(94vw,2240px)]`) and `0px`-overflow mobile (`390px`).

## Colors

Tokens in `src/index.css`:
- **Primary & Secondary:** Indigo Core (`#4f46e5`), Indigo Deep (`#4338ca`), Indigo Light (`#4f7cff`), Indigo Ink (`#1e1b4b`), Sky Refract (`#00a2ff`).
- **Neutral:** Frost Canvas (`#f4f7fb`), Frost Surface (`#f9fbfe`), Frost Deep (`#eef3fa`), Surface White (`#ffffff`), Ink Slate (`#0f172a`), Ink Body (`#334155`), Dark Canvas (`#020617`).
- **Semantic:** Emerald Verified (`#047857`), Amber Pending (`#b45309`), Rose Fail (`#be123c`).

**The Light-First Contrast Rule.** Frosted cards use `#0f172a` or `#334155` (`>= 4.5:1`), never low-contrast grays.
**The Semantic Polarity Rule.** Emerald, Amber, and Rose are reserved strictly for operational/security badges.

## Typography

`Plus Jakarta Sans` + `Sarabun` (`Inter` fallback) for Latin + Thai clarity, `JetBrains Mono` (`tabular-nums`) for KPIs/timestamps, `Anton` for `.crd-display-condensed` (`2.5rem`, `0.92` lh). Headings use `Display`/`Headline` (`1.25rem`/`1.125rem`, `700`), tabs use `Title` (`1rem`/`14px–15px`), prose uses `Body` (`0.875rem`), badges/metrics use `Label` (`0.75rem`).

## Layout

- **3-Board Shell:** Direct entry to `Front Office`, `Back Office`, `Security & Gateway` (no splash/login gates).
- **Containers:** `max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10` across `LiquidGlassNavbar.tsx`, boards, `Footer.jsx`; `104px` desktop top offset; `64px` top and `calc(7rem + env(safe-area-inset-bottom))` bottom offset (`FloatingBottomDock.tsx`).
- **Grids:** `xl:grid-cols-12` (`4/8`, `7/5`, `8/4`), `grid-cols-2 lg:grid-cols-4` KPIs, `md:grid-cols-2`/`lg:grid-cols-5` branches (`0px` overflow `390px`–`1920px+`).

## Elevation & Depth

Light-frost layering (`backdrop-filter: blur(10px–18px)`), `1px` white inner highlights, cool-slate shadows (`src/components/ui/liquid-glass-card.tsx`, `src/components/ui/modal-shell.tsx`):
- **Bento Resting / Hover:** `0 12px 32px -12px rgba(15,23,42,0.07), inset 0 1px 0 rgba(255,255,255,0.98)` / `0 14px 34px rgba(79,70,229,0.09)`.
- **Top Capsule / Modal:** `0 14px 38px -10px rgba(15,23,42,0.12)` / `0 24px 64px rgba(15,23,42,0.16)`.

**The Specular Rim Rule.** Frosted cards/capsules pair a `1px` white border (`rgba(255,255,255,0.94)`) with an inset `1px` top highlight.

## Shapes

`28px` radius on `.bento-card`, `16px` (`rounded-2xl`) nested panels, `12px` (`rounded-xl`) rows, `9999px` pills on buttons/chips/navbar/`LiquidToggle`, `24px` (`rounded-3xl`) `ModalShell` (`w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh]`).

## Components

- **Liquid Pills (`.bento-pill-primary`/`.crd-btn-primary`, `.bento-pill-btn`/`.crd-btn-secondary`):** `9999px`, `44px` height, `-1px` hover lift, `scale(0.975)` press.
- **Bento & Liquid Cards (`.bento-card`/`.crd-glass-card`/`LiquidCard`):** `28px`/`16px` radius, `20px–28px` padding, `rgba(255,255,255,0.86)` fill.
- **Nimbus `LiquidNavbar` & `FloatingBottomDock`:** `src/components/ui/liquid-glass-navbar.tsx`, WebGL water-drop + `.nimbus-drop` fallback, `NimbusIcons`, `#00a2ff` focus ring.
- **Badges, `ModalShell`, & Panels:** `.crd-badge-*` chips, `Escape` modals, `Work1Board`, `Work1ResolutionExplorer`, `Work4A6PreviewPanel` (`105×148mm` Draft-Only `NO_AUTO_PRINT`).

## Do's and Don'ts

### Do:
- **Do** preserve `#f4f7fb` light-frost canvas (`.crd-canvas-frost`) and `#ffffff` translucent `.bento-card` surfaces.
- **Do** use `tabular-nums` and `JetBrains Mono` for KPI counts, round IDs, timestamps, and latency readouts.
- **Do** enforce `100%` Zero-PII/Zero-Secrets across UI, `DESIGN.md`, and `.impeccable/design.json` (synthetic `00001–00003` only).
- **Do** ensure `cursor-pointer`, `44px` touch targets, `:focus-visible`, `prefers-reduced-motion`, `min-w-0`, and `overflow-x-auto` on `<pre>`.

### Don't:
- **Don't** use dark-first backgrounds, neon glows, or `bg-white/10` low-contrast glass cards.
- **Don't** use raw emoji as UI icons—use Lucide SVG or `NimbusIcons`.
- **Don't** duplicate `<Work1KpiStrip />`, enable auto-print (`Paper > 0`), or add splash/login gates.
- **Don't** render real member names, 5-digit `Mem_ID`, Thai national IDs, loan IDs, tokens, or `/exec` URLs.
- **Don't** modify `src/`, `api/`, `dist/`, or `Code.gs` during pure design-doc or rule tasks.
