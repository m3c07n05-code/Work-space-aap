"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* ── the curved row ──────────────────────────────────────────────
 * Scroll Tilted Grid turned on its side, with the tilt drawn as a curve.
 * One row of images streams from right to left around the inside of a
 * cylinder. The centre faces you flat, the ends bend toward you so each
 * end image curves along its length, and the ends fade into the page.
 *
 * A CSS box can't bend, so every tile is cut into SLICES vertical strips,
 * each a flat facet of the cylinder showing its share of the image. The
 * strips sit still inside their tile, each turned its own few degrees
 * round the cylinder's axis, and the tile (preserve-3d) is what moves: one
 * rotateY about that same axis carries the whole tile along the arc. A
 * tile is one animation, so its strips can never drift apart or show
 * different images. Only a tile's delay differs, and that sets where on
 * the arc it sits. The band is transform-only on the compositor; the fade
 * is a static mask over it.
 *
 * The only JS is a ResizeObserver that sizes the loop, and a handler that
 * hands a tile its next image each time it wraps, out of sight.
 * ─────────────────────────────────────────────────────────────── */

// Strips per tile. Each is a few degrees of arc, too little to read as a
// facet; fewer starts to show corners along the top and bottom edges. A
// tight curve wraps a tile round a wide arc, so it needs this many.
const SLICES = 16;

// Camera distance from the screen, as a multiple of the cylinder's radius.
// Just past the axis, so the ends come right up to the lens and swell; much
// further back and the row flattens out however tight the cylinder.
const CAMERA = 1.6;

/**
 * Cylinder radius, as a share of the hero's width, that puts the frame's
 * edge `bend` radians round the arc as seen through the camera:
 * r·sinθ · CAMERA / (CAMERA − 1 + cosθ) = width / 2, solved for r.
 */
function arc(bend: number) {
  return (CAMERA - 1 + Math.cos(bend)) / (2 * CAMERA * Math.sin(bend));
}

// A tile is never wider than this share of the hero, so a phone still
// shows its neighbours instead of one tile edge to edge.
const MAX_WIDTH = 55;

/**
 * Lays the loop on the cylinder. The radius puts the frame's edge `bend`
 * radians round the arc (see `arc`). Angles come back in degrees: `unit`
 * is the arc one tile-height spans, `limit` how far round a tile's centre
 * can go before the whole tile is off-screen, and `sweep` how far round
 * the loop's ends sit. The loop reaches past `limit`, so a tile only ever
 * wraps out of sight, and is rounded up to a whole number of tiles so the
 * gap never stretches.
 */
function measure(
  width: number,
  height: number,
  tile: number,
  aspect: number,
  gap: number,
  bend: number,
  imageCount = 9,
) {
  const radius = width * arc(bend);
  if (!(radius > 0))
    return { columns: 2, sweep: 0, unit: 0, limit: 0 };
  // Cap tile height relative to radius so a single tile never spans more than
  // ~34 degrees of arc on tall/full-screen viewports, preventing 3D overlap.
  const maxHFromArc = (radius * ((34 * Math.PI) / 180)) / Math.max(aspect, 0.5);
  const h = Math.min(
    (tile / 100) * height,
    ((MAX_WIDTH / 100) * width) / aspect,
    maxHFromArc,
  );
  if (!(h > 0))
    return { columns: 2, sweep: 0, unit: 0, limit: 0 };
  const deg = (rad: number) => (rad * 180) / Math.PI;
  const unit = deg(h / radius);
  const effectiveGap = Math.max(gap, 12);
  const pitch = (aspect + effectiveGap / 100) * unit;
  // Strictly clamp limit below 76 deg so tiles never fold back over the 90 deg
  // cylinder horizon or overlap adjacent tiles at the left/right edges.
  const rawLimit = deg(bend) + (aspect * unit) / 2;
  const limit = Math.min(75, rawLimit);
  const maxCols = Math.max(3, Math.min(60, imageCount > 0 ? imageCount : 9));
  const columns = Math.min(maxCols, Math.max(3, Math.ceil((2 * limit) / pitch)));
  const round = (n: number) => +n.toFixed(4);
  const sweep = round((columns * pitch) / 2);
  return {
    columns,
    sweep,
    unit: round(unit),
    limit: round(Math.min(sweep - 0.5, limit)),
  };
}

export type TiltedGridImage = {
  src: string;
  /** Only used if you drop the decorative treatment; the band is aria-hidden. */
  alt?: string;
};

export type TiltedGridHeroProps = {
  /**
   * Images run along the row in order. A tile takes its next image each
   * time it wraps off-screen, so the whole list plays through however
   * few tiles the frame needs. Short lists simply repeat.
   */
  images: TiltedGridImage[];
  /**
   * Seconds for the row to advance by one tile. Speed is per tile, not per
   * crossing, so a phone and an ultrawide move at the same pace.
   * @default 4
   */
  speed?: number;
  /** Tile height, as a percentage of the hero's height. @default 26 */
  tileHeight?: number;
  /** Tile width divided by tile height. @default 16 / 9 */
  aspectRatio?: number;
  /** Space between tiles, as a percentage of a tile's height. @default 6 */
  gap?: number;
  /** Vertical centre of the row, as a percentage of the hero's height. @default 56 */
  axis?: number;
  /**
   * How far the row has bent round by the frame's edge, in degrees. Higher
   * curls the ends harder toward the viewer. Clamped to 5–85.
   * @default 80
   */
  curve?: number;
  /** Width of the fade at each end, as a percentage of the hero's width. @default 12 */
  fade?: number;
  /** Enable dynamic living motion (Ken Burns floating drift, anime sheen sweep, and subtle vertical wave). @default true */
  animatedImages?: boolean;
  /** Content rendered above the band. */
  children?: React.ReactNode;
  className?: string;
};

export function TiltedGridHero({
  images,
  speed = 4,
  tileHeight = 26,
  aspectRatio = 16 / 9,
  gap = 6,
  axis = 56,
  curve = 80,
  fade = 12,
  animatedImages = true,
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & TiltedGridHeroProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const orbit = `tgh-o-${id}`;
  const tile = `tgh-t-${id}`;
  const bend = (Math.min(85, Math.max(5, curve)) * Math.PI) / 180;

  // Null until the observer has measured the hero. The band stays hidden
  // until then, so a first paint laid out for the wrong size never shows.
  const [layout, setLayout] = React.useState<ReturnType<typeof measure> | null>(
    null,
  );

  // The image each tile shows, as a position in the run of images. It
  // only changes when the tile wraps, which is out of sight, so a resize
  // never swaps an image on screen either.
  const [shown, setShown] = React.useState<Record<number, number>>({});

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const next = measure(
        width,
        height,
        tileHeight,
        aspectRatio,
        gap,
        bend,
        images.length,
      );
      setLayout((prev) =>
        prev?.columns === next.columns &&
        prev.sweep === next.sweep &&
        prev.unit === next.unit
          ? prev
          : next,
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [tileHeight, aspectRatio, gap, bend, images.length]);

  // Fetch every image up front. A tile picks up its next one just before
  // it comes back into view, too late to start loading it then.
  React.useEffect(() => {
    for (const { src } of images) new Image().src = src;
  }, [images]);

  const { columns, sweep, unit, limit } =
    layout ??
    measure(1200, 560, tileHeight, aspectRatio, gap, bend, images.length);

  const r = 100 * arc(bend);
  const maxArcCqw = +(
    (r * ((34 * Math.PI) / 180)) /
    Math.max(aspectRatio, 0.5)
  ).toFixed(4);

  // Every length is a multiple of the tile's height, which follows the
  // hero's height until MAX_WIDTH or maxArcCqw caps it so tiles never overlap.
  const u = (n: number) =>
    `calc(${+n.toFixed(4)} * min(${tileHeight}cqh, ${+(
      MAX_WIDTH / aspectRatio
    ).toFixed(4)}cqw, ${maxArcCqw}cqw))`;

  const radius = `${+r.toFixed(3)}cqw`;
  // Out to the axis, round it, back in: a box sits on the cylinder at the
  // angle rotateY gives it.
  const turn = (deg: number) =>
    `translateZ(${radius}) rotateY(${+deg.toFixed(4)}deg) translateZ(-${radius})`;

  // Beyond `limit` a tile is wholly off-screen, so it is hidden there. The
  // loop's ends, where it wraps, fall inside that stretch, and so do tiles
  // swinging round behind the camera.
  const hide = +(((sweep - limit) / (2 * sweep || 1)) * 100).toFixed(4);
  const css =
    `@keyframes ${orbit}{` +
    `from{transform:${turn(-sweep)}}to{transform:${turn(sweep)}}` +
    `0%,${hide}%,${100 - hide}%,100%{visibility:hidden}` +
    `${hide + 0.001}%,${100 - hide - 0.001}%{visibility:visible}}` +
    `@keyframes tgh-img-drift{` +
    `0%{transform:scale(1.06) translate(0%, 0%);filter:brightness(1) saturate(1.03);}` +
    `25%{transform:scale(1.13) translate(-2.0%, -1.4%);filter:brightness(1.06) saturate(1.10);}` +
    `50%{transform:scale(1.18) translate(1.6%, -0.9%);filter:brightness(1.10) saturate(1.16);}` +
    `75%{transform:scale(1.11) translate(-1.2%, 1.6%);filter:brightness(1.04) saturate(1.08);}` +
    `100%{transform:scale(1.06) translate(0%, 0%);filter:brightness(1) saturate(1.03);}}` +
    `@keyframes tgh-sheen-sweep{` +
    `0%{transform:translateX(-170%) skewX(-22deg);opacity:0;}` +
    `14%{opacity:0.8;}` +
    `34%{transform:translateX(260%) skewX(-22deg);opacity:0;}` +
    `100%{transform:translateX(260%) skewX(-22deg);opacity:0;}}` +
    `@keyframes tgh-float-bob{` +
    `0%,100%{transform:translateY(-3.5px);}` +
    `50%{transform:translateY(3.5px);}}` +
    // Pausing rather than removing the motion keeps the band whole
    `@media(prefers-reduced-motion:reduce){` +
    `.${tile},.tgh-img-motion,.tgh-sheen-motion,.tgh-float-motion{animation-play-state:paused}}`;

  const share = aspectRatio / SLICES;
  const duration = columns * speed;
  const mask = `linear-gradient(90deg,transparent,#000 ${fade}%,#000 ${
    100 - fade
  }%,transparent)`;

  return (
    <div
      ref={ref}
      className={cn("relative overflow-hidden", className)}
      {...props}
      style={{ containerType: "size", ...props.style }}
    >
      <style>{css}</style>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: layout ? 1 : 0,
          // A shared vanishing point on the row's centre line, so the ends
          // grow evenly above and below it as they come toward the viewer.
          perspective: `${+(r * CAMERA).toFixed(3)}cqw`,
          perspectiveOrigin: `50% ${axis}%`,
          maskImage: mask,
          WebkitMaskImage: mask,
          transform: "rotateX(3.5deg) rotateZ(-0.8deg)",
        }}
      >
        {Array.from({ length: columns }, (_, t) => {
          // Tile `columns - 1` starts nearest the exit and tile 0 furthest
          // back, so this numbers tiles in the order they come on.
          const first = columns - 1 - t;
          const img = images[(shown[t] ?? first) % Math.max(images.length, 1)];
          return (
            <div
              key={t}
              className={cn(tile, "absolute")}
              style={{
                left: `calc(50% - ${u(aspectRatio / 2)})`,
                top: `calc(${axis}% - ${u(0.5)})`,
                width: u(aspectRatio),
                height: u(1),
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                // Tile t starts t tiles along the loop.
                animation: `${orbit} ${duration}s linear ${-t * speed}s infinite`,
              }}
              onAnimationIteration={(e) => {
                // elapsedTime counts whole loops, missed events included.
                const lap = Math.round(e.elapsedTime / duration);
                setShown((prev) => {
                  const next = lap * columns + first;
                  return prev[t] === next ? prev : { ...prev, [t]: next };
                });
              }}
            >
              <div
                className={cn("w-full h-full", animatedImages && "tgh-float-motion")}
                style={{
                  transformStyle: "preserve-3d",
                  animation: animatedImages
                    ? `tgh-float-bob 6s ease-in-out ${-((t * 1.3) % 6)}s infinite`
                    : undefined,
                }}
              >
                {Array.from({ length: SLICES }, (_, k) => (
                  <div
                    key={k}
                    className={cn(
                      "absolute top-0 overflow-hidden bg-muted/80 backdrop-blur-xs",
                      k === 0 && "rounded-l-2xl border-l border-y border-cyan-400/35 shadow-[0_0_20px_rgba(34,230,255,0.3)]",
                      k > 0 && k < SLICES - 1 && "border-y border-cyan-400/20",
                      k === SLICES - 1 && "rounded-r-2xl border-r border-y border-pink-400/35 shadow-[0_0_20px_rgba(255,63,180,0.3)]",
                    )}
                    style={{
                      // Every strip starts at the tile's centre and is turned
                      // round the axis to its own place on the arc.
                      left: u((aspectRatio - share) / 2),
                      // A pixel wider than its share, so neighbouring facets
                      // overlap and no hairline opens between them. The last
                      // has no neighbour to cover.
                      width:
                        k === SLICES - 1 ? u(share) : `calc(${u(share)} + 1px)`,
                      height: u(1),
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: turn(
                        (aspectRatio / 2 - (k + 0.5) * share) * unit,
                      ),
                    }}
                  >
                    {img ? (
                      <div
                        className={cn("absolute top-0 will-change-transform", animatedImages && "tgh-img-motion")}
                        style={{
                          left: u(-k * share),
                          width: u(aspectRatio),
                          height: u(1),
                          transformOrigin: "center center",
                          animation: animatedImages
                            ? `tgh-img-drift 9s ease-in-out ${-((t * 1.8) % 9)}s infinite`
                            : undefined,
                        }}
                      >
                        <img
                          src={img.src}
                          alt={k === 0 ? (img.alt ?? "") : ""}
                          draggable={false}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover select-none pointer-events-none"
                        />
                        {/* Soft manga depth vignette */}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                        {/* Dynamic Manga Speedline Shimmer Sheen Sweep */}
                        {animatedImages && (
                          <div
                            className="tgh-sheen-motion pointer-events-none absolute inset-0 mix-blend-screen opacity-70"
                            style={{
                              background:
                                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 20%, rgba(255,255,255,0.85) 50%, rgba(34,230,255,0.65) 54%, rgba(255,63,180,0.55) 58%, transparent 100%)",
                              animation: `tgh-sheen-sweep 5.6s ease-in-out ${-((t * 1.4) % 5.6)}s infinite`,
                            }}
                          />
                        )}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {children}
    </div>
  );
}

export default TiltedGridHero;
