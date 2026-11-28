import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sliders, ChevronDown, Check, Zap, Sparkles, Layers, Home, LayoutGrid } from 'lucide-react';
import { useLogoState } from '@/lib/logo-store';
import { reopenIntroPortal, enterMainApp } from '@/lib/intro-store';
import { closeWorkWindow } from '@/lib/crd-work-store';

const LOGO_CLEAN_TRANSPARENT = '/assets/aistudio/natee_logo_clean.png';

/**
 * Individual Letter Definitions for "Natee"
 * Preserves the exact letterforms ("N", "a", "t", "e", "e"), cyber-circuit traces,
 * and cyan-to-magenta gradient identity while blending seamlessly with the
 * cartoon/anime cel-shaded aesthetic (zero dark rectangular smoke background).
 */
const NATEE_LETTERS = [
  {
    index: 0,
    char: 'N',
    isCapital: true,
    widthRatio: 1.15,
    gradientId: 'natee-grad-N',
    colors: ['#22e6ff', '#5cc8ff', '#8b9eff', '#b78bff'],
    accentColor: '#22e6ff',
    shadowColor: '#05031a',
    svgPath: 'M 16 82 L 16 18 L 72 82 L 72 18',
  },
  {
    index: 1,
    char: 'A',
    isCapital: true,
    widthRatio: 1.15,
    gradientId: 'natee-grad-a',
    colors: ['#22e6ff', '#7b9dff', '#b78bff', '#d465e8'],
    accentColor: '#22e6ff',
    shadowColor: '#05031a',
    // Triangle-shaped A
    svgPath: 'M 14 82 L 44 16 L 74 82 Z',
  },
  {
    index: 2,
    char: 'T',
    isCapital: true,
    widthRatio: 1.08,
    gradientId: 'natee-grad-t',
    colors: ['#55d0ff', '#b78bff', '#da62d9', '#ff3fb4'],
    accentColor: '#b78bff',
    shadowColor: '#05031a',
    svgPath: 'M 14 20 L 74 20 M 44 20 L 44 82',
  },
  {
    index: 3,
    char: 'E',
    isCapital: true,
    widthRatio: 1.08,
    gradientId: 'natee-grad-e1',
    colors: ['#8f9bff', '#b78bff', '#e858c8', '#ff3fb4'],
    accentColor: '#b78bff',
    shadowColor: '#05031a',
    svgPath: 'M 70 20 L 20 20 L 20 82 L 70 82 M 20 51 L 60 51',
  },
  {
    index: 4,
    char: 'E',
    isCapital: true,
    widthRatio: 1.08,
    gradientId: 'natee-grad-e2',
    colors: ['#b78bff', '#df5fd2', '#ff3fb4', '#ff6ec7'],
    accentColor: '#ff3fb4',
    shadowColor: '#05031a',
    svgPath: 'M 70 20 L 20 20 L 20 82 L 70 82 M 20 51 L 60 51',
  },
];

export default function NateeLogo({
  to = '/',
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  showSubtitle = true,
  showSwitcher = false,
  variantOverride = null,
  interactive = true,
  className = '',
}) {
  const {
    variant: activeVariantId,
    displayMode,
    currentConfig,
    setVariant,
    setDisplayMode,
    variants,
    displayModes,
  } = useLogoState();

  const variant = variantOverride || activeVariantId;
  const config = variants.find((v) => v.id === variant) || currentConfig;

  const [isHovered, setIsHovered] = useState(false);
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('display');
  const [dropdownPos, setDropdownPos] = useState({ top: 72, left: 12 });
  const switcherBtnRef = useRef(null);

  const updateDropdownPos = () => {
    if (!switcherBtnRef.current || typeof window === 'undefined') return;
    const rect = switcherBtnRef.current.getBoundingClientRect();
    const menuWidth = Math.min(320, window.innerWidth - 24);
    const clampedLeft = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
    const top = Math.min(rect.bottom + 8, window.innerHeight - 160);
    setDropdownPos({ top, left: clampedLeft });
  };

  useEffect(() => {
    if (!menuOpen) return;
    updateDropdownPos();
    const onResizeOrScroll = () => updateDropdownPos();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('orientationchange', onResizeOrScroll);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('orientationchange', onResizeOrScroll);
    };
  }, [menuOpen]);

  const subtitles = [
    { text: 'Design', color: '#22e6ff', shadow: '0 0 14px rgba(34,230,255,0.8)' },
    { text: 'Anime', color: '#ff3fb4', shadow: '0 0 14px rgba(255,63,180,0.8)' },
    { text: 'Culture', color: '#b78bff', shadow: '0 0 14px rgba(183,139,255,0.8)' },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setSubtitleIndex((prev) => (prev + 1) % subtitles.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [subtitles.length]);

  const sizeMap = {
    sm: {
      containerHeight: 'h-9 sm:h-10',
      letterBox: 'w-[24px] sm:w-[28px] h-8 sm:h-9',
      shapeSize: 'w-3 h-3',
      shapesRowGap: 'gap-2 mb-0.5',
      strokeWidth: 9.5,
      subText: 'text-[11px] font-bold tracking-wider',
      gap: 'gap-1',
      isHero: false,
    },
    md: {
      containerHeight: 'h-11 sm:h-12',
      letterBox: 'w-[28px] sm:w-[32px] h-9 sm:h-10',
      shapeSize: 'w-3.5 h-3.5',
      shapesRowGap: 'gap-2.5 mb-0.5',
      strokeWidth: 10.5,
      subText: 'text-[12px] font-bold tracking-wider',
      gap: 'gap-1.5',
      isHero: false,
    },
    lg: {
      containerHeight: 'h-16 sm:h-20',
      letterBox: 'w-[42px] sm:w-[52px] md:w-[60px] h-14 sm:h-16 md:h-20',
      shapeSize: 'w-4 h-4 sm:w-5 sm:h-5',
      shapesRowGap: 'gap-3.5 sm:gap-4 mb-1.5',
      strokeWidth: 11.5,
      subText: 'text-xs sm:text-sm',
      gap: 'gap-2',
      isHero: true,
    },
    xl: {
      containerHeight: 'h-20 sm:h-24 md:h-28',
      letterBox: 'w-[50px] sm:w-[66px] md:w-[78px] h-16 sm:h-20 md:h-24',
      shapeSize: 'w-4 h-4 sm:w-5 sm:h-5',
      shapesRowGap: 'gap-4 sm:gap-5 mb-2',
      strokeWidth: 12,
      subText: 'text-xs sm:text-sm md:text-base',
      gap: 'gap-2 sm:gap-3',
      isHero: true,
    },
  };

  const currentSize = sizeMap[size] || sizeMap.md;
  const activeWord = subtitles[subtitleIndex] || subtitles[0];

  const BrandContent = (
    <div
      className={`flex ${currentSize.isHero ? 'flex-col items-center justify-center text-center' : 'items-center'} ${currentSize.gap} group select-none`}
      onMouseEnter={() => interactive && setIsHovered(true)}
      onMouseLeave={() => interactive && setIsHovered(false)}
    >
      <div className="flex flex-col items-center justify-center">
        {/* ========================================================= */}
        {/* 5 ROTATING NEON SHAPES ROW ABOVE LOGO:                    */}
        {/* Triangle, Square, Circle, Plus, Diamond                   */}
        {/* ========================================================= */}
        <div className={`flex items-center justify-center ${currentSize.shapesRowGap}`}>
          {/* 1. Triangle (สามเหลี่ยม) */}
          <svg
            viewBox="0 0 24 24"
            className={currentSize.shapeSize}
            style={{
              animation: 'natee-shape-spin 11s linear infinite',
              filter: 'drop-shadow(0 0 6px #22e6ff)',
            }}
          >
            <polygon
              points="12,3 22,20 2,20"
              fill="none"
              stroke="#22e6ff"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>

          {/* 2. Square (สี่เหลี่ยม) */}
          <svg
            viewBox="0 0 24 24"
            className={currentSize.shapeSize}
            style={{
              animation: 'natee-shape-spin 13s linear infinite reverse',
              filter: 'drop-shadow(0 0 6px #b78bff)',
            }}
          >
            <rect
              x="4"
              y="4"
              width="16"
              height="16"
              rx="2"
              fill="none"
              stroke="#b78bff"
              strokeWidth="2.4"
            />
          </svg>

          {/* 3. Circle (วงกลม) */}
          <svg
            viewBox="0 0 24 24"
            className={currentSize.shapeSize}
            style={{
              animation: 'natee-shape-spin 9.5s linear infinite',
              filter: 'drop-shadow(0 0 6px #ff3fb4)',
            }}
          >
            <circle
              cx="12"
              cy="12"
              r="8.5"
              fill="none"
              stroke="#ff3fb4"
              strokeWidth="2.4"
              strokeDasharray="40 6"
            />
          </svg>

          {/* 4. Plus (เครื่องหมายบวก) */}
          <svg
            viewBox="0 0 24 24"
            className={currentSize.shapeSize}
            style={{
              animation: 'natee-shape-spin 12s linear infinite reverse',
              filter: 'drop-shadow(0 0 6px #22e6ff)',
            }}
          >
            <path
              d="M 12 3 L 12 21 M 3 12 L 21 12"
              fill="none"
              stroke="#22e6ff"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </svg>

          {/* 5. Diamond (ข้าวหลามตัด) */}
          <svg
            viewBox="0 0 24 24"
            className={currentSize.shapeSize}
            style={{
              animation: 'natee-shape-spin 14s linear infinite',
              filter: 'drop-shadow(0 0 6px #b78bff)',
            }}
          >
            <polygon
              points="12,2 22,12 12,22 2,12"
              fill="none"
              stroke="#b78bff"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* ========================================================= */}
        {/* CUSTOM SVG NEON "N A T E E" LETTERS                       */}
        {/* Gradient: #22e6ff -> #b78bff -> #ff3fb4                   */}
        {/* Triangle 'A', stroke-dashoffset draw, white light flow,   */}
        {/* 3D breathing tilt, 5s cyan/pink glitch, hover/active      */}
        {/* ========================================================= */}
        <div
          className="relative flex items-center justify-center gap-1 sm:gap-2 select-none"
          style={{
            animation: 'natee-breathe-tilt 5.5s ease-in-out infinite',
            transformStyle: 'preserve-3d',
          }}
        >
          {NATEE_LETTERS.map((item, idx) => {
            const drawDelay = `${idx * 0.18}s`;
            const flowDelay = `${1.1 + idx * 0.22}s`;
            return (
              <div
                key={item.index}
                className={`natee-letter-interactive relative flex items-center justify-center ${currentSize.letterBox}`}
              >
                <svg
                  viewBox="0 0 88 100"
                  className="w-full h-full overflow-visible select-none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient
                      id={`${item.gradientId}-${size}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#22e6ff" />
                      <stop offset="50%" stopColor="#b78bff" />
                      <stop offset="100%" stopColor="#ff3fb4" />
                    </linearGradient>
                  </defs>

                  {/* Glitch Cyan Split Layer (Every 5s) */}
                  <path
                    d={item.svgPath}
                    fill="none"
                    stroke="#22e6ff"
                    strokeWidth={currentSize.strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animation: 'natee-glitch-cyan 5s infinite' }}
                  />

                  {/* Glitch Pink Split Layer (Every 5s) */}
                  <path
                    d={item.svgPath}
                    fill="none"
                    stroke="#ff3fb4"
                    strokeWidth={currentSize.strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animation: 'natee-glitch-pink 5s infinite' }}
                  />

                  {/* Soft Outer Neon Glow Halo */}
                  <path
                    d={item.svgPath}
                    pathLength="100"
                    fill="none"
                    stroke={`url(#${item.gradientId}-${size})`}
                    strokeWidth={currentSize.strokeWidth + 6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.32"
                    style={{
                      filter: 'blur(6px)',
                      strokeDasharray: 100,
                      strokeDashoffset: 100,
                      animation: `natee-stroke-draw 1.1s cubic-bezier(0.22, 1, 0.36, 1) ${drawDelay} forwards`,
                    }}
                  />

                  {/* Main Thick Neon Gradient Stroke (#22e6ff -> #b78bff -> #ff3fb4) */}
                  <path
                    d={item.svgPath}
                    pathLength="100"
                    fill="none"
                    stroke={`url(#${item.gradientId}-${size})`}
                    strokeWidth={currentSize.strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="natee-letter-main-stroke transition-colors duration-200"
                    style={{
                      filter: `drop-shadow(0 0 10px ${item.accentColor})`,
                      strokeDasharray: 100,
                      strokeDashoffset: 100,
                      animation: `natee-stroke-draw 1.1s cubic-bezier(0.22, 1, 0.36, 1) ${drawDelay} forwards`,
                    }}
                  />

                  {/* White Light Pulse Flowing Along Stroke */}
                  <path
                    d={item.svgPath}
                    pathLength="100"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={Math.max(3, currentSize.strokeWidth * 0.36)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      filter: 'drop-shadow(0 0 8px #ffffff)',
                      strokeDasharray: '18 82',
                      strokeDashoffset: 100,
                      animation: `natee-white-flow 2.8s linear ${flowDelay} infinite`,
                    }}
                  />
                </svg>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================= */}
      {/* PART 2: MOTTO & ROTATING WORDS (Design / Anime / Culture) */}
      {/* ========================================================= */}
      {showSubtitle && (
        <div
          className={
            currentSize.isHero
              ? 'mt-2 flex flex-col items-center justify-center gap-1'
              : 'hidden sm:flex flex-col justify-center shrink-0 ml-2'
          }
        >
          {currentSize.isHero && (
            <p className="text-xs sm:text-sm md:text-base font-medium tracking-wide text-white/90 drop-shadow-[0_2px_10px_rgba(34,230,255,0.35)]">
              Where imagination meets motion. · ที่ซึ่งจินตนาการพบกับการเคลื่อนไหว
            </p>
          )}
          <div className="h-6 sm:h-7 px-2.5 py-0.5 rounded-full bg-card/60 backdrop-blur-sm border border-border/40 flex items-center justify-center relative min-w-[105px] max-w-full overflow-visible shadow-xs">
            <span
              key={activeWord.text}
              className={`font-mono uppercase font-black tracking-[0.18em] whitespace-nowrap ${currentSize.subText}`}
              style={{
                color: activeWord.color,
                textShadow: activeWord.shadow,
                animation: 'natee-word-fade-blur 3s ease-in-out infinite',
              }}
            >
              {activeWord.text}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className={`relative inline-flex items-center select-none ${className}`}>
      {to ? (
        <Link to={to} className="inline-flex items-center">
          {BrandContent}
        </Link>
      ) : (
        BrandContent
      )}

      {/* ========================================================= */}
      {/* PART 3: INTERACTIVE CONTROLLER (DISPLAY MODE & DOMINO)    */}
      {/* ========================================================= */}
      {showSwitcher && (
        <div className="hidden sm:block relative ml-2 sm:ml-3 shrink-0">
          <button
            ref={switcherBtnRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              if (!menuOpen) updateDropdownPos();
              setMenuOpen(!menuOpen);
            }}
            title="ปรับแต่งรูปแบบการ์ตูนและจังหวะโดมิโน่โลโก้ NATEE"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/85 hover:bg-card border border-border/90 text-xs font-semibold text-foreground transition-all shadow-xs backdrop-blur-md cursor-pointer hover:border-cyan-500/60"
          >
            <Zap className="w-3.5 h-3.5 text-cyan-400 animate-pulse shrink-0" />
            <span className="hidden sm:inline text-xs font-bold text-cyan-400 shrink-0">โลโก้:</span>
            <span className="text-xs font-semibold whitespace-nowrap text-foreground/90">
              {displayMode === 'cartoon-domino'
                ? 'การ์ตูนโดมิโน่'
                : displayMode === 'comic-sticker'
                ? 'สติกเกอร์มังงะ'
                : displayMode === 'crystal-glass'
                ? 'แก้วใสโดมิโน่'
                : 'อาร์ตเวิร์กโดมิโน่'}
            </span>
            <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform shrink-0 ${menuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Portal Dropdown Menu (never clipped by horizontal scroll containers) */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-[70]"
                      onClick={() => setMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      style={{ top: dropdownPos.top, left: dropdownPos.left }}
                      className="fixed w-[min(20rem,calc(100vw-24px))] max-h-[calc(100dvh-96px)] overflow-y-auto rounded-xl bg-card/95 backdrop-blur-2xl border border-border shadow-2xl p-2.5 z-[75] text-left"
                      onClick={(e) => e.stopPropagation()}
                    >
                {/* Header */}
                <div className="px-2 py-1 border-b border-border/60 mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                    ปรับแต่งโลโก้การ์ตูน NATEE (Domino)
                  </span>
                  <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">
                    Domino Live
                  </span>
                </div>

                {/* Tabs */}
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-muted/60 rounded-lg mb-2 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setActiveTab('display')}
                    className={`py-1 rounded-md text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      activeTab === 'display'
                        ? 'bg-card text-foreground font-semibold shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Layers className="w-3 h-3 text-cyan-400" />
                    สไตล์การ์ตูน
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('lighting')}
                    className={`py-1 rounded-md text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      activeTab === 'lighting'
                        ? 'bg-card text-foreground font-semibold shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-fuchsia-400" />
                    จังหวะโดมิโน่
                  </button>
                </div>

                {/* TAB 1: DISPLAY MODES */}
                {activeTab === 'display' && (
                  <div className="space-y-1.5">
                    {displayModes.map((m) => {
                      const isSelected = m.id === displayMode;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setDisplayMode(m.id);
                          }}
                          className={`w-full text-left p-2 rounded-lg text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                            isSelected
                              ? 'bg-cyan-500/10 border border-cyan-500/30 text-foreground font-semibold shadow-xs'
                              : 'hover:bg-muted/70 text-foreground/80'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-md mt-0.5 flex-shrink-0 flex items-center justify-center text-[10px] font-black ${
                              isSelected
                                ? 'bg-cyan-500 text-slate-950 font-bold'
                                : 'bg-muted border border-border text-muted-foreground'
                            }`}
                          >
                            {isSelected ? <Check className="w-3 h-3" /> : '✦'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-medium truncate">{m.name}</span>
                              {m.tag.includes('แนะนำ') && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 whitespace-nowrap font-medium">
                                  แนะนำ
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                              {m.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* TAB 2: DOMINO WAVE & LIGHTING MODES */}
                {activeTab === 'lighting' && (
                  <div className="space-y-1.5">
                    {variants.map((v) => {
                      const isSelected = v.id === variant;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setVariant(v.id);
                          }}
                          className={`w-full text-left p-2 rounded-lg text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                            isSelected
                              ? 'bg-cyan-500/10 border border-cyan-500/30 text-foreground font-semibold shadow-xs'
                              : 'hover:bg-muted/70 text-foreground/80'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-md mt-0.5 flex-shrink-0 flex items-center justify-center text-[10px] font-black ${
                              isSelected
                                ? 'bg-cyan-500 text-slate-950 font-bold'
                                : 'bg-muted border border-border text-muted-foreground'
                            }`}
                          >
                            {isSelected ? <Check className="w-3 h-3" /> : '⚡'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-medium truncate">{v.name}</span>
                              {v.tag.includes('แนะนำ') && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 whitespace-nowrap font-medium">
                                  แนะนำ
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                              {v.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Integrated Portal & 3D Mochi Quick Actions (Visible on all tabs) */}
                <div className="mt-2.5 pt-2.5 border-t border-border/60 space-y-1.5">
                  <span className="text-[11px] font-semibold text-muted-foreground px-1 block">
                    สลับหน้าเว็บหลัก & โหมด 3D
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      closeWorkWindow();
                      enterMainApp();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold bg-primary/15 hover:bg-primary/25 text-primary border border-primary/40 transition-all cursor-pointer shadow-2xs"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">CRD WEB (ศูนย์กลางระบบ)</span>
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        reopenIntroPortal('mochi');
                      }}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-muted/70 hover:bg-primary/10 text-foreground hover:text-primary border border-border/80 hover:border-primary/40 transition-all cursor-pointer shadow-2xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">หน้า 3D Mochi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        reopenIntroPortal('tilted-grid');
                      }}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-muted/70 hover:bg-primary/10 text-foreground hover:text-primary border border-border/80 hover:border-primary/40 transition-all cursor-pointer shadow-2xs"
                    >
                      <Home className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="truncate">หน้าทางเข้า (Home)</span>
                    </button>
                  </div>
                </div>

                {/* Footer Notes */}
                <div className="mt-2 pt-1.5 border-t border-border/60 text-[10px] text-muted-foreground px-1 flex justify-between items-center">
                  <span>ป๊อปอัปแบบโดมิโน่ต่อเนื่อง 24/7</span>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="text-cyan-400 hover:underline font-medium cursor-pointer"
                  >
                    ปิดเมนู
                  </button>
                </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>,
              document.body
            )}
        </div>
      )}
    </div>
  );
}

