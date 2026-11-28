import React from 'react';
import { Sparkles, ArrowRight, Loader2 } from 'lucide-react';

/**
 * HighImpactPrimaryButton Component
 * ปุ่มหลักความโดดเด่นสูง มิติเงาลึกหลายเลเยอร์ ขอบมนลึก พร้อมการสะท้อนแสงสันขอบ
 */
export default function HighImpactPrimaryButton({
  children,
  label,
  icon = true,
  leadingIcon: LeadingIcon = Sparkles,
  trailingIcon: TrailingIcon = ArrowRight,
  isLoading = false,
  variant = 'cyan-indigo', // 'cyan-indigo' | 'amber-orange' | 'emerald' | 'violet-fuchsia'
  size = 'default',        // 'default' | 'lg' | 'sm'
  rounded = 'rounded-2xl', // 'rounded-2xl' | 'rounded-full' | 'rounded-xl'
  className = '',
  onClick,
  disabled,
  ...props
}) {
  const textContent = label || children || 'เริ่มต้นใช้งานทันที';

  // Gradient themes
  const variantStyles = {
    'cyan-indigo': {
      bg: 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500',
      shadow: 'shadow-[0_14px_32px_-6px_rgba(6,182,212,0.45),0_6px_16px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_42px_-4px_rgba(6,182,212,0.65),0_8px_20px_rgba(0,0,0,0.35)] active:shadow-[0_6px_14px_-4px_rgba(6,182,212,0.4)]',
      border: 'border-t border-white/35 border-b border-black/20',
      glow: 'text-cyan-200'
    },
    'amber-orange': {
      bg: 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-600 hover:from-amber-300 hover:via-amber-400 hover:to-orange-500',
      shadow: 'shadow-[0_14px_32px_-6px_rgba(245,158,11,0.45),0_6px_16px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_42px_-4px_rgba(245,158,11,0.65),0_8px_20px_rgba(0,0,0,0.35)] active:shadow-[0_6px_14px_-4px_rgba(245,158,11,0.4)]',
      border: 'border-t border-white/40 border-b border-black/20',
      glow: 'text-amber-100'
    },
    'emerald': {
      bg: 'bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-700 hover:from-emerald-300 hover:via-emerald-400 hover:to-teal-600',
      shadow: 'shadow-[0_14px_32px_-6px_rgba(16,185,129,0.45),0_6px_16px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_42px_-4px_rgba(16,185,129,0.65),0_8px_20px_rgba(0,0,0,0.35)] active:shadow-[0_6px_14px_-4px_rgba(16,185,129,0.4)]',
      border: 'border-t border-white/35 border-b border-black/20',
      glow: 'text-emerald-100'
    },
    'violet-fuchsia': {
      bg: 'bg-gradient-to-r from-fuchsia-500 via-purple-600 to-indigo-700 hover:from-fuchsia-400 hover:via-purple-500 hover:to-indigo-600',
      shadow: 'shadow-[0_14px_32px_-6px_rgba(217,70,239,0.45),0_6px_16px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_42px_-4px_rgba(217,70,239,0.65),0_8px_20px_rgba(0,0,0,0.35)] active:shadow-[0_6px_14px_-4px_rgba(217,70,239,0.4)]',
      border: 'border-t border-white/35 border-b border-black/20',
      glow: 'text-fuchsia-200'
    }
  };

  const currentTheme = variantStyles[variant] || variantStyles['cyan-indigo'];

  const sizeClasses = {
    sm: 'h-10 px-5 text-xs',
    default: 'h-13 px-7 sm:px-8 text-sm sm:text-base',
    lg: 'h-14 sm:h-16 px-9 sm:px-10 text-base sm:text-lg'
  }[size] || 'h-13 px-8 text-base';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`
        group relative inline-flex items-center justify-center gap-2.5 sm:gap-3
        ${rounded} ${sizeClasses} font-bold text-white tracking-tight
        ${currentTheme.bg}
        ${currentTheme.border}
        ${currentTheme.shadow}
        hover:-translate-y-0.5
        active:translate-y-0.5 active:scale-[0.98]
        transition-all duration-200 ease-out
        cursor-pointer select-none
        disabled:opacity-50 disabled:pointer-events-none disabled:transform-none
        ${className}
      `}
      {...props}
    >
      {/* Specular Glare Arc Highlight on Top Edge */}
      <span 
        className={`pointer-events-none absolute inset-x-0 top-0 h-1/2 ${rounded} bg-gradient-to-b from-white/25 via-white/10 to-transparent`}
        aria-hidden="true" 
      />

      {/* Button Content */}
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
          <span className="relative z-10">กำลังประมวลผล...</span>
        </>
      ) : (
        <>
          {LeadingIcon && (
            <LeadingIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${currentTheme.glow} transition-transform group-hover:rotate-12 shrink-0`} />
          )}
          <span className="relative z-10 whitespace-nowrap">{textContent}</span>
          {icon && TrailingIcon && (
            <TrailingIcon className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1 shrink-0" />
          )}
        </>
      )}
    </button>
  );
}
