import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  Cpu,
  Layers,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { LiquidNavbar, NimbusIcons, type LiquidNavItem } from '@/components/ui/liquid-glass-navbar';
import type { CrdGatewayCategory } from '@/lib/workspace-ui-store';

export type { CrdGatewayCategory };

export interface PendulumWipeHeroProps {
  activeCategory: CrdGatewayCategory;
  onSelectCategory: (category: CrdGatewayCategory, options?: { scrollToWorkspace?: boolean }) => void;
  gatewayStatusLabel?: string;
  manifestUpdatedAt?: string | null;
  onJumpToSection?: () => void;
}

interface CategoryDescriptor {
  id: CrdGatewayCategory;
  index: string;
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  thaiTitle: string;
  description: string;
  surface: 'ink' | 'bone';
  realModules: string[];
  guardBadges: string[];
  kpiLeft: { label: string; value: string };
  kpiRight: { label: string; value: string };
}

const CATEGORIES: Record<CrdGatewayCategory, CategoryDescriptor> = {
  frontend: {
    id: 'frontend',
    index: '01',
    eyebrow: 'OPERATIONS & WORK · CRD WEB WORKSPACE',
    headlineTop: 'FRONT-END',
    headlineBottom: 'WORK 1–9 OPS',
    thaiTitle: 'ปฏิบัติการ Front-End, WORK 1–9, WORK 4 A6 & Backup',
    description:
      'ศูนย์ปฏิบัติการจริงแยกจากระบบเครื่องยนต์หลังบ้าน: ตาราง Dual-Key 13 คอลัมน์, WORK 1–9 Simulator, WORK 4 A6 Preview (NO_AUTO_PRINT), Google Drive 16 โฟลเดอร์, OneDrive 10 สาขา และ Gmail Draft-Only (NO_AUTO_SEND)',
    surface: 'ink',
    realModules: [
      'WORK 1–9 Isolated Panel & Simulator',
      'WORK 4 A6 (105x148mm) · NO_AUTO_PRINT',
      'Google Drive 16 Folders & GlassFolders',
      'Branch & OneDrive 10 สาขา · Draft-Only Guard',
    ],
    guardBadges: ['ZERO-PII 100%', 'NO_AUTO_PRINT (PAPER=0)', 'NO_AUTO_SEND (DRAFT ONLY)'],
    kpiLeft: { label: 'LIVE STREAMS', value: 'WORK 1–9 · 10 BRANCHES' },
    kpiRight: { label: 'SAFETY STATE', value: 'NO_AUTO_PRINT / DRAFT' },
  },
  backend: {
    id: 'backend',
    index: '02',
    eyebrow: 'ENGINE & SCRIPTS · SMART FIRST SCRIPT STUDIO',
    headlineTop: 'BACK-END',
    headlineBottom: 'SCRIPT ENGINE',
    thaiTitle: 'เครื่องยนต์ Back-End, Smart First Script & AI Pipeline',
    description:
      'แยกส่วนควบคุมสคริปต์และเครื่องยนต์ล้วน: เริ่มจากวิเคราะห์อินพุตจริงก่อนตัดสินใจสร้างสคริปต์ใหม่หรืออัปเดตสคริปต์เดิม (ไม่โหลดแม่แบบแข็งบนหน้าแรก), Sandbox Runner, AI 9-Stage Pipeline, Scope Builder และ GAS Code.gs',
    surface: 'bone',
    realModules: [
      'Smart First Script (Analyze Input First)',
      'Live Script Runner Studio (Sandboxed iframe)',
      'AI 9-Step Pipeline & Command Dispatcher',
      'Self-Evolving UI, Scope Builder & GAS Code.gs',
    ],
    guardBadges: ['EMPTY INIT STATE', 'SANDBOX ISOLATED', 'ZERO-SECRET CLIENT'],
    kpiLeft: { label: 'SCRIPT FLOW', value: 'ANALYZE -> CREATE / UPDATE' },
    kpiRight: { label: 'RUNTIME LOCK', value: 'ISOLATED IFRAME SANDBOX' },
  },
  security: {
    id: 'security',
    index: '03',
    eyebrow: 'GATEWAY · MANIFEST · AUDIT & 16 STOP GATES',
    headlineTop: 'SECURITY',
    headlineBottom: '& MANIFEST',
    thaiTitle: 'Gateway, 00_Project_Manifest.json, Logs, Rules & Utilities',
    description:
      'ศูนย์ตรวจสอบความปลอดภัยและสถาปัตยกรรมส่วนกลาง: GlassBox Gateway, Confirm Gate, Site Audit + CORS JSON ACK, 16 PDPA Stop Gates, โครงสร้าง 3 มิติ, ประวัติ crd-job-dispatcher และเครื่องมือนำทางระบบ',
    surface: 'ink',
    realModules: [
      'GlassBox Gateway & 00_Project_Manifest.json',
      'CORS text/plain JSON ACK & Fail-Closed Token',
      '16 Stop Gates Audit & Payload Logs Drawer',
      '3D Architecture View, Job History & Utilities',
    ],
    guardBadges: ['FAIL-CLOSED AUTH', 'CORS JSON ACK', '16 PDPA STOP GATES'],
    kpiLeft: { label: 'MANIFEST GATE', value: '00_Project_Manifest.json' },
    kpiRight: { label: 'SECRET HYGIENE', value: '0 SECRETS IN DIST' },
  },
};

const CATEGORY_ORDER: CrdGatewayCategory[] = ['frontend', 'backend', 'security'];

interface PendulumState {
  a1: number;
  w1: number;
  a2: number;
  w2: number;
}

function derivatives(s: PendulumState, m1: number, m2: number, l1: number, l2: number, g: number) {
  const { a1, w1, a2, w2 } = s;
  const delta = a1 - a2;
  const den = 2 * m1 + m2 - m2 * Math.cos(2 * delta);

  const num1 =
    -g * (2 * m1 + m2) * Math.sin(a1) -
    m2 * g * Math.sin(a1 - 2 * a2) -
    2 * Math.sin(delta) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(delta));
  const dw1 = num1 / Math.max(0.0001, l1 * den);

  const num2 =
    2 *
    Math.sin(delta) *
    (w1 * w1 * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(a1) + w2 * w2 * l2 * m2 * Math.cos(delta));
  const dw2 = num2 / Math.max(0.0001, l2 * den);

  return { da1: w1, dw1, da2: w2, dw2 };
}

function rk4Step(
  s: PendulumState,
  dt: number,
  m1: number,
  m2: number,
  l1: number,
  l2: number,
  g: number
): PendulumState {
  const k1 = derivatives(s, m1, m2, l1, l2, g);
  const k2 = derivatives(
    {
      a1: s.a1 + k1.da1 * (dt * 0.5),
      w1: s.w1 + k1.dw1 * (dt * 0.5),
      a2: s.a2 + k1.da2 * (dt * 0.5),
      w2: s.w2 + k1.dw2 * (dt * 0.5),
    },
    m1,
    m2,
    l1,
    l2,
    g
  );
  const k3 = derivatives(
    {
      a1: s.a1 + k2.da1 * (dt * 0.5),
      w1: s.w1 + k2.dw1 * (dt * 0.5),
      a2: s.a2 + k2.da2 * (dt * 0.5),
      w2: s.w2 + k2.dw2 * (dt * 0.5),
    },
    m1,
    m2,
    l1,
    l2,
    g
  );
  const k4 = derivatives(
    {
      a1: s.a1 + k3.da1 * dt,
      w1: s.w1 + k3.dw1 * dt,
      a2: s.a2 + k3.da2 * dt,
      w2: s.w2 + k3.dw2 * dt,
    },
    m1,
    m2,
    l1,
    l2,
    g
  );

  const damping = 0.9992;
  return {
    a1: s.a1 + (dt / 6) * (k1.da1 + 2 * k2.da1 + 2 * k3.da1 + k4.da1),
    w1: (s.w1 + (dt / 6) * (k1.dw1 + 2 * k2.dw1 + 2 * k3.dw1 + k4.dw1)) * damping,
    a2: s.a2 + (dt / 6) * (k1.da2 + 2 * k2.da2 + 2 * k3.da2 + k4.da2),
    w2: (s.w2 + (dt / 6) * (k1.dw2 + 2 * k2.dw2 + 2 * k3.dw2 + k4.dw2)) * damping,
  };
}

export function PendulumWipeHero({
  activeCategory,
  onSelectCategory,
  gatewayStatusLabel = 'STANDBY · FAIL-CLOSED',
  manifestUpdatedAt,
  onJumpToSection,
}: PendulumWipeHeroProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const physicsRef = useRef<PendulumState>({
    a1: Math.PI * 0.34,
    w1: 0.45,
    a2: Math.PI * 0.52,
    w2: -0.65,
  });
  const trailRef = useRef<Array<{ x: number; y: number }>>([]);
  const isDraggingRef = useRef(false);

  const [previousCategory, setPreviousCategory] = useState<CrdGatewayCategory | null>(null);
  const [wipeActive, setWipeActive] = useState(false);
  const [wipeOriginPct, setWipeOriginPct] = useState<{ x: number; y: number }>({ x: 78, y: 36 });
  const wipeTimerRef = useRef<number | null>(null);
  const prevCatRef = useRef<CrdGatewayCategory>(activeCategory);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const triggerPendulumImpulse = useCallback((direction: 1 | -1 = 1) => {
    const p = physicsRef.current;
    p.w1 = Math.max(-4.5, Math.min(4.5, p.w1 + direction * 2.15));
    p.w2 = Math.max(-6.0, Math.min(6.0, p.w2 - direction * 3.1));
  }, []);

  // Trigger physical clip-path wipe when category transitions
  useEffect(() => {
    if (prevCatRef.current !== activeCategory) {
      const outgoing = prevCatRef.current;
      prevCatRef.current = activeCategory;

      const s = physicsRef.current;
      const originX = Math.max(20, Math.min(88, 72 + Math.sin(s.a1) * 16));
      const originY = Math.max(18, Math.min(72, 34 + Math.cos(s.a2) * 18));
      setWipeOriginPct({ x: Math.round(originX), y: Math.round(originY) });
      setPreviousCategory(outgoing);
      setWipeActive(false);

      const dir =
        CATEGORY_ORDER.indexOf(activeCategory) > CATEGORY_ORDER.indexOf(outgoing) ? 1 : -1;
      triggerPendulumImpulse(dir);

      const raf = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setWipeActive(true);
        });
      });

      if (wipeTimerRef.current) window.clearTimeout(wipeTimerRef.current);
      wipeTimerRef.current = window.setTimeout(() => {
        setPreviousCategory(null);
        setWipeActive(false);
      }, 680);

      return () => {
        window.cancelAnimationFrame(raf);
      };
    }
  }, [activeCategory, triggerPendulumImpulse]);

  useEffect(() => {
    return () => {
      if (wipeTimerRef.current) window.clearTimeout(wipeTimerRef.current);
    };
  }, []);

  // Double-pendulum RK4 canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = stage.clientWidth;
    let height = stage.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!stageRef.current || !canvasRef.current) return;
      width = stageRef.current.clientWidth;
      height = stageRef.current.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasRef.current.width = Math.max(1, Math.floor(width * dpr));
      canvasRef.current.height = Math.max(1, Math.floor(height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = Math.min(0.032, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const m1 = 1.25;
      const m2 = 1.0;
      const l1Norm = 1.0;
      const l2Norm = 0.88;
      const g = 9.81;

      if (!reducedMotion && !isDraggingRef.current) {
        physicsRef.current = rk4Step(physicsRef.current, elapsed * 1.45, m1, m2, l1Norm, l2Norm, g);
        // Gentle self-sustaining micro-energy floor so motion remains smooth and sculptural
        const energy =
          Math.abs(physicsRef.current.w1) + Math.abs(physicsRef.current.w2);
        if (energy < 0.42) {
          physicsRef.current.w1 += Math.sin(now * 0.0011) * 0.035;
        }
      }

      const activeSpec = CATEGORIES[activeCategory];
      const strokeHex = activeSpec.surface === 'ink' ? '#ece7dd' : '#141414';
      const trailRgba =
        activeSpec.surface === 'ink'
          ? (alpha: number) => `rgba(236, 231, 221, ${alpha})`
          : (alpha: number) => `rgba(20, 20, 20, ${alpha})`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isCompact = width < 768;
      const px = isCompact ? width * 0.78 : width * 0.77;
      const py = isCompact ? height * 0.16 : height * 0.19;
      const baseLen = isCompact
        ? Math.min(width * 0.24, height * 0.22)
        : Math.min(width * 0.16, height * 0.28);
      const len1 = Math.max(46, baseLen);
      const len2 = Math.max(38, baseLen * 0.88);

      const s = physicsRef.current;
      const x1 = px + len1 * Math.sin(s.a1);
      const y1 = py + len1 * Math.cos(s.a1);
      const x2 = x1 + len2 * Math.sin(s.a2);
      const y2 = y1 + len2 * Math.cos(s.a2);

      // Trail ring
      if (!reducedMotion) {
        trailRef.current.push({ x: x2, y: y2 });
        if (trailRef.current.length > 34) {
          trailRef.current.shift();
        }
      }

      // Geometric reference datum arcs
      ctx.save();
      ctx.strokeStyle = trailRgba(0.11);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(px, py, len1 + len2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, len1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Pendulum trail wake
      const trail = trailRef.current;
      if (trail.length > 2) {
        for (let i = 1; i < trail.length; i++) {
          const t = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.strokeStyle = trailRgba(t * 0.38);
          ctx.lineWidth = 1.2 + t * 2.2;
          ctx.stroke();
        }
      }

      // Rigid rods
      ctx.strokeStyle = strokeHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Pivot anchor
      ctx.fillStyle = strokeHex;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = trailRgba(0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.stroke();

      // Primary mass bob
      ctx.fillStyle = activeSpec.surface === 'ink' ? '#141414' : '#ece7dd';
      ctx.strokeStyle = strokeHex;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x1, y1, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Terminal weighted bob
      ctx.fillStyle = strokeHex;
      ctx.beginPath();
      ctx.arc(x2, y2, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = activeSpec.surface === 'ink' ? '#141414' : '#ece7dd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x2, y2, 5.5, 0, Math.PI * 2);
      ctx.stroke();

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [activeCategory, reducedMotion]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, nav')) return;
    isDraggingRef.current = true;
    triggerPendulumImpulse(Math.random() > 0.5 ? 1 : -1);
  };

  const handleStagePointerUp = () => {
    isDraggingRef.current = false;
  };

  const liquidItems: LiquidNavItem[] = useMemo(
    () => [
      {
        label: 'Front-End · Work 1–9',
        icon: NimbusIcons.work,
        fx: 'pop',
        onClick: () => onSelectCategory('frontend', { scrollToWorkspace: false }),
      },
      {
        label: 'Back-End · Engine',
        icon: NimbusIcons.grid,
        fx: 'spin',
        onClick: () => onSelectCategory('backend', { scrollToWorkspace: false }),
      },
      {
        label: 'Security & Others',
        icon: NimbusIcons.globe,
        fx: 'wave',
        onClick: () => onSelectCategory('security', { scrollToWorkspace: false }),
      },
    ],
    [onSelectCategory]
  );

  const activeIndex = CATEGORY_ORDER.indexOf(activeCategory);

  const renderFace = (spec: CategoryDescriptor, isInteractive: boolean) => {
    const isInk = spec.surface === 'ink';
    const bgHex = isInk ? '#141414' : '#ece7dd';
    const fgHex = isInk ? '#ece7dd' : '#141414';
    const subtleBorder = isInk ? 'rgba(236, 231, 221, 0.22)' : 'rgba(20, 20, 20, 0.22)';
    const mutedFg = isInk ? 'rgba(236, 231, 221, 0.72)' : 'rgba(20, 20, 20, 0.72)';
    const chipBg = isInk ? 'rgba(236, 231, 221, 0.08)' : 'rgba(20, 20, 20, 0.07)';

    return (
      <div
        className="w-full min-w-0 px-4 sm:px-8 lg:px-12 py-7 sm:py-10 lg:py-12"
        style={{ backgroundColor: bgHex, color: fgHex }}
      >
        <div className="max-w-7xl mx-auto min-w-0 space-y-6">
          {/* Top Editorial Hairline Header */}
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b text-[11px] font-mono tracking-wider uppercase"
            style={{ borderColor: subtleBorder }}
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                className="px-2 py-0.5 font-bold"
                style={{ backgroundColor: fgHex, color: bgHex }}
              >
                {spec.index} / 03
              </span>
              <span className="truncate font-semibold">{spec.eyebrow}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[10px] sm:text-[11px]">
              <span>GATEWAY: {gatewayStatusLabel}</span>
              {manifestUpdatedAt && (
                <span className="opacity-75">MANIFEST SYNCED: {manifestUpdatedAt}</span>
              )}
            </div>
          </div>

          {/* Main Grid: Heavy Display Typography (Left) + Real Feature Extract & Controls (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
            <div className="lg:col-span-7 min-w-0 space-y-4">
              <div className="space-y-1">
                <h1 className="crd-display-condensed text-[clamp(2.85rem,9vw,6.25rem)] font-black tracking-tight break-words select-none">
                  <span className="block">{spec.headlineTop}</span>
                  <span className="block opacity-90">{spec.headlineBottom}</span>
                </h1>
              </div>

              <h2 className="text-base sm:text-xl font-bold tracking-tight">
                {spec.thaiTitle}
              </h2>

              <p
                className="text-xs sm:text-sm leading-relaxed max-w-2xl"
                style={{ color: mutedFg }}
              >
                {spec.description}
              </p>

              {/* Safety Rule Badges */}
              <div className="flex flex-wrap gap-2 pt-1">
                {spec.guardBadges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] sm:text-[11px] font-mono font-semibold border"
                    style={{ borderColor: subtleBorder, backgroundColor: chipBg }}
                  >
                    <ShieldCheck className="h-3 w-3 shrink-0" />
                    <span>{badge}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Right Editorial Card: Real Modules Inventory + KPI */}
            <div className="lg:col-span-5 min-w-0 space-y-4">
              <div
                className="border p-4 sm:p-5 space-y-3"
                style={{
                  borderColor: subtleBorder,
                  backgroundColor: isInk ? 'rgba(20, 20, 20, 0.86)' : 'rgba(236, 231, 221, 0.88)',
                }}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b text-[11px] font-mono font-bold uppercase" style={{ borderColor: subtleBorder }}>
                  <span>EXTRACTED LIVE MODULES</span>
                  <span>CATEGORY {spec.index}</span>
                </div>

                <ul className="space-y-2 text-xs sm:text-sm">
                  {spec.realModules.map((mod, idx) => (
                    <li key={mod} className="flex items-start gap-2.5 min-w-0">
                      <span
                        className="font-mono text-[10px] font-bold px-1.5 py-0.5 shrink-0 mt-0.5"
                        style={{ backgroundColor: fgHex, color: bgHex }}
                      >
                        0{idx + 1}
                      </span>
                      <span className="min-w-0 break-words font-medium">{mod}</span>
                    </li>
                  ))}
                </ul>

                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t text-[11px] font-mono"
                  style={{ borderColor: subtleBorder }}
                >
                  <div className="min-w-0">
                    <div className="opacity-65 text-[10px]">{spec.kpiLeft.label}</div>
                    <div className="font-bold truncate">{spec.kpiLeft.value}</div>
                  </div>
                  <div className="min-w-0">
                    <div className="opacity-65 text-[10px]">{spec.kpiRight.label}</div>
                    <div className="font-bold truncate">{spec.kpiRight.value}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Gateway Category Controls + LiquidNavbar (Non-overlapping clean switcher) */}
          {isInteractive && (
            <div
              className="pt-4 border-t flex flex-col xl:flex-row xl:items-center justify-between gap-4"
              style={{ borderColor: subtleBorder }}
            >
              {/* Primary 3-Category Selector Buttons */}
              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 min-w-0"
                role="tablist"
                aria-label="เลือกหมวดหมู่หลัก CRD WEB"
              >
                {CATEGORY_ORDER.map((catId) => {
                  const item = CATEGORIES[catId];
                  const selected = catId === activeCategory;
                  const Icon =
                    catId === 'frontend' ? Layers : catId === 'backend' ? Terminal : ShieldCheck;
                  return (
                    <button
                      key={catId}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => onSelectCategory(catId, { scrollToWorkspace: false })}
                      className="text-left px-3.5 py-3 border transition-transform active:scale-[0.99] cursor-pointer min-w-0 flex items-center justify-between gap-2"
                      style={{
                        borderColor: selected ? fgHex : subtleBorder,
                        backgroundColor: selected ? fgHex : chipBg,
                        color: selected ? bgHex : fgHex,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono font-bold uppercase opacity-75">
                          {item.index} · {item.headlineTop}
                        </div>
                        <div className="text-xs sm:text-sm font-bold truncate">
                          {catId === 'frontend'
                            ? 'Front-End · Operations & Work'
                            : catId === 'backend'
                              ? 'Back-End · Engine & Scripts'
                              : 'Security & Others · Rules'}
                        </div>
                      </div>
                      <Icon className="h-4 w-4 shrink-0" />
                    </button>
                  );
                })}
              </div>

              {/* Action Controls: Impulse Swing + Clean LiquidNavbar + Enter Category */}
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="max-w-full overflow-x-auto scrollbar-hide">
                  <LiquidNavbar
                    items={liquidItems}
                    active={activeIndex >= 0 ? activeIndex : 0}
                    tone={isInk ? 'dark' : 'light'}
                    onChange={(idx) => {
                      const next = CATEGORY_ORDER[idx];
                      if (next) onSelectCategory(next, { scrollToWorkspace: false });
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => triggerPendulumImpulse(Math.random() > 0.5 ? 1 : -1)}
                  className="h-10 px-3.5 border text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85 shrink-0"
                  style={{ borderColor: subtleBorder, color: fgHex }}
                  title="กระตุ้นแรงเหวี่ยง Double Pendulum"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>SWING</span>
                </button>

                {onJumpToSection && (
                  <button
                    type="button"
                    onClick={onJumpToSection}
                    className="h-10 px-4 text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90 shrink-0"
                    style={{ backgroundColor: fgHex, color: bgHex }}
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    <span>เข้าสู่มุมมองหมวดนี้</span>
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const currentSpec = CATEGORIES[activeCategory];
  const outgoingSpec = previousCategory ? CATEGORIES[previousCategory] : null;

  return (
    <section
      ref={stageRef}
      onPointerDown={handleStagePointerDown}
      onPointerUp={handleStagePointerUp}
      aria-label="CRD WEB Pendulum Wipe Gateway"
      className="relative w-full overflow-hidden border-b border-[#141414]/20 select-none"
      style={{
        backgroundColor: currentSpec.surface === 'ink' ? '#141414' : '#ece7dd',
      }}
    >
      {/* Outgoing layer kept underneath during clip-path wipe transition */}
      {outgoingSpec ? (
        <div className="relative w-full">
          <div aria-hidden="true" className="w-full">
            {renderFace(outgoingSpec, false)}
          </div>
          <div
            className="crd-pendulum-wipe-layer absolute inset-0 z-10 w-full h-full"
            style={{
              clipPath: reducedMotion
                ? undefined
                : wipeActive
                  ? `circle(165% at ${wipeOriginPct.x}% ${wipeOriginPct.y}%)`
                  : `circle(0% at ${wipeOriginPct.x}% ${wipeOriginPct.y}%)`,
              opacity: reducedMotion ? (wipeActive ? 1 : 0) : 1,
            }}
          >
            {renderFace(currentSpec, true)}
          </div>
        </div>
      ) : (
        <div className="relative z-10 w-full">{renderFace(currentSpec, true)}</div>
      )}

      {/* Real Double-Pendulum RK4 Simulation Canvas Overlay */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 w-full h-full opacity-55 sm:opacity-75"
      />
    </section>
  );
}

export default PendulumWipeHero;
