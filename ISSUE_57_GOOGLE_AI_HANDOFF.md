# Issue #57 — GOOGLE AI HANDOFF: CRD CENTER V2 & Nexora Integration

**Status**: Open & Ready for Analysis  
**Repository**: CRD Center / Nexora E-Commerce & Workflow App  
**Issue Number**: #57  
**Type**: Google AI Handoff & Architecture Review  
**Labels**: `google-ai-handoff`, `crd-center-v2`, `workflow-system`, `verified-ready`

---

## 1. Executive Summary

This handoff document consolidates the complete state of the **Nexora & CRD CENTER V2** integration. The application serves as an elevated, high-performance marketplace and procedural tracking platform, featuring:
1. **Preserved Original Carousel Layout & Mechanics**: An interactive top horizontal thumbnail carousel with smooth transitions, 4.5s auto-scroll, manual chevron controls, and dynamic spotlight displays.
2. **Prominent Work Item Integration**: Products 1 through 9 have been mapped to **WORK 1 to WORK 9** from the official CRD CENTER V2 specification.
3. **Number-Correlated Generated Visual Assets**: All previous placeholder stock photography for WORK 1–9 has been replaced with 9 custom-generated 3D isometric operational scenes featuring prominent badge numbering (1 to 9), standardized color palettes, and workflow-specific equipment.
4. **Distinct Event Categorization System**: All items across the platform are categorized into:
   - `Workshops`
   - `Art Exhibitions`
   - `Music Festivals`
   - `Community Gatherings`

---

## 2. Work Item & Asset Inventory (WORK 1 – 9)

| Stage | Official Name | Category | Badge / Number | Generated Asset Path | Visual Subject |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **WORK 1** | `WORK 1: รับเรื่อง / ตรวจสอบ` | `Workshops` | 1 (Blue) | `/src/assets/images/work1_intake_verify_1792401143491.jpg` | Digital intake station, scanner, official stamps & verified clipboard |
| **WORK 2** | `WORK 2: จัดเตรียมข้อมูล` | `Workshops` | 2 (Green) | `/src/assets/images/work2_data_prepare_1792401158704.jpg` | Data preparation desk, organized file binders, digital spreadsheets |
| **WORK 3** | `WORK 3: จัดทำเอกสาร` | `Art Exhibitions` | 3 (Amber) | `/src/assets/images/work3_doc_create_1792401176509.jpg` | Administrative drafting desk, contract signing tablet, formal legal briefs |
| **WORK 4** | `WORK 4: ตรวจสอบความถูกต้อง` | `Workshops` | 4 (Cyan) | `/src/assets/images/work4_verify_audit_1792401194775.jpg` | Precision holographic checkmark seal, magnifying glass, approved stamp |
| **WORK 5** | `WORK 5: (พักไว้)` | `Community Gatherings` | 5 (Silver/Gray) | `/src/assets/images/work5_paused_stage_1792401209797.jpg` | Secure holding vault, paused indicator, archival temporary storage |
| **WORK 6** | `WORK 6: Checklist & ตรวจเอกสาร` | `Workshops` | 6 (Cobalt) | `/src/assets/images/work6_checklist_doc_1792401229052.jpg` | Multi-page PDF checklist, digital compliance dashboard, audit team |
| **WORK 7** | `WORK 7: เสนอ / ส่งต่อ` | `Community Gatherings` | 7 (Emerald) | `/src/assets/images/work7_send_forward_1792401246388.jpg` | Submission dispatch routes, paper airplane logistics, envelope handoff |
| **WORK 8** | `WORK 8: รอผล / ติดตาม` | `Community Gatherings` | 8 (Crimson) | `/src/assets/images/work8_tracking_status_1792401264080.jpg` | Milestone timeline screen, hourglass tracking status, executive review |
| **WORK 9** | `WORK 9: ปิดงาน / จัดเก็บ` | `Community Gatherings` | 9 (Purple/Gold) | `/src/assets/images/work9_archive_close_1792401280723.jpg` | Digital vault storage, project completion certificate, gold shield #9 |

---

## 3. Technical Architecture & File Map

```
/
├── ISSUE_57_GOOGLE_AI_HANDOFF.md    # This handoff issue specification
├── index.html                       # HTML5 entry with synced metadata
├── metadata.json                    # App definition: Nexora CRD Center
├── package.json                     # React 19, Vite, Tailwind v4, Framer Motion
├── src/
│   ├── main.tsx                     # React client mount point
│   ├── App.jsx                      # App router & layout container
│   ├── index.css                    # CSS variables, typography, custom scrollbars
│   ├── lib/
│   │   ├── store.js                 # Central store (WORK 1–9 items, categories, cart/wishlist)
│   │   ├── utils.js                 # Helper utilities (cn, isIframe)
│   │   └── query-client.js          # TanStack query client
│   ├── assets/images/               # Generated 3D isometric operational assets
│   ├── components/
│   │   ├── layout/                  # Navbar, Footer, AppLayout
│   │   ├── home/                    # HeroCarousel (zero layout modification), Bento, Grids
│   │   ├── products/                # ProductCard, ProductCarousel
│   │   ├── cart/ & search/          # CartDrawer, SearchOverlay
│   │   └── ui/                      # Button, Badge, Sheet, Separator, Tabs, Select, Input
│   └── pages/                       # Home, Shop, ProductDetail, Collections, Deals, About, Account
```

---

## 4. Key Rules Enforced

1. **Zero Layout Distortion**: The Hero Carousel structure, responsive grid sizing, Framer Motion transitions, and 4.5s interval are preserved without layout regressions.
2. **Sequential Stage Numbering**: Numbers 1 through 9 are explicitly featured in both the textual titles and visual generated images to ensure chronological progression (1 $\to$ 2 $\to$ 3 ... $\to$ 9).
3. **No Broken Images**: Every image element specifies `referrerPolicy="no-referrer"` with descriptive `alt` tags and local high-resolution asset resolution.
4. **Accessibility & Clean Architecture**: All UI components are verified under TypeScript `tsc --noEmit` and Vite build without runtime warnings.

---

## 5. Verification & Testing Log

- **Compile Status**: Passed (`npm run build` / `compile_applet` clean exit).
- **Linter Status**: Passed (`npm run lint` / `tsc --noEmit` 0 errors).
- **Dev Server**: Running on port 3000.
