"use client";
/**
 * Hovira — Glassmorphism Smart Home Dashboard, a free piece by Code and Chill.
 * Full Hovira app, every page: https://codeandchill.store/templates/hovira?utm_source=21st&utm_medium=code
 */

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import {
  AirVent,
  Battery,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Coffee,
  Coins,
  CookingPot,
  Fan,
  Flame,
  Gauge,
  House,
  Lamp,
  LayoutGrid,
  Lightbulb,
  LightbulbOff,
  Lock,
  Moon,
  MoonStar,
  Plane,
  Power,
  Snowflake,
  Sparkles,
  Sun,
  Sunrise,
  Thermometer,
  TrendingDown,
  Tv,
  Volume2,
  Wifi,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const IMAGES = {
  living: "https://cdn.21st.dev/assets/mirror/05/0523e482d9bad09f9fa1415d24158f014ad85c3f9259ede431df2efe3777a4f1.webp",
  livingBlur: "https://cdn.21st.dev/assets/mirror/cd/cdd5fd7cd413b1a845fc78830b83ba118d97628afed382a7aca28791d4c9988f.webp",
  bedroom: "https://cdn.21st.dev/assets/mirror/ad/ad08cd67caedfe665e5445f98cd207973766cb073347a5baf503ba7fb45e1608.webp",
  bedroomBlur: "https://cdn.21st.dev/assets/mirror/b7/b7c104eab565cb1e9be3fa30ba9364e32def3e6e2c4b355a497172cbf087d28b.webp",
  kitchen: "https://cdn.21st.dev/assets/mirror/db/db569598d2b7201e48c559cf664883258eca6aabac059128039a17cb09dc24cf.webp",
  kitchenBlur: "https://cdn.21st.dev/assets/mirror/6e/6ed105db0b856502bd9641a70b76efb8c588d6cd50dbcbf3d6866ba5fbf437b8.webp",
  speaker: "https://cdn.21st.dev/assets/mirror/c2/c20b1cd8d460876ba5ba392c336eb56de17fe40af3e318dca5b5b0d079229dd9.webp",
  purifier: "https://cdn.21st.dev/assets/mirror/1e/1ed8f4d0b878dc6a3f5fd1be66d4511f3d16bb9b70a450c5d816dc5f2010795c7.webp",
  vacuum: "https://cdn.21st.dev/assets/mirror/87/87605859468bf7884236b599c9b6582f5f92e1d727741288a6235c25929fc5cb.webp",
  weatherPartly: "https://cdn.21st.dev/assets/mirror/3b/3b66d0cfec52f1e9ed2a358b2246283c57c3715ba890917b995ca141d03225bc.webp",
  weatherNight: "https://cdn.21st.dev/assets/mirror/c1/c142f54c5a8399fbafcb555df122c52a535ee1856b7d90122d1138a65ca0e767.webp",
  weatherRain: "https://cdn.21st.dev/assets/mirror/7a/7a654aa6747a26216173c1b4c46121adec71b0c3ac7f5c0e0740b761ce9f2e21.webp",
  avatar: "https://cdn.21st.dev/assets/mirror/59/59361c3eb2e3d029fd8f7dc370374c72a3f286467ccb4170f2fed74b3565cc1d.webp",
};
export type HoviraImages = Record<keyof typeof IMAGES, string>;

export interface HoviraDashboardProps {
  homeName?: string;
  userName?: string;
  theme?: "light" | "dark";
  accent?: string;
  glassBlur?: number;
  glassTint?: number;
  images?: Partial<HoviraImages>;
  className?: string;
}

type Theme = "light" | "dark";
type RoomId = "living" | "bedroom" | "kitchen";
type View = "home" | "energy" | "scenes";
type Mode = "cool" | "heat" | "air";
type Tone = "green" | "coral" | "amber";
type Warmth = "warm" | "soft" | "cool";
type ProductKind = "speaker" | "purifier" | "vacuum";
type MiniKind = "wifi" | "tv" | "lamp" | "fan" | "kettle" | "coffee";
type SceneId = "morning" | "movie" | "away" | "sleep";
type RGB = [number, number, number];

interface Product { id: string; name: string; kind: ProductKind; tone: Tone; on: boolean; watts: number; kwh: number }
interface Mini { id: string; name: string; kind: MiniKind; on: boolean; watts: number; kwh: number }
interface RoomState {
  climate: { on: boolean; temp: number; mode: Mode };
  light: { on: boolean; level: number; warmth: Warmth };
  products: Product[];
  minis: Mini[];
}
type Home = Record<RoomId, RoomState>;
interface RoomMeta { id: RoomId; name: string; short: string; slug: string; now: number; acKwh: number; lightKwh: number; dark: RGB; light: RGB }

const ROOMS: RoomMeta[] = [
  { id: "living", name: "Living Room", short: "Living", slug: "living-room", now: 23, acKwh: 3.8, lightKwh: 0.32, dark: [37, 32, 27], light: [250, 246, 240] },
  { id: "bedroom", name: "Bed Room", short: "Bedroom", slug: "bed-room", now: 21, acKwh: 1.6, lightKwh: 0.14, dark: [24, 30, 38], light: [241, 245, 250] },
  { id: "kitchen", name: "Kitchen", short: "Kitchen", slug: "kitchen", now: 24, acKwh: 1.1, lightKwh: 0.28, dark: [36, 31, 27], light: [250, 247, 241] },
];
const roomMeta = (id: RoomId): RoomMeta => ROOMS.find((r) => r.id === id) ?? ROOMS[0];

const initialHome = (): Home => ({
  living: {
    climate: { on: true, temp: 22, mode: "cool" },
    light: { on: true, level: 72, warmth: "warm" },
    products: [
      { id: "l-spk", name: "Smart Speaker", kind: "speaker", tone: "green", on: true, watts: 18, kwh: 0.21 },
      { id: "l-pur", name: "Air Purifier", kind: "purifier", tone: "coral", on: true, watts: 32, kwh: 0.46 },
    ],
    minis: [
      { id: "l-wifi", name: "Wi-Fi", kind: "wifi", on: true, watts: 12, kwh: 0.29 },
      { id: "l-tv", name: "TV", kind: "tv", on: false, watts: 110, kwh: 0.62 },
    ],
  },
  bedroom: {
    climate: { on: false, temp: 24, mode: "heat" },
    light: { on: true, level: 35, warmth: "soft" },
    products: [
      { id: "b-vac", name: "Robot Vacuum", kind: "vacuum", tone: "amber", on: false, watts: 40, kwh: 0.18 },
      { id: "b-pur", name: "Air Purifier", kind: "purifier", tone: "green", on: true, watts: 28, kwh: 0.38 },
    ],
    minis: [
      { id: "b-lamp", name: "Bedside Lamp", kind: "lamp", on: false, watts: 8, kwh: 0.05 },
      { id: "b-fan", name: "Ceiling Fan", kind: "fan", on: true, watts: 35, kwh: 0.27 },
    ],
  },
  kitchen: {
    climate: { on: true, temp: 21, mode: "air" },
    light: { on: true, level: 90, warmth: "cool" },
    products: [
      { id: "k-spk", name: "Kitchen Speaker", kind: "speaker", tone: "coral", on: false, watts: 14, kwh: 0.09 },
      { id: "k-vac", name: "Robot Vacuum", kind: "vacuum", tone: "green", on: true, watts: 40, kwh: 0.31 },
    ],
    minis: [
      { id: "k-kettle", name: "Kettle", kind: "kettle", on: false, watts: 1800, kwh: 0.35 },
      { id: "k-coffee", name: "Coffee Maker", kind: "coffee", on: true, watts: 900, kwh: 0.42 },
    ],
  },
});

const TONES: Record<Tone, { bg: string; ink: string }> = {
  green: { bg: "#63cc87", ink: "#0b2415" },
  coral: { bg: "#f39a7c", ink: "#3b150a" },
  amber: { bg: "#f3c35c", ink: "#33230a" },
};
const WARMTH: Record<Warmth, { label: string; color: string }> = {
  warm: { label: "Warm", color: "#ffc46b" },
  soft: { label: "Soft", color: "#ffe7bd" },
  cool: { label: "Cool", color: "#dceaff" },
};
const MINI: Record<MiniKind, { icon: LucideIcon; on: string; off: string }> = {
  wifi: { icon: Wifi, on: "12 devices online", off: "Off" },
  tv: { icon: Tv, on: "Streaming · 4K", off: "Standby" },
  lamp: { icon: Lamp, on: "Warm · 40%", off: "Off" },
  fan: { icon: Fan, on: "Speed 2", off: "Off" },
  kettle: { icon: CookingPot, on: "Boiling to 100°", off: "Off" },
  coffee: { icon: Coffee, on: "Brewing · 3 min", off: "Off" },
};
const MODES: { id: Mode; label: string; icon: LucideIcon }[] = [
  { id: "cool", label: "Cooling", icon: Snowflake },
  { id: "heat", label: "Heating", icon: Flame },
  { id: "air", label: "Airflow", icon: Wind },
];
const VIEWS: { id: View; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Home", icon: LayoutGrid },
  { id: "energy", label: "Energy", icon: Zap },
  { id: "scenes", label: "Scenes", icon: Sparkles },
];
const HOURLY = [0.4, 0.35, 0.3, 0.3, 0.32, 0.45, 0.9, 1.4, 1.2, 0.8, 0.7, 0.75, 0.9, 0.85, 0.8, 0.95, 1.2, 1.7, 2.1, 2.3, 1.9, 1.4, 0.9, 0.6];
const WEEK = [18.2, 21.5, 19.8, 24.1, 22.6, 27.3];
const PRICE = 0.24;

const allDevices = (r: RoomState) => [...r.products, ...r.minis];
const setOn = (h: Home, ids: string[], on: boolean) => {
  for (const id of Object.keys(h) as RoomId[]) for (const d of allDevices(h[id])) if (ids.includes(d.id)) d.on = on;
};
const acWatts = (r: RoomState, now: number) => (r.climate.on ? (r.climate.mode === "air" ? 60 : Math.round(450 + Math.abs(r.climate.temp - now) * 120)) : 0);
const lightWatts = (r: RoomState) => (r.light.on ? Math.round(6 + r.light.level * 0.4) : 0);
const roomWatts = (id: RoomId, r: RoomState) => acWatts(r, roomMeta(id).now) + lightWatts(r) + allDevices(r).reduce((s, d) => s + (d.on ? d.watts : 0), 0);
const onCount = (r: RoomState) => allDevices(r).filter((d) => d.on).length + (r.climate.on ? 1 : 0) + (r.light.on ? 1 : 0);

interface Scene { id: SceneId; name: string; icon: LucideIcon; color: string; ink: string; blurb: string; lines: string[]; apply: (h: Home) => void }
const SCENES: Scene[] = [
  {
    id: "morning", name: "Morning", icon: Sunrise, color: TONES.amber.bg, ink: TONES.amber.ink, blurb: "Bright, fresh and the coffee on.",
    lines: ["Lights up in cool white", "Living Room AC to 22°", "Coffee maker and speakers on"],
    apply: (h) => {
      h.living.light = { on: true, level: 80, warmth: "cool" };
      h.kitchen.light = { on: true, level: 100, warmth: "cool" };
      h.bedroom.light = { on: true, level: 60, warmth: "soft" };
      h.living.climate = { on: true, temp: 22, mode: "cool" };
      setOn(h, ["k-coffee", "l-spk", "k-spk", "l-wifi"], true);
      setOn(h, ["b-fan"], false);
    },
  },
  {
    id: "movie", name: "Movie", icon: Clapperboard, color: TONES.coral.bg, ink: TONES.coral.ink, blurb: "Dim the room, wake the screen.",
    lines: ["Living Room lights to 15%, warm", "TV and speaker on", "Kitchen lights off"],
    apply: (h) => {
      h.living.light = { on: true, level: 15, warmth: "warm" };
      h.kitchen.light = { ...h.kitchen.light, on: false };
      h.living.climate = { on: true, temp: 23, mode: "air" };
      setOn(h, ["l-tv", "l-spk"], true);
      setOn(h, ["k-vac", "b-vac", "k-kettle"], false);
    },
  },
  {
    id: "away", name: "Away", icon: Plane, color: TONES.green.bg, ink: TONES.green.ink, blurb: "Everything rests while you're out.",
    lines: ["Every light and AC off", "Media, kettle and coffee off", "Robot vacuums start cleaning"],
    apply: (h) => {
      for (const id of Object.keys(h) as RoomId[]) {
        h[id].light.on = false;
        h[id].climate.on = false;
      }
      setOn(h, ["l-tv", "l-spk", "k-spk", "k-kettle", "k-coffee", "b-lamp", "b-fan"], false);
      setOn(h, ["b-vac", "k-vac", "l-pur", "b-pur"], true);
    },
  },
  {
    id: "sleep", name: "Sleep", icon: MoonStar, color: "var(--hv-accent-fill)", ink: "var(--hv-on-accent)", blurb: "Quiet, dark and a cooler bedroom.",
    lines: ["Bedside lamp only, warm", "Bed Room AC to 24°", "Everything else off"],
    apply: (h) => {
      for (const id of Object.keys(h) as RoomId[]) h[id].light.on = false;
      h.bedroom.climate = { on: true, temp: 24, mode: "cool" };
      h.living.climate.on = false;
      setOn(h, ["l-tv", "l-spk", "k-spk", "k-kettle", "k-coffee", "b-vac", "k-vac"], false);
      setOn(h, ["b-lamp", "b-fan", "b-pur"], true);
    },
  },
];

const hexRgb = (hex: string): RGB | null => {
  const m = hex.trim().replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
};
const lum = ([r, g, b]: RGB) => {
  const f = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;
const css = (c: RGB, a = 1) => (a === 1 ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`);

function accentTokens(hex: string, theme: Theme) {
  const base = hexRgb(hex) ?? [79, 124, 255];
  let fill: RGB = base;
  for (let i = 0; i < 6 && ratio(lum(fill), 1) < 4.5; i++) fill = mix(fill, [0, 0, 0], 0.1);
  const white = ratio(lum(fill), 1) >= 4.5;
  if (!white) fill = base;
  const text = theme === "dark" ? mix(base, [255, 255, 255], 0.45) : mix(base, [0, 0, 0], 0.3);
  return { base, fill, on: white ? "#ffffff" : "#0d0f14", text };
}

function themeVars(theme: Theme, room: RoomMeta, accent: string, blur: number, tint: number): CSSProperties {
  const a = accentTokens(accent, theme);
  const g = theme === "dark" ? room.dark : room.light;
  const alpha = Math.min(0.92, 0.48 + Math.max(0, Math.min(40, tint)) / 100);
  const shared = {
    "--hv-accent": css(a.base),
    "--hv-accent-soft": css(a.base, theme === "dark" ? 0.24 : 0.14),
    "--hv-accent-fill": css(a.fill),
    "--hv-on-accent": a.on,
    "--hv-accent-text": css(a.text),
    "--hv-glass": css(g, alpha),
    "--hv-glass-solid": css(g),
    "--hv-dock": css(g, Math.min(0.94, alpha + 0.24)),
    "--hv-blur": `blur(${Math.max(0, blur)}px) saturate(1.35)`,
  };
  const v: Record<string, string> =
    theme === "dark"
      ? {
          ...shared,
          "--hv-ground": "#1d1b19", "--hv-scrim": "rgba(12, 11, 10, 0.38)", "--hv-chrome": "rgba(24, 24, 27, 0.7)", "--hv-addr": "rgba(8, 8, 10, 0.58)",
          "--hv-card": "rgba(255, 255, 255, 0.075)", "--hv-card2": "rgba(255, 255, 255, 0.11)", "--hv-well": "rgba(0, 0, 0, 0.24)",
          "--hv-ink": "#f5f5f7", "--hv-ink2": "#e1e1e6", "--hv-muted": "#b2b2ba",
          "--hv-line": "rgba(255, 255, 255, 0.1)", "--hv-line2": "rgba(255, 255, 255, 0.18)", "--hv-edge": "rgba(255, 255, 255, 0.16)",
          "--hv-shadow": "0 1px 2px rgba(0, 0, 0, 0.25), 0 18px 40px -24px rgba(0, 0, 0, 0.7)",
          "--hv-shadow-lg": "0 2px 8px rgba(0, 0, 0, 0.35), 0 40px 90px -30px rgba(0, 0, 0, 0.85)",
        }
      : {
          ...shared,
          "--hv-ground": "#d9d4cc", "--hv-scrim": "rgba(255, 255, 255, 0.22)", "--hv-chrome": "rgba(250, 250, 252, 0.74)", "--hv-addr": "rgba(255, 255, 255, 0.82)",
          "--hv-card": "rgba(255, 255, 255, 0.62)", "--hv-card2": "rgba(255, 255, 255, 0.86)", "--hv-well": "rgba(20, 20, 30, 0.06)",
          "--hv-ink": "#17171a", "--hv-ink2": "#2c2c33", "--hv-muted": "#55555e",
          "--hv-line": "rgba(20, 20, 30, 0.09)", "--hv-line2": "rgba(20, 20, 30, 0.18)", "--hv-edge": "rgba(255, 255, 255, 0.7)",
          "--hv-shadow": "0 1px 2px rgba(60, 50, 40, 0.08), 0 18px 40px -24px rgba(60, 50, 40, 0.35)",
          "--hv-shadow-lg": "0 2px 8px rgba(60, 50, 40, 0.12), 0 40px 90px -30px rgba(60, 50, 40, 0.45)",
        };
  return { ...v, colorScheme: theme } as CSSProperties;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring", stiffness: 420, damping: 30 } as const;
const fmt = (n: number) => (n % 1 ? n.toFixed(1) : String(n));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const STYLES = `
.hv-root{font-family:"Urbanist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--hv-ink);font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;background:var(--hv-ground)}
.hv-root :focus-visible{outline:2px solid var(--hv-accent-text);outline-offset:2px}
.hv-root .hv-ontone :focus-visible{outline-color:currentColor}
.hv-card{background:var(--hv-card);box-shadow:inset 0 0 0 1px var(--hv-line);border-radius:22px}
.hv-chrome{background:var(--hv-chrome);box-shadow:inset 0 0 0 1px var(--hv-edge),var(--hv-shadow);-webkit-backdrop-filter:var(--hv-blur);backdrop-filter:var(--hv-blur)}
.hv-glass{background:var(--hv-glass);box-shadow:inset 0 0 0 1px var(--hv-edge),var(--hv-shadow-lg);-webkit-backdrop-filter:var(--hv-blur);backdrop-filter:var(--hv-blur);transition:background-color .8s ease}
.hv-dock{background:var(--hv-dock);box-shadow:inset 0 0 0 1px var(--hv-edge),var(--hv-shadow-lg);-webkit-backdrop-filter:var(--hv-blur);backdrop-filter:var(--hv-blur);transition:background-color .8s ease}
.hv-muted{color:var(--hv-muted)}
.hv-hover:hover{background:var(--hv-card2)}
.hv-home{display:grid;gap:12px;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"big big" "light light" "t1 t1" "t2 t2" "wx wx" "small small"}
@container hvwin (min-width:440px){.hv-home{grid-template-areas:"big big" "light light" "t1 t2" "wx wx" "small small"}}
@container hvwin (min-width:640px){.hv-home{gap:12px;grid-template-areas:"light light" "big t1" "big t2" "wx small"}}
@container hvwin (min-width:920px){.hv-home{grid-template-columns:minmax(0,1.42fr) minmax(0,1fr) minmax(0,1fr);grid-template-areas:"big light light" "big t1 t2" "wx small small"}}
.hv-knob{outline:none;cursor:grab}
.hv-knob:focus-visible .hv-halo{stroke:var(--hv-accent-text);stroke-width:2.5}
.hv-ring{position:absolute;left:50%;bottom:24px;width:170px;height:170px;margin-left:-85px;border-radius:50%;border:2px solid currentColor;opacity:0;animation:hv-ring 3s ease-out infinite}
@keyframes hv-ring{0%{transform:scale(.55);opacity:.34}100%{transform:scale(1.3);opacity:0}}
.hv-breeze{position:absolute;bottom:58%;width:2px;height:26px;border-radius:2px;background:currentColor;opacity:0;animation:hv-breeze 2.2s ease-in infinite}
@keyframes hv-breeze{0%{transform:translateY(20px);opacity:0}30%{opacity:.5}100%{transform:translateY(-36px);opacity:0}}
.hv-sweep{animation:hv-sweep 2.8s ease-in-out infinite}
@keyframes hv-sweep{0%,100%{transform:translateX(-7px) rotate(-1.5deg)}50%{transform:translateX(7px) rotate(1.5deg)}}
.hv-live{animation:hv-live 1.8s ease-in-out infinite}
@keyframes hv-live{50%{opacity:.3}}
.hv-scroll{scrollbar-width:thin;scrollbar-color:var(--hv-line2) transparent}.hv-scroll::-webkit-scrollbar{width:6px}.hv-scroll::-webkit-scrollbar-thumb{background:var(--hv-line2);border-radius:6px}.hv-scroll::-webkit-scrollbar-track{background:transparent}
.hv-noscroll{scrollbar-width:none}.hv-noscroll::-webkit-scrollbar{display:none}
@media (prefers-reduced-motion:reduce){.hv-root *,.hv-root *::before,.hv-root *::after{animation:none!important;transition-duration:.01ms!important}}
`;

function Switch({ on, onToggle, label, onTone }: { on: boolean; onToggle: () => void; label: string; onTone?: boolean }) {
  const track = on ? (onTone ? "rgba(0, 0, 0, 0.72)" : "var(--hv-accent-fill)") : "var(--hv-line2)";
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onToggle} className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300" style={{ background: track }}>
      <motion.span className="block size-6 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.3)]" initial={false} animate={{ x: on ? 20 : 0 }} transition={SPRING} />
    </button>
  );
}

function Head({ title, sub, on, onToggle, onTone }: { title: string; sub: string; on: boolean; onToggle: () => void; onTone?: boolean }) {
  return (
    <div className="relative z-[2] flex items-start gap-2.5">
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[17px] leading-tight font-semibold tracking-[-0.01em]">{title}</h3>
        <p className={`mt-0.5 text-xs ${onTone ? "opacity-80" : "hv-muted"}`}>{sub}</p>
      </div>
      <Switch on={on} onToggle={onToggle} label={`${title} power`} onTone={onTone} />
    </div>
  );
}

const cardIn = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } };

const A0 = 150, SWEEP = 240, CX = 150, CY = 140, R = 112, LO = 16, HI = 30;
const pt = (a: number): [number, number] => [CX + R * Math.cos((a * Math.PI) / 180), CY + R * Math.sin((a * Math.PI) / 180)];
const ARC = (() => { const [x0, y0] = pt(A0), [x1, y1] = pt(A0 + SWEEP); return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 1 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; })();
const SCALE: RGB[] = [[58, 160, 240], [79, 208, 138], [241, 210, 74], [243, 148, 54]];
const colorAt = (f: number) => { const p = clamp(f, 0, 1) * (SCALE.length - 1); const i = Math.min(SCALE.length - 2, Math.floor(p)); return css(mix(SCALE[i], SCALE[i + 1], p - i)); };

function ClimateCard({ roomName, now, c, onChange, uid }: { roomName: string; now: number; c: RoomState["climate"]; onChange: (p: Partial<RoomState["climate"]>) => void; uid: string }) {
  const reduce = useReducedMotion();
  const f = useMotionValue(0);
  const [dragging, setDragging] = useState(false);
  const dash = useTransform(f, (v) => 1 - v);
  const kx = useTransform(f, (v) => pt(A0 + SWEEP * v)[0]);
  const ky = useTransform(f, (v) => pt(A0 + SWEEP * v)[1]);
  const first = useRef(true);
  useEffect(() => {
    const to = (c.temp - LO) / (HI - LO);
    if (dragging || reduce) { f.set(to); first.current = false; return; }
    const ctl = animate(f, to, { duration: first.current ? 1.3 : 0.6, delay: first.current ? 0.3 : 0, ease: EASE });
    first.current = false;
    return () => ctl.stop();
  }, [c.temp, dragging, reduce, f]);

  const fromPointer = (e: { clientX: number; clientY: number }, svg: SVGSVGElement) => {
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 300, y = ((e.clientY - r.top) / r.height) * 230;
    const a = ((Math.atan2(y - CY, x - CX) * 180) / Math.PI + 360) % 360;
    let rel = (a - A0 + 360) % 360;
    if (rel > SWEEP) rel = rel > SWEEP + (360 - SWEEP) / 2 ? 0 : SWEEP;
    return Math.round((LO + (rel / SWEEP) * (HI - LO)) * 2) / 2;
  };
  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onChange({ temp: fromPointer(e, e.currentTarget), on: true });
  };
  const move = (e: ReactPointerEvent<SVGSVGElement>) => { if (dragging) onChange({ temp: fromPointer(e, e.currentTarget) }); };
  const up = () => setDragging(false);
  const key = (e: ReactKeyboardEvent) => {
    const steps: Record<string, number> = { ArrowUp: 0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowLeft: -0.5, PageUp: 2, PageDown: -2 };
    let next: number | null = null;
    if (e.key === "Home") next = LO;
    else if (e.key === "End") next = HI;
    else if (e.key in steps) next = clamp(c.temp + steps[e.key], LO, HI);
    if (next === null) return;
    e.preventDefault();
    onChange({ temp: next, on: true });
  };
  const [x0, y0] = pt(A0), [x1, y1] = pt(A0 + SWEEP), [xm, ym] = pt(A0 + SWEEP / 2);
  const grad = `${uid}-heat`;
  const modeLabel = MODES.find((m) => m.id === c.mode)?.label ?? "";
  return (
    <section className="hv-card flex h-full flex-col gap-1.5 p-[18px] pb-5">
      <Head title="Air Conditioner" sub={roomName} on={c.on} onToggle={() => onChange({ on: !c.on })} />
      <div className="relative mx-auto w-[min(100%,330px)] pt-1.5 pb-2.5 lg:w-[min(100%,270px)]">
        <svg viewBox="0 0 300 230" className="h-auto w-full touch-none overflow-visible select-none" style={{ cursor: dragging ? "grabbing" : "grab" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <defs>
            <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="260" y2="0">
              <stop offset="0" stopColor="#3aa0f0" /><stop offset=".42" stopColor="#4fd08a" /><stop offset=".7" stopColor="#f1d24a" /><stop offset="1" stopColor="#f39436" />
            </linearGradient>
          </defs>
          <path d={ARC} fill="none" stroke={`url(#${grad})`} strokeWidth={10} strokeLinecap="round" opacity={0.26} />
          <motion.path d={ARC} fill="none" stroke={`url(#${grad})`} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: dash }} animate={{ opacity: c.on ? 1 : 0.3 }} />
          <circle cx={CX} cy={CY} r={R - 26} fill="none" stroke="var(--hv-line)" strokeWidth={1.5} />
          <g fill="var(--hv-muted)" fontSize={12} fontWeight={600} aria-hidden="true">
            <text x={x0 - 6} y={y0 + 20} textAnchor="middle">{LO}°</text>
            <text x={x1 + 6} y={y1 + 20} textAnchor="middle">{HI}°</text>
            <text x={xm} y={ym - 14} textAnchor="middle">23°</text>
          </g>
          <g className="hv-knob" role="slider" tabIndex={0} aria-label={`${roomName} air conditioner temperature`} aria-valuemin={LO} aria-valuemax={HI} aria-valuenow={c.temp} aria-valuetext={`${fmt(c.temp)}°C, ${modeLabel}${c.on ? "" : ", off"}`} onKeyDown={key}>
            <motion.circle className="hv-halo" cx={kx} cy={ky} r={15} fill="var(--hv-accent)" fillOpacity={0.3} animate={{ r: dragging ? 19 : 15 }} transition={SPRING} />
            <motion.circle cx={kx} cy={ky} r={10} fill="#fff" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))" }} />
            <motion.circle cx={kx} cy={ky} r={5.5} fill={colorAt((c.temp - LO) / (HI - LO))} />
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-x-0 top-[33%] flex flex-col items-center" aria-hidden="true">
          <small className="hv-muted text-[11px] font-semibold tracking-[0.08em] uppercase">{c.mode === "heat" ? "Room heat" : "Room temp"}</small>
          <b className="mt-1 text-[54px] leading-none font-semibold tracking-[-0.04em] transition-colors sm:text-[64px]" style={{ color: c.on ? "var(--hv-ink)" : "var(--hv-muted)" }}>{fmt(c.temp)}°</b>
          <em className="hv-muted mt-1.5 text-[12.5px] not-italic">{c.on ? `Now ${now}°` : "Off"}</em>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2.5" role="group" aria-label={`${roomName} AC mode`}>
        {MODES.map((m) => {
          const active = c.mode === m.id;
          return (
            <motion.button key={m.id} type="button" aria-pressed={active} whileTap={{ scale: 0.95 }} onClick={() => onChange({ mode: m.id, on: true })}
              className="relative flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-[20px] text-[12.5px] font-semibold sm:min-h-[92px] lg:min-h-[72px]"
              style={{ background: active ? "transparent" : "var(--hv-well)", color: active ? "var(--hv-on-accent)" : "var(--hv-ink2)" }}>
              {active && <motion.span layoutId={`${uid}-mode`} className="absolute inset-0 rounded-[20px]" style={{ background: "var(--hv-accent-fill)", opacity: c.on ? 1 : 0.6 }} transition={SPRING} />}
              <m.icon className="relative size-6" strokeWidth={1.8} aria-hidden="true" />
              <span className="relative">{m.label}</span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

function LightCard({ roomName, l, onChange }: { roomName: string; l: RoomState["light"]; onChange: (p: Partial<RoomState["light"]>) => void }) {
  const bar = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const fromX = (e: { clientX: number }) => { const r = bar.current?.getBoundingClientRect(); return r ? Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * 100) : l.level; };
  const key = (e: ReactKeyboardEvent) => {
    const steps: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 20, PageDown: -20 };
    let next: number | null = null;
    if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    else if (e.key in steps) next = clamp(l.level + steps[e.key], 0, 100);
    if (next === null) return;
    e.preventDefault();
    onChange({ level: next, on: next > 0 });
  };
  const lit = l.on && l.level > 0;
  return (
    <section className="hv-card flex h-full flex-col gap-3.5 p-[18px] lg:gap-2.5 lg:p-4">
      <Head title="Ceiling Lights" sub={`${roomName} · ${WARMTH[l.warmth].label} white`} on={l.on} onToggle={() => onChange({ on: !l.on })} />
      <div className="flex flex-1 flex-col justify-end gap-3.5 lg:gap-2.5">
        <div ref={bar} role="slider" tabIndex={0} aria-label={`${roomName} brightness`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={l.level} aria-valuetext={`${l.level}%${l.on ? "" : ", off"}`}
          className="relative h-[70px] cursor-ew-resize lg:h-[62px] touch-none overflow-hidden rounded-[20px] select-none" style={{ background: "var(--hv-well)", boxShadow: "inset 0 0 0 1px var(--hv-line)" }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); const v = fromX(e); onChange({ level: v, on: v > 0 }); }}
          onPointerMove={(e) => { if (dragging) { const v = fromX(e); onChange({ level: v, on: v > 0 }); } }}
          onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)} onKeyDown={key}>
          <motion.div className="absolute inset-y-0 left-0" initial={false} style={{ background: WARMTH[l.warmth].color }}
            animate={{ width: `${l.level}%`, opacity: l.on ? 1 : 0.28, boxShadow: lit ? `0 0 40px 4px ${WARMTH[l.warmth].color}` : "0 0 0 0 rgba(0,0,0,0)" }}
            transition={dragging ? { duration: 0 } : { duration: 0.5, ease: EASE }} />
          <Lightbulb className="absolute top-1/2 left-[18px] size-6 -translate-y-1/2 transition-colors" style={{ color: lit && l.level > 12 ? "#17171a" : "var(--hv-ink)" }} aria-hidden="true" />
          <span className="absolute top-1/2 right-[18px] -translate-y-1/2 text-[22px] font-semibold transition-colors" style={{ color: lit && l.level >= 88 ? "#17171a" : "var(--hv-ink)" }}>{l.level}%</span>
        </div>
        <div className="flex gap-2" role="group" aria-label={`${roomName} light colour`}>
          {(Object.keys(WARMTH) as Warmth[]).map((w) => (
            <motion.button key={w} type="button" aria-pressed={l.warmth === w} whileTap={{ scale: 0.95 }} onClick={() => onChange({ warmth: w, on: true })}
              className="inline-flex h-10 flex-1 items-center lg:h-9 justify-center gap-2 rounded-full px-3 text-[12.5px] font-semibold transition-[box-shadow,color]"
              style={{ background: "var(--hv-well)", color: l.warmth === w ? "var(--hv-ink)" : "var(--hv-muted)", boxShadow: l.warmth === w ? "inset 0 0 0 1.5px var(--hv-ink2)" : "none" }}>
              <i className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]" style={{ background: WARMTH[w].color }} aria-hidden="true" />
              {WARMTH[w].label}
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductTile({ p, roomName, img, onToggle }: { p: Product; roomName: string; img: string; onToggle: () => void }) {
  const [flips, setFlips] = useState(0);
  const t = TONES[p.tone];
  const stat: { icon: LucideIcon; value: string; state: string } =
    p.kind === "speaker" ? { icon: Volume2, value: p.on ? "42%" : "0%", state: p.on ? "Playing" : "Paused" }
    : p.kind === "purifier" ? { icon: AirVent, value: p.on ? "220 m³/h" : "—", state: p.on ? "Auto" : "Off" }
    : { icon: Battery, value: "86%", state: p.on ? "Cleaning…" : "Docked" };
  return (
    <section className={`relative flex h-full min-h-[210px] flex-col overflow-hidden rounded-[22px] p-3.5 pl-4 sm:min-h-[228px] sm:p-4 lg:min-h-[180px] lg:p-3.5 lg:pl-4 sm:pl-[18px] ${p.on ? "hv-ontone" : ""}`} style={{ color: p.on ? t.ink : "var(--hv-ink)", transition: "color .4s ease" }}>
      <span className="hv-card absolute inset-0" aria-hidden="true" />
      <motion.span className="absolute inset-0" style={{ background: t.bg }} initial={false} animate={{ opacity: p.on ? 1 : 0 }} transition={{ duration: 0.45, ease: EASE }} aria-hidden="true" />
      {flips > 0 && p.on && (
        <motion.span key={flips} className="pointer-events-none absolute top-5 right-6 size-24 rounded-full bg-white" initial={{ scale: 0, opacity: 0.55 }} animate={{ scale: 5, opacity: 0 }} transition={{ duration: 0.9, ease: EASE }} aria-hidden="true" />
      )}
      <Head title={p.name} sub={roomName} on={p.on} onTone={p.on} onToggle={() => { setFlips((n) => n + 1); onToggle(); }} />
      <motion.span className="relative z-[1] -mx-1 mt-1 -mb-6 flex min-h-[110px] lg:min-h-[88px] flex-1 items-end justify-center" initial={false} animate={{ scale: p.on ? 1 : 0.9, y: p.on ? 0 : 10 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}>
        {p.kind === "speaker" && p.on && <span aria-hidden="true"><i className="hv-ring" /><i className="hv-ring" style={{ animationDelay: "1s" }} /><i className="hv-ring" style={{ animationDelay: "2s" }} /></span>}
        {p.kind === "purifier" && p.on && <span aria-hidden="true">{[38, 47, 56, 64].map((x, i) => <i key={x} className="hv-breeze" style={{ left: `${x}%`, animationDelay: `${i * 0.55}s` }} />)}</span>}
        <img src={img} alt="" draggable={false} className={`relative max-h-[140px] w-auto max-w-[86%] object-contain sm:max-h-[156px] lg:max-h-[96px] ${p.kind === "vacuum" && p.on ? "hv-sweep" : ""}`}
          style={{ filter: p.on ? "drop-shadow(0 14px 18px rgba(0,0,0,0.28))" : "grayscale(0.75) drop-shadow(0 8px 12px rgba(0,0,0,0.2))", opacity: p.on ? 1 : 0.78, transition: "filter .5s ease, opacity .5s ease" }} />
      </motion.span>
      <div className="relative z-[2] mt-2.5 flex min-h-11 items-center gap-2 rounded-full py-1.5 pr-2 pl-3 transition-colors" style={{ background: p.on ? "rgba(255, 255, 255, 0.3)" : "var(--hv-card2)" }}>
        <stat.icon className="size-[18px] shrink-0" aria-hidden="true" />
        <b className="truncate text-[13.5px] font-semibold">{stat.value}</b>
        <span className="ml-auto shrink-0 text-xs font-bold">{stat.state}</span>
      </div>
    </section>
  );
}

function MiniTile({ m, roomName, onToggle }: { m: Mini; roomName: string; onToggle: () => void }) {
  const meta = MINI[m.kind];
  return (
    <motion.button type="button" aria-pressed={m.on} aria-label={`${m.name}, ${roomName}`} whileTap={{ scale: 0.96 }} onClick={onToggle}
      className="relative flex h-full min-h-[132px] flex-col gap-2.5 overflow-hidden rounded-[22px] p-3.5 lg:min-h-[112px] lg:gap-1.5 lg:p-3 text-left" style={{ color: m.on ? "var(--hv-on-accent)" : "var(--hv-ink)", transition: "color .35s ease" }}>
      <span className="hv-card absolute inset-0" aria-hidden="true" />
      <motion.span className="absolute inset-0" style={{ background: "var(--hv-accent-fill)" }} initial={false} animate={{ opacity: m.on ? 1 : 0 }} transition={{ duration: 0.4, ease: EASE }} aria-hidden="true" />
      <span className="relative flex items-center justify-between gap-2">
        <b className="truncate text-[15px] font-semibold sm:text-[17px]">{m.name}</b>
        <Power className="size-4 shrink-0 opacity-80" aria-hidden="true" />
      </span>
      <span className="relative flex flex-1 flex-col items-center justify-center gap-2 lg:gap-1.5">
        <motion.span key={String(m.on)} initial={{ scale: 0.7, rotate: m.on ? -20 : 0 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 380, damping: 14 }}
          className="grid size-12 place-items-center rounded-full lg:size-10" style={{ background: m.on ? "rgba(255, 255, 255, 0.22)" : "var(--hv-card2)" }}>
          <meta.icon className="size-[22px]" aria-hidden="true" />
        </motion.span>
        <small className="text-center text-xs font-semibold">{m.on ? meta.on : meta.off}</small>
      </span>
    </motion.button>
  );
}

function WeatherCard({ hour, userName, img }: { hour: number; userName: string; img: HoviraImages }) {
  const [tomorrow, setTomorrow] = useState(false);
  const night = hour >= 19 || hour < 6;
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const w = tomorrow ? { src: img.weatherRain, hi: 17, lo: 11, text: "Light rain, take a coat" } : { src: night ? img.weatherNight : img.weatherPartly, hi: 24, lo: 17, text: night ? "Clear night · feels 22°" : "Partly cloudy · feels 25°" };
  return (
    <section className="hv-card relative flex h-full min-h-[132px] items-center lg:min-h-[112px] lg:py-3 gap-3 p-4 pr-14 sm:gap-4">
      <AnimatePresence mode="wait" initial={false}>
        <motion.img key={w.src} src={w.src} alt="" className="w-[84px] shrink-0 drop-shadow-[0_10px_14px_rgba(0,0,0,0.25)] sm:w-[100px]" initial={{ opacity: 0, scale: 0.8, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35, ease: EASE }} />
      </AnimatePresence>
      <div className="min-w-0">
        <p className="hv-muted truncate text-[12.5px] font-semibold">{tomorrow ? "Tomorrow" : `${greet}, ${userName}`}</p>
        <p className="mt-0.5"><b className="text-[44px] leading-none font-semibold tracking-[-0.04em] sm:text-[54px] lg:text-[46px]">{w.hi}°</b><span className="hv-muted ml-1 text-[22px] font-medium">/{w.lo}°</span></p>
        <p className="hv-muted mt-1.5 text-[12.5px]">{w.text}</p>
      </div>
      <button type="button" aria-pressed={tomorrow} aria-label="Show tomorrow's weather" onClick={() => setTomorrow((v) => !v)} className="hv-hover absolute top-3 right-3 grid size-9 place-items-center rounded-full" style={{ background: tomorrow ? "var(--hv-card2)" : "transparent" }}>
        <ChevronRight className={`size-[18px] transition-transform ${tomorrow ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
    </section>
  );
}

function Segment<T extends string>({ value, options, onChange, label, uid }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string; uid: string }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full p-1" style={{ background: "var(--hv-well)" }}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className="relative h-8 rounded-full px-3.5 text-[12.5px] font-semibold" style={{ color: value === o.id ? "var(--hv-ink)" : "var(--hv-muted)" }}>
          {value === o.id && <motion.span layoutId={`${uid}-seg`} className="absolute inset-0 rounded-full" style={{ background: "var(--hv-card2)", boxShadow: "inset 0 0 0 1px var(--hv-line2)" }} transition={SPRING} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function Kpi({ icon: Icon, label, value, foot, bg, ink, delay }: { icon: LucideIcon; label: string; value: string; foot: string; bg: string; ink: string; delay: number }) {
  return (
    <motion.div variants={cardIn} transition={{ delay }} className="flex min-h-[116px] flex-col rounded-[22px] p-4" style={{ background: bg, color: ink }}>
      <span className="flex items-center gap-2 text-[12.5px] font-semibold"><Icon className="size-[17px]" aria-hidden="true" />{label}</span>
      <span className="mt-2.5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">{value}</span>
      <span className="mt-auto pt-2.5 text-xs font-semibold opacity-90">{foot}</span>
    </motion.div>
  );
}

const loadColor = (v: number, max: number) => (v / max > 0.7 ? TONES.coral.bg : v / max > 0.4 ? TONES.amber.bg : TONES.green.bg);

function UsageChart({ hour, uid }: { hour: number; uid: string }) {
  const [range, setRange] = useState<"today" | "week">("today");
  const today = HOURLY.slice(0, hour + 1).reduce((s, v) => s + v, 0);
  const days = useMemo(() => {
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const d = new Date().getDay();
    return Array.from({ length: 7 }, (_, i) => names[(d - 6 + i + 7) % 7]);
  }, []);
  const data = range === "today" ? HOURLY : [...WEEK, Math.round(today * 10) / 10];
  const live = range === "today" ? hour : 6;
  const [sel, setSel] = useState(live);
  useEffect(() => setSel(live), [live, range]);
  const max = Math.max(...data);
  const label = (i: number) => (range === "today" ? `${String(i).padStart(2, "0")}:00` : i === 6 ? "Today" : days[i]);
  const area = useRef<HTMLDivElement>(null);
  const pick = (e: { clientX: number }) => { const r = area.current?.getBoundingClientRect(); if (r) setSel(clamp(Math.floor(((e.clientX - r.left) / r.width) * data.length), 0, data.length - 1)); };
  const future = (i: number) => range === "today" && i > hour;
  return (
    <section className="hv-card flex w-full flex-col p-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold">{range === "today" ? "Today's usage" : "This week"}</h3>
          <p className="hv-muted text-[12.5px]">{range === "today" ? "kWh per hour, whole home" : "kWh per day"}</p>
        </div>
        <Segment value={range} onChange={setRange} label="Chart range" uid={uid} options={[{ id: "today", label: "Today" }, { id: "week", label: "Week" }]} />
      </div>
      <div className="mt-4 flex items-baseline gap-2" aria-live="polite">
        <b className="text-[34px] leading-none font-semibold tracking-[-0.025em]">{data[sel].toFixed(1)}</b>
        <span className="hv-muted text-[13.5px] font-semibold">kWh · {label(sel)}{future(sel) ? " (forecast)" : sel === live ? " (now)" : ""}</span>
      </div>
      <div ref={area} role="slider" tabIndex={0} aria-label={range === "today" ? "Hour" : "Day"} aria-valuemin={0} aria-valuemax={data.length - 1} aria-valuenow={sel} aria-valuetext={`${label(sel)}, ${data[sel].toFixed(1)} kWh`}
        onPointerDown={pick} onPointerMove={pick}
        onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); setSel((s) => clamp(s + d, 0, data.length - 1)); } }}
        className="mt-4 flex min-h-[170px] flex-1 touch-pan-y gap-[3px] rounded-xl sm:min-h-[190px] sm:gap-1">
        {data.map((v, i) => (
          <div key={`${range}-${i}`} className="relative min-w-0 flex-1">
            <motion.div className="absolute inset-x-0 bottom-0 origin-bottom rounded-[6px] sm:rounded-lg" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.7, delay: i * (range === "today" ? 0.022 : 0.06), ease: EASE }}
              style={{ height: `${Math.max(4, (v / max) * 100)}%`, background: future(i) ? "transparent" : loadColor(v, max), boxShadow: future(i) ? "inset 0 0 0 1.5px var(--hv-line2)" : i === sel ? "0 0 0 2px var(--hv-ink)" : "none", opacity: i === sel || future(i) ? 1 : 0.82 }} />
          </div>
        ))}
      </div>
      <div className="hv-muted mt-2 flex justify-between text-[11px] font-semibold" aria-hidden="true">
        {range === "today" ? ["00", "06", "12", "18", "23"].map((h) => <span key={h}>{h}:00</span>) : days.map((d, i) => <span key={d + i} className="flex-1 text-center">{i === 6 ? "Today" : d}</span>)}
      </div>
      <div className="hv-muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold" aria-hidden="true">
        {([["Low", TONES.green.bg], ["Medium", TONES.amber.bg], ["Peak", TONES.coral.bg]] as const).map(([l, c]) => <span key={l} className="flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: c }} />{l}</span>)}
      </div>
    </section>
  );
}

function EnergyView({ home, room, hour, uid }: { home: Home; room: RoomId; hour: number; uid: string }) {
  const meta = roomMeta(room), r = home[room];
  const today = HOURLY.slice(0, hour + 1).reduce((s, v) => s + v, 0);
  const watts = ROOMS.reduce((s, m) => s + roomWatts(m.id, home[m.id]), 0);
  const on = ROOMS.reduce((s, m) => s + onCount(home[m.id]), 0);
  const rows = [
    { id: "ac", name: "Air Conditioner", icon: Thermometer, color: "var(--hv-accent)", kwh: meta.acKwh, on: r.climate.on, w: acWatts(r, meta.now) },
    { id: "light", name: "Ceiling Lights", icon: Lightbulb, color: WARMTH.warm.color, kwh: meta.lightKwh, on: r.light.on, w: lightWatts(r) },
    ...r.products.map((p) => ({ id: p.id, name: p.name, icon: p.kind === "speaker" ? Volume2 : p.kind === "purifier" ? AirVent : Battery, color: TONES[p.tone].bg, kwh: p.kwh, on: p.on, w: p.watts })),
    ...r.minis.map((m) => ({ id: m.id, name: m.name, icon: MINI[m.kind].icon, color: TONES.coral.bg, kwh: m.kwh, on: m.on, w: m.watts })),
  ].sort((a, b) => b.kwh - a.kwh);
  const top = rows[0]?.kwh ?? 1;
  return (
    <motion.div initial="hidden" animate="show" transition={{ staggerChildren: 0.06 }} className="flex flex-col gap-3 @2xl/hvwin:gap-3.5">
      <div className="grid grid-cols-2 gap-3 @4xl/hvwin:grid-cols-4 @2xl/hvwin:gap-3.5">
        <Kpi icon={Zap} label="Used today" value={`${today.toFixed(1)} kWh`} foot={`Since midnight · ${String(hour).padStart(2, "0")}:00`} bg="var(--hv-accent-fill)" ink="var(--hv-on-accent)" delay={0} />
        <Kpi icon={Gauge} label="Drawing now" value={`${(watts / 1000).toFixed(2)} kW`} foot={`${on} devices on`} bg={TONES.green.bg} ink={TONES.green.ink} delay={0.05} />
        <Kpi icon={Coins} label="Cost today" value={`$${(today * PRICE).toFixed(2)}`} foot={`$${PRICE.toFixed(2)} per kWh`} bg={TONES.amber.bg} ink={TONES.amber.ink} delay={0.1} />
        <Kpi icon={TrendingDown} label="Vs yesterday" value="−8%" foot="Same time yesterday" bg={TONES.coral.bg} ink={TONES.coral.ink} delay={0.15} />
      </div>
      <div className="grid grid-cols-1 gap-3 @4xl/hvwin:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] @2xl/hvwin:gap-3.5">
        <motion.div variants={cardIn} className="flex"><UsageChart hour={hour} uid={uid} /></motion.div>
        <motion.section variants={cardIn} className="hv-card p-[18px]">
          <h3 className="text-[15px] font-semibold">Usage in {meta.name}</h3>
          <p className="hv-muted text-[12.5px]">Today, by device</p>
          <ul className="mt-3 flex flex-col gap-1">
            {rows.map((d, i) => (
              <li key={`${room}-${d.id}`} className="flex items-center gap-3 rounded-2xl py-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-full" style={{ background: "var(--hv-card2)" }}><d.icon className="size-[17px]" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-[13.5px] font-semibold">
                    <span className="truncate">{d.name}</span><span className="shrink-0">{d.kwh.toFixed(2)} kWh</span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full" style={{ background: "var(--hv-well)" }}>
                    <motion.span className="block h-full rounded-full" style={{ background: d.color }} initial={{ width: 0 }} animate={{ width: `${(d.kwh / top) * 100}%` }} transition={{ duration: 0.8, delay: 0.2 + i * 0.05, ease: EASE }} />
                  </span>
                  <span className="hv-muted mt-1 flex items-center gap-1.5 text-[11.5px] font-semibold">
                    {d.on && <i className="hv-live size-1.5 rounded-full bg-[#ff5a4f]" aria-hidden="true" />}{d.on ? `${d.w} W now` : "Off"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </motion.section>
      </div>
    </motion.div>
  );
}

function ScenesView({ active, onRun }: { active: SceneId | null; onRun: (s: Scene) => void }) {
  return (
    <motion.div initial="hidden" animate="show" transition={{ staggerChildren: 0.07 }} className="grid grid-cols-1 gap-3 @xl/hvwin:grid-cols-2 @5xl/hvwin:grid-cols-4 @2xl/hvwin:gap-3.5">
      {SCENES.map((s) => {
        const on = active === s.id;
        return (
          <motion.button key={s.id} type="button" variants={cardIn} aria-pressed={on} onClick={() => onRun(s)} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }}
            className="hv-card relative flex min-h-[240px] flex-col p-[18px] text-left" style={{ boxShadow: on ? "inset 0 0 0 2px var(--hv-accent-text)" : undefined, background: on ? "var(--hv-card2)" : undefined }}>
            <span className="flex items-start justify-between">
              <motion.span className="grid size-14 place-items-center rounded-[18px]" style={{ background: s.color, color: s.ink }} animate={on ? { rotate: [0, -8, 6, 0], scale: [1, 1.08, 1] } : { rotate: 0, scale: 1 }} transition={{ duration: 0.6 }}>
                <s.icon className="size-7" strokeWidth={1.8} aria-hidden="true" />
              </motion.span>
              <AnimatePresence>
                {on && (
                  <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-bold" style={{ background: "var(--hv-accent-fill)", color: "var(--hv-on-accent)" }}>
                    <Check className="size-3.5" aria-hidden="true" />Active
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className="mt-4 text-[20px] font-semibold tracking-[-0.015em]">{s.name}</span>
            <span className="hv-muted mt-0.5 text-[13.5px]">{s.blurb}</span>
            <span className="mt-4 flex flex-col gap-1.5">
              {s.lines.map((l) => <span key={l} className="flex items-start gap-2 text-[12.5px] font-semibold" style={{ color: "var(--hv-ink2)" }}><i className="mt-[6px] size-1.5 shrink-0 rounded-full" style={{ background: "var(--hv-accent-text)" }} aria-hidden="true" />{l}</span>)}
            </span>
            <span className="mt-auto pt-4 text-[12.5px] font-semibold" style={{ color: "var(--hv-accent-text)" }}>{on ? "Running now · tap to re-apply" : "Tap to run"}</span>
          </motion.button>
        );
      })}
    </motion.div>
  );
}

function ViewNav({ view, setView, uid, vertical }: { view: View; setView: (v: View) => void; uid: string; vertical: boolean }) {
  return (
    <nav aria-label="Views" className={`flex items-center ${vertical ? "flex-col gap-2.5" : "gap-1"}`}>
      {VIEWS.map((v) => {
        const active = view === v.id;
        return (
          <button key={v.id} type="button" aria-label={v.label} aria-current={active ? "page" : undefined} onClick={() => setView(v.id)}
            className={`group relative grid place-items-center rounded-full ${vertical ? "size-[52px]" : "size-10"} ${active ? "" : "hv-hover"}`} style={{ color: active ? "var(--hv-on-accent)" : "var(--hv-ink2)" }}>
            {active && <motion.span layoutId={`${uid}-nav-${vertical ? "v" : "h"}`} className="absolute inset-0 rounded-full" style={{ background: "var(--hv-accent-fill)" }} transition={SPRING} />}
            <v.icon className={`relative ${vertical ? "size-[22px]" : "size-5"}`} strokeWidth={1.9} aria-hidden="true" />
            {vertical && <span className="pointer-events-none absolute left-full ml-3 rounded-[9px] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" style={{ background: "var(--hv-glass-solid)", color: "var(--hv-ink)", boxShadow: "var(--hv-shadow)" }}>{v.label}</span>}
          </button>
        );
      })}
    </nav>
  );
}

function RoomBar({ room, setRoom, uid }: { room: RoomId; setRoom: (r: RoomId) => void; uid: string }) {
  const onKey = (e: ReactKeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const i = ROOMS.findIndex((r) => r.id === room);
    setRoom(ROOMS[(i + d + ROOMS.length) % ROOMS.length].id);
  };
  return (
    <nav aria-label="Rooms" onKeyDown={onKey} className="hv-dock sticky bottom-3 z-30 mx-auto -mt-[38px] flex w-fit max-w-full items-center rounded-full p-1.5 sm:bottom-5 lg:absolute lg:bottom-4 lg:left-1/2 lg:mt-0 lg:-translate-x-1/2">
      <div className="hv-noscroll flex items-center gap-0.5 overflow-x-auto sm:gap-1">
        {ROOMS.map((r) => {
          const active = r.id === room;
          return (
            <button key={r.id} type="button" aria-pressed={active} onClick={() => setRoom(r.id)}
              className="relative inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-[14px] whitespace-nowrap transition-colors sm:h-[50px] sm:px-6 sm:text-[17px]"
              style={{ color: active ? "var(--hv-ink)" : "var(--hv-muted)", fontWeight: active ? 600 : 500 }}>
              {active && <motion.span layoutId={`${uid}-room`} className="absolute inset-0 rounded-full" style={{ background: "var(--hv-card2)", boxShadow: "inset 0 0 0 1px var(--hv-line2)" }} transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className="relative sm:hidden">{r.short}</span>
              <span className="relative hidden sm:inline">{r.name}</span>
              {active && <i className="relative size-1.5 rounded-full bg-[#ff5a4f]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default function HoviraDashboard({
  homeName = "Haddad Home",
  userName = "Noor",
  theme: themeProp = "dark",
  accent = "#4f7cff",
  glassBlur = 24,
  glassTint = 18,
  images,
  className = "",
}: HoviraDashboardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const img: HoviraImages = { ...IMAGES, ...images };
  const [theme, setTheme] = useState<Theme>(themeProp);
  useEffect(() => setTheme(themeProp), [themeProp]);
  const [view, setView] = useState<View>("home");
  const [room, setRoomState] = useState<RoomId>("living");
  const [dir, setDir] = useState(1);
  const [home, setHome] = useState<Home>(initialHome);
  const [scene, setScene] = useState<SceneId | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [hour, setHour] = useState(18);
  useEffect(() => {
    setHour(new Date().getHours());
    for (const k of ["living", "bedroom", "kitchen"] as const) { const i = new Image(); i.src = img[k]; }
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  const meta = roomMeta(room);
  const r = home[room];
  const say = (text: string) => setToast({ id: Date.now(), text });
  const mutate = (fn: (h: Home) => void) => setHome((prev) => { const next = structuredClone(prev); fn(next); return next; });
  const setRoom = (id: RoomId) => {
    if (id === room) return;
    setDir(ROOMS.findIndex((x) => x.id === id) > ROOMS.findIndex((x) => x.id === room) ? 1 : -1);
    setRoomState(id);
  };
  const stepRoom = (d: number) => { const i = ROOMS.findIndex((x) => x.id === room); setRoom(ROOMS[(i + d + ROOMS.length) % ROOMS.length].id); };
  const toggleDevice = (id: string) => mutate((h) => { for (const d of allDevices(h[room])) if (d.id === id) d.on = !d.on; });
  const vars = useMemo(() => themeVars(theme, meta, accent, glassBlur, glassTint), [theme, meta, accent, glassBlur, glassTint]);
  const totalOn = ROOMS.reduce((s, m) => s + onCount(home[m.id]), 0);
  const kw = ROOMS.reduce((s, m) => s + roomWatts(m.id, home[m.id]), 0) / 1000;
  const slug = homeName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "home";
  const blurKey = `${room}Blur` as const;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`hv-root relative isolate min-h-[100dvh] w-full overflow-x-clip lg:h-[100dvh] lg:overflow-hidden ${className}`} style={vars} data-theme={theme}>
        <style>{STYLES}</style>

        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.div key={room} className="absolute -inset-6" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease: EASE }}>
                <img src={img[blurKey]} alt="" className="absolute inset-0 size-full object-cover" />
                <img src={img[room]} alt="" className="absolute inset-0 size-full object-cover" />
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-0 transition-colors duration-500" style={{ background: "var(--hv-scrim)" }} />
          </div>
        </div>

        <div className="relative mx-auto flex w-full max-w-7xl flex-col px-3 pt-4 pb-5 sm:px-5 sm:pt-5 lg:h-full lg:pt-4 lg:pr-8 lg:pb-5 lg:pl-[112px] 2xl:max-w-[100rem]">
            <div className="relative z-20 mb-3 flex shrink-0 items-center justify-between gap-2 sm:mb-4 sm:justify-center lg:mb-3 sm:gap-3.5">
              <div className="hv-chrome flex items-center gap-1.5 rounded-full p-1.5">
                <div className="lg:hidden"><ViewNav view={view} setView={setView} uid={uid} vertical={false} /></div>
                <div className="hidden items-center gap-1.5 lg:flex">
                  <button type="button" aria-label="Previous room" onClick={() => stepRoom(-1)} className="grid size-10 place-items-center rounded-full hv-hover" style={{ background: "var(--hv-card2)" }}><ChevronLeft className="size-5" aria-hidden="true" /></button>
                  <button type="button" aria-label="Next room" onClick={() => stepRoom(1)} className="grid size-10 place-items-center rounded-full hv-hover"><ChevronRight className="size-5" aria-hidden="true" /></button>
                </div>
              </div>
              <div className="hv-chrome hidden h-[52px] min-w-0 flex-[0_1_380px] items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold sm:flex" style={{ background: "var(--hv-addr)" }}>
                <Lock className="hv-muted size-[13px] shrink-0" aria-hidden="true" />
                <span className="shrink-0">{slug}</span>
                <span className="hv-muted truncate">/ {view === "home" ? meta.slug : view}</span>
              </div>
              <div className="hv-chrome flex items-center rounded-full p-1.5">
                <motion.button type="button" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} whileTap={{ scale: 0.9 }} className="grid size-10 place-items-center overflow-hidden rounded-full" style={{ background: "var(--hv-card2)" }}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={theme} initial={{ y: 16, opacity: 0, rotate: -40 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: -16, opacity: 0, rotate: 40 }} transition={{ duration: 0.25 }}>
                      {theme === "dark" ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>

            <div className="relative lg:min-h-0 lg:flex-1">
            <aside className="absolute top-1/2 right-full z-20 mr-5 hidden -translate-y-1/2 flex-col gap-4 lg:flex">
              <div className="hv-chrome rounded-full p-2"><ViewNav view={view} setView={setView} uid={uid} vertical /></div>
              <div className="hv-chrome flex flex-col gap-1.5 rounded-full p-[7px]">
                {([
                  { label: "All lights off", icon: LightbulbOff, run: () => { mutate((h) => { for (const id of Object.keys(h) as RoomId[]) h[id].light.on = false; }); setScene(null); say("All lights off"); } },
                  { label: "Everything off", icon: Power, run: () => { mutate((h) => { for (const id of Object.keys(h) as RoomId[]) { h[id].light.on = false; h[id].climate.on = false; for (const d of allDevices(h[id])) d.on = d.kind === "wifi"; } }); setScene(null); say("Everything off except Wi-Fi"); } },
                ]).map((a) => (
                  <motion.button key={a.label} type="button" aria-label={a.label} onClick={a.run} whileTap={{ scale: 0.9 }} className="group hv-hover relative grid size-11 place-items-center rounded-full" style={{ color: "var(--hv-ink2)" }}>
                    <a.icon className="size-5" strokeWidth={1.9} aria-hidden="true" />
                    <span className="pointer-events-none absolute left-full ml-3 rounded-[9px] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" style={{ background: "var(--hv-glass-solid)", color: "var(--hv-ink)", boxShadow: "var(--hv-shadow)" }}>{a.label}</span>
                  </motion.button>
                ))}
              </div>
            </aside>
            <main className="hv-glass relative rounded-[30px] p-2 pb-[58px] sm:rounded-[36px] sm:p-3 sm:pb-[58px] lg:flex lg:h-full lg:flex-col lg:pb-2.5">
              <h1 className="sr-only">{homeName}: {view === "home" ? meta.name : VIEWS.find((v) => v.id === view)?.label}</h1>
              <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 top-3 z-40 flex justify-center px-4">
                <AnimatePresence>
                  {toast && (
                    <motion.span key={toast.id} initial={{ opacity: 0, y: -12, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}
                      className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-semibold" style={{ background: "var(--hv-glass-solid)", boxShadow: "inset 0 0 0 1px var(--hv-line2), var(--hv-shadow-lg)" }}>
                      <Check className="size-4" style={{ color: "var(--hv-accent-text)" }} aria-hidden="true" />{toast.text}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <header className="hv-card flex shrink-0 items-center gap-3 rounded-[24px] p-2 pr-3 sm:p-2.5 sm:pr-3.5 lg:p-2 lg:pr-3.5">
                <div className="relative h-14 w-16 shrink-0 sm:h-16 sm:w-[74px]">
                  <AnimatePresence initial={false}>
                    <motion.img key={room} src={img[room]} alt="" className="absolute inset-0 size-full rounded-[15px] object-cover" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} />
                  </AnimatePresence>
                  <span className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-lg" style={{ background: "var(--hv-accent-fill)", color: "var(--hv-on-accent)", boxShadow: "0 0 0 3px var(--hv-glass-solid)" }}><House className="size-[15px]" strokeWidth={2} aria-hidden="true" /></span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[17px] font-semibold tracking-[-0.01em]">{homeName}</p>
                  <p className="hv-muted flex items-center gap-1.5 truncate text-xs">
                    <i className="hv-live size-1.5 shrink-0 rounded-full bg-[#ff5a4f]" aria-hidden="true" />
                    <span className="truncate">{totalOn} devices on · {kw.toFixed(2)} kW</span>
                  </p>
                </div>
                <span className="hidden h-10 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold md:inline-flex" style={{ background: "var(--hv-card2)" }}>
                  <Thermometer className="size-4" style={{ color: "#f4b63f" }} aria-hidden="true" />{meta.now}° inside
                </span>
                <span className="hv-muted hidden text-[17px] whitespace-nowrap lg:inline">Hi, <b className="font-semibold" style={{ color: "var(--hv-ink)" }}>{userName}</b></span>
                <img src={img.avatar} alt="" className="size-10 shrink-0 rounded-full object-cover sm:size-11" />
              </header>

              <div className="hv-scroll @container/hvwin px-0.5 pt-3 pb-1 sm:pt-3.5 lg:-mr-1.5 lg:min-h-0 lg:flex-1 lg:overflow-x-hidden lg:overflow-y-auto lg:pr-1.5 lg:pb-[68px]">
                <AnimatePresence mode="wait" initial={false}>
                  {view === "home" && (
                    <motion.div key={`home-${room}`} initial={{ opacity: 0, x: dir * 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -20 }} transition={{ duration: 0.35, ease: EASE }}>
                      <motion.div className="hv-home" initial="hidden" animate="show" transition={{ staggerChildren: 0.06 }}>
                        <motion.div variants={cardIn} style={{ gridArea: "big" }}>
                          <ClimateCard roomName={meta.name} now={meta.now} c={r.climate} uid={`${uid}-${room}`} onChange={(p) => { mutate((h) => { h[room].climate = { ...h[room].climate, ...p }; }); }} />
                        </motion.div>
                        <motion.div variants={cardIn} style={{ gridArea: "light" }}>
                          <LightCard roomName={meta.name} l={r.light} onChange={(p) => mutate((h) => { h[room].light = { ...h[room].light, ...p }; })} />
                        </motion.div>
                        {r.products.map((p, i) => (
                          <motion.div key={p.id} variants={cardIn} style={{ gridArea: i ? "t2" : "t1" }}>
                            <ProductTile p={p} roomName={meta.name} img={img[p.kind]} onToggle={() => toggleDevice(p.id)} />
                          </motion.div>
                        ))}
                        <motion.div variants={cardIn} style={{ gridArea: "wx" }}><WeatherCard hour={hour} userName={userName} img={img} /></motion.div>
                        <motion.div variants={cardIn} style={{ gridArea: "small" }} className="grid grid-cols-2 gap-3">
                          {r.minis.map((m) => <MiniTile key={m.id} m={m} roomName={meta.name} onToggle={() => toggleDevice(m.id)} />)}
                        </motion.div>
                      </motion.div>
                    </motion.div>
                  )}
                  {view === "energy" && (
                    <motion.div key="energy" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
                      <EnergyView home={home} room={room} hour={hour} uid={uid} />
                    </motion.div>
                  )}
                  {view === "scenes" && (
                    <motion.div key="scenes" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
                      <ScenesView active={scene} onRun={(s) => { mutate(s.apply); setScene(s.id); say(`${s.name} scene on`); }} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </main>

            <RoomBar room={room} setRoom={setRoom} uid={uid} />
            </div>
        </div>
      </div>
    </MotionConfig>
  );
}
