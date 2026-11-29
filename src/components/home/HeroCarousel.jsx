import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Blocks,
  Layers,
} from 'lucide-react';
import { WORK_CONFIGS, useWorkStore } from '@/lib/crd-work-store';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import { motion, AnimatePresence } from 'framer-motion';

export default function HeroCarousel({ workSlides = WORK_CONFIGS }) {
  const { activeWorkId } = useWorkStore();
  const slides = useMemo(() => {
    const list = Array.isArray(workSlides) && workSlides.length > 0 ? workSlides : WORK_CONFIGS;
    return list.slice(0, 9);
  }, [workSlides]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!activeWorkId || !slides.length) return;
    const matchedIdx = slides.findIndex((s) => s.id === activeWorkId);
    if (matchedIdx >= 0 && matchedIdx !== activeIndex) {
      setActiveIndex(matchedIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkId, slides]);

  if (!slides.length) return null;

  const active = slides[activeIndex];
  const description = active.desc || active.processFlow || '';

  return (
    <section
      id="crd-top-hero"
      className="relative pt-24 md:pt-28 pb-8 md:pb-10 bg-background"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Minimal 3D Bento Hero Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Left Bento Card: Clean Command Intro */}
          <div className="xl:col-span-7 bento-card p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <span>CRD WEB Operational Center</span>
                <span aria-hidden="true">·</span>
                <span className="text-muted-foreground font-medium">
                  WORK 1–9 · Gemini AI · Zero-PII 100%
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4"
                >
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-foreground leading-[1.12] tracking-tight">
                    {active.name}
                  </h1>
                  <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
                    {description}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                      workId: active.id || 1,
                      source: 'hero-carousel',
                      scrollTarget: 'active-work-control-panel',
                    })
                  }
                  className="bento-pill-primary h-11 px-6 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>เปิดแผงควบคุม WORK {active.id}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_WORK_WINDOW, {
                      workId: active.id || 1,
                      source: 'hero-carousel',
                    })
                  }
                  className="bento-pill-btn h-11 px-5 text-sm font-semibold text-foreground inline-flex items-center gap-2 cursor-pointer"
                >
                  <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>หน้าต่างเลเยอร์</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
                      targetId: 'crd-workspace-hub',
                      source: 'hero-carousel',
                    })
                  }
                  className="bento-pill-btn h-11 px-5 text-sm font-semibold text-foreground inline-flex items-center gap-2 cursor-pointer"
                >
                  <Blocks className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                  <span>เครื่องมือปฏิบัติงาน</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_AI_COPILOT, {
                      workId: active.id || 1,
                      source: 'hero-carousel',
                    })
                  }
                  className="bento-pill-btn h-11 px-5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>ถาม Gemini AI</span>
                </button>
              </div>

              {/* Clean Slide Navigation */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/60">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx = (activeIndex - 1 + slides.length) % slides.length;
                      setActiveIndex(prevIdx);
                      dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                        workId: slides[prevIdx].id,
                        source: 'hero-carousel-prev',
                        scrollTarget: false,
                      });
                    }}
                    className="bento-pill-btn h-9 w-9 inline-flex items-center justify-center text-foreground cursor-pointer"
                    aria-label="ขั้นตอนก่อนหน้า"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (activeIndex + 1) % slides.length;
                      setActiveIndex(nextIdx);
                      dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                        workId: slides[nextIdx].id,
                        source: 'hero-carousel-next',
                        scrollTarget: false,
                      });
                    }}
                    className="bento-pill-btn h-9 w-9 inline-flex items-center justify-center text-foreground cursor-pointer"
                    aria-label="ขั้นตอนถัดไป"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="ml-2 text-xs font-mono text-muted-foreground tabular-nums">
                    WORK {activeIndex + 1} / {slides.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                  {slides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => {
                        setActiveIndex(index);
                        dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                          workId: slide.id,
                          source: 'hero-carousel-dot',
                          scrollTarget: false,
                        });
                      }}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        index === activeIndex
                          ? 'w-7 bg-indigo-600'
                          : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-indigo-400'
                      }`}
                      aria-label={`เลือก WORK ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Bento Card: Original WORK 1–9 Cartoon Artwork in Minimal 3D Frame */}
          <div className="xl:col-span-5 bento-card p-3 sm:p-4 flex flex-col gap-3">
            <div className="relative flex-1 min-h-[240px] sm:min-h-[280px] rounded-[22px] overflow-hidden bg-muted border border-border/70">
              <AnimatePresence mode="wait">
                <motion.img
                  key={active.id}
                  src={active.image}
                  alt={active.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                />
              </AnimatePresence>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent p-4">
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-white/80">
                      WORK {active.id} · CRD ILLUSTRATION
                    </div>
                    <div className="font-display font-bold text-base text-white truncate">
                      {active.name}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Horizontal Thumbnail Strip of WORK 1–9 Cartoon Art */}
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
              {slides.map((slide, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
                        workId: slide.id,
                        source: 'hero-carousel-thumb',
                        scrollTarget: false,
                      });
                    }}
                    className={`relative w-16 h-12 rounded-xl overflow-hidden shrink-0 border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 ring-2 ring-indigo-500/30 scale-[1.03]'
                        : 'border-border/70 opacity-75 hover:opacity-100'
                    }`}
                    title={slide.name}
                  >
                    <img
                      src={slide.image}
                      alt={slide.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-0.5 right-1 text-[9px] font-mono font-bold text-white drop-shadow">
                      W{slide.id}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
