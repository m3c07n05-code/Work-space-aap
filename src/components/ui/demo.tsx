"use client";

import { TiltedGridHero } from "@/components/ui/tilted-grid-hero";
import GlassFolder from "@/components/ui/glass-folder-cards";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";

export function ThemeSwitchDemo() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background transition-colors">
      <AnimatedThemeToggler />
    </div>
  );
}

// Workflow Cartoon Images (WORK 1 to WORK 9 according to the workflow plan)
export const TILTED_GRID_DEMO_IMAGES = [
  {
    src: "/src/assets/images/work1_anime_intake_1792659226959.jpg",
    alt: "WORK 1 รับเรื่อง / ตรวจสอบ",
  },
  {
    src: "/src/assets/images/work2_anime_data_prep_1792659228486.jpg",
    alt: "WORK 2 จัดเตรียมข้อมูล",
  },
  {
    src: "/src/assets/images/work3_anime_doc_create_1792659229656.jpg",
    alt: "WORK 3 จัดทำเอกสาร",
  },
  {
    src: "/src/assets/images/work4_anime_audit_verify_1792659230173.jpg",
    alt: "WORK 4 ตรวจสอบความถูกต้อง",
  },
  {
    src: "/src/assets/images/work5_anime_pause_hold_1792659232248.jpg",
    alt: "WORK 5 (พักไว้)",
  },
  {
    src: "/src/assets/images/work6_anime_checklist_doc_1792659234006.jpg",
    alt: "WORK 6 Checklist & ตรวจเอกสาร",
  },
  {
    src: "/src/assets/images/work7_anime_send_forward_1792659233438.jpg",
    alt: "WORK 7 เสนอ / ส่งต่อ",
  },
  {
    src: "/src/assets/images/work8_anime_tracking_status_1792659235260.jpg",
    alt: "WORK 8 รอผล / ติดตาม",
  },
  {
    src: "/src/assets/images/work9_anime_archive_close_1792659236644.jpg",
    alt: "WORK 9 ปิดงาน / จัดเก็บ",
  },
];

export default function TiltedGridHeroDemo() {
  return (
    <TiltedGridHero
      images={TILTED_GRID_DEMO_IMAGES}
      className="h-[560px] w-full rounded-lg border border-border bg-background"
    >
      <div className="relative z-10 flex h-full flex-col items-center justify-between py-12 text-center">
        <div className="px-6">
          <h1 className="text-balance text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
            Every frame,
            <br />
            brought into focus.
          </h1>
        </div>
        <p className="max-w-md text-balance px-6 text-sm text-muted-foreground">
          Images curve in from one edge, flatten out at the centre, then fade
          away round the other.
        </p>
      </div>
    </TiltedGridHero>
  );
}

export function GlassFolderCardsDemo() {
  return (
    <div
      className="relative flex w-full flex-col items-center justify-center overflow-hidden bg-background px-6 py-16"
      style={{ minHeight: "100svh" }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-foreground opacity-[0.13]"
        style={{
          backgroundImage: "radial-gradient(currentColor 1.1px, transparent 1.4px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="relative grid max-w-[1180px] grid-cols-1 items-end justify-items-center gap-x-14 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
        <GlassFolder label="My Files" art="aurora" seed={3} appearDelay={0} />
        <GlassFolder
          label="Archives"
          art="none"
          action="more"
          labelPlacement="top-left"
          appearDelay={140}
          files={[
            { name: "Lookbook 2024", meta: "38 images", art: "dusk" },
            { name: "Invoices", meta: "12 PDFs" },
            { name: "Shoot — Lisbon", meta: "RAW · 2.1 GB", art: "ember" },
            { name: "Contract.pdf", meta: "PDF · 320 KB" },
          ]}
          menu={[{ label: "Rename" }, { label: "Share…" }, { label: "Move to Trash", danger: true }]}
        />
        <GlassFolder
          label="My Files"
          meta="Wed 19 Aug"
          tone="dark"
          art="ember"
          seed={11}
          action="none"
          labelPlacement="top-right"
          appearDelay={280}
          files={[
            { name: "Stills", meta: "64 images", art: "verdant" },
            { name: "Edit notes", meta: "TXT · 4 KB" },
            { name: "Grade v3", meta: "DRX · 18 MB", art: "aurora" },
          ]}
        />
      </div>
    </div>
  );
}

export function LiquidMetalButtonDemo() {
  return (
    <div className="flex flex-col items-center justify-center gap-8 p-8">
      <div className="flex items-center gap-8">
        <LiquidMetalButton label="Get Started" />
        <LiquidMetalButton viewMode="icon" />
      </div>
    </div>
  );
}
