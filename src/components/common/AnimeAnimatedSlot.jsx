import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Play, Zap } from 'lucide-react';

/**
 * AnimeAnimatedSlot Component
 * 
 * Renders an animated cartoon/manga character artwork slot with:
 * 1. Staggered Ken Burns camera breathing (smooth pan & scale)
 * 2. Manga cel speedline & light shimmer sheen sweep
 * 3. Animated live comic badge with pulsing action indicator
 * 4. Micro-sparkles & ambient energetic manga aura
 */
export default function AnimeAnimatedSlot({
  src,
  alt = 'Anime Artwork',
  id = 1,
  size = 'thumb', // 'thumb' | 'banner' | 'modal' | 'hero' | 'card'
  isSelected = false,
  className = '',
  badgeText = null,
  onClick = null,
}) {
  const [isHovered, setIsHovered] = useState(false);

  // Staggered duration based on ID so each of the 9 slots has organic, non-monolithic movement
  const cycleDuration = 6.0 + ((id % 4) * 0.8);
  const shimmerDelay = (id % 5) * 1.1;

  // Size styling presets
  const sizeClasses = {
    thumb: 'w-14 h-14 rounded-xl',
    banner: 'w-full md:w-60 h-40 rounded-xl',
    modal: 'w-full sm:w-64 h-44 rounded-xl',
    hero: 'w-full h-full rounded-[1.5rem]',
    card: 'w-full aspect-[4/3] rounded-2xl',
  };

  const currentSizeClass = sizeClasses[size] || sizeClasses.thumb;

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative overflow-hidden shrink-0 select-none group border transition-all duration-300 ${currentSizeClass} ${
        isSelected
          ? 'border-primary ring-2 ring-primary/40 shadow-md shadow-primary/20'
          : 'border-border/80 hover:border-primary/50 shadow-xs'
      } ${className}`}
    >
      {/* 1. Animated Anime Character Image with continuous Ken Burns motion */}
      <motion.img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
        animate={{
          scale: isHovered ? 1.12 : isSelected ? [1.03, 1.08, 1.04, 1.07] : [1, 1.06, 1.02, 1],
          x: isHovered ? 0 : [0, -1.8, 1.5, 0],
          y: isHovered ? -1 : [0, 1.2, -1.2, 0],
        }}
        transition={{
          duration: isHovered ? 0.35 : cycleDuration,
          repeat: isHovered ? 0 : Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* 2. Soft Manga Comic Vignette Gradient (Ensures legibility and cartoon depth) */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />

      {/* 3. Manga Cel Shimmer & Speedline Sheen Sweep */}
      <motion.div
        className="absolute inset-0 pointer-events-none -skew-x-20 overflow-hidden mix-blend-screen opacity-40 group-hover:opacity-75"
        animate={{
          x: ['-160%', '260%'],
        }}
        transition={{
          duration: 2.2,
          repeat: Infinity,
          repeatDelay: 3.5 + shimmerDelay,
          ease: 'easeInOut',
        }}
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 25%, rgba(255,255,255,0.7) 50%, rgba(56,189,248,0.5) 55%, transparent 100%)',
        }}
      />

      {/* 4. Animated Live Action Indicator Badge */}
      {size !== 'thumb' && (
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-white/25 text-white shadow-sm pointer-events-none">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="text-xs font-bold tracking-wider font-mono">
            {badgeText || `ACT ${id}`}
          </span>
        </div>
      )}

      {/* Mini Indicator on Thumbnail Size */}
      {size === 'thumb' && (
        <div className="absolute bottom-1 right-1 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/85 backdrop-blur text-[11px] font-mono font-bold text-emerald-400 pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
          <span>W{id}</span>
        </div>
      )}

      {/* 5. Animated Micro-Sparkles on Hover or Selected */}
      {(isHovered || isSelected) && (
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0.4, 0.9, 0.4], scale: [0.8, 1.2, 0.8] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1.5 right-1.5 pointer-events-none"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300 drop-shadow-[0_0_4px_rgba(251,191,36,0.8)]" />
        </motion.div>
      )}

      {/* 6. Active Selection Outer Border Glow */}
      {isSelected && (
        <div className="absolute inset-0 rounded-xl pointer-events-none ring-1 ring-inset ring-primary/60 shadow-[inset_0_0_8px_rgba(56,189,248,0.25)]" />
      )}
    </div>
  );
}
