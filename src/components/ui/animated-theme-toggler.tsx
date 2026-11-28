"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { flushSync } from "react-dom"

import { Moon, Sun } from "lucide-react"

import { motion, AnimatePresence } from "framer-motion"

import { cn } from "@/lib/utils"

type AnimatedThemeTogglerProps = {
  className?: string
  onAction?: () => void
  label?: string
}

export const AnimatedThemeToggler = ({
  className,
  onAction,
  label,
}: AnimatedThemeTogglerProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [darkMode, setDarkMode] = useState(() =>
    typeof window !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : false
  )

  useEffect(() => {
    const syncTheme = () =>
      setDarkMode(document.documentElement.classList.contains("dark"))

    const observer = new MutationObserver(syncTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })
    return () => observer.disconnect()
  }, [])

  const onToggle = useCallback(async () => {
    if (!buttonRef.current) return

    if (onAction) {
      onAction()
      return
    }

    const applyUpdate = () => {
      const toggled = !darkMode
      setDarkMode(toggled)
      document.documentElement.classList.toggle("dark", toggled)
      localStorage.setItem("theme", toggled ? "dark" : "light")
    }

    if (typeof document.startViewTransition === "function") {
      await document.startViewTransition(() => {
        flushSync(applyUpdate)
      }).ready

      const { left, top, width, height } =
        buttonRef.current.getBoundingClientRect()
      const centerX = left + width / 2
      const centerY = top + height / 2
      const maxDistance = Math.hypot(
        Math.max(centerX, window.innerWidth - centerX),
        Math.max(centerY, window.innerHeight - centerY)
      )

      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${centerX}px ${centerY}px)`,
            `circle(${maxDistance}px at ${centerX}px ${centerY}px)`,
          ],
        },
        {
          duration: 700,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      )
    } else {
      applyUpdate()
    }
  }, [darkMode, onAction])

  return (
    <button
      ref={buttonRef}
      onClick={onToggle}
      aria-label={label || "Switch theme"}
      className={cn(
        "relative overflow-hidden flex items-center justify-center gap-2.5 rounded-full outline-none focus:outline-none active:outline-none focus:ring-0 cursor-pointer select-none transition-all duration-300",
        label ? "natee-glass-capsule-btn min-h-[48px] px-7 py-2.5" : "w-10 h-10 p-2",
        "bg-gradient-to-b from-white/25 via-white/10 to-white/5 dark:from-white/20 dark:via-white/8 dark:to-white/[0.04]",
        "backdrop-blur-xl backdrop-saturate-180",
        "border border-white/35 dark:border-white/25",
        "shadow-[0_8px_32px_rgba(183,139,255,0.42),inset_0_1.5px_2px_rgba(255,255,255,0.65)]",
        "hover:-translate-y-0.5 hover:border-[#22e6ff]/80 hover:shadow-[0_0_26px_rgba(34,230,255,0.75),0_12px_36px_rgba(183,139,255,0.48),inset_0_1.5px_2.5px_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-95",
        className
      )}
      type="button"
    >
      {/* Glassmorphism Top Highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-0.5 h-3.5 rounded-full bg-gradient-to-b from-white/55 to-transparent opacity-75 blur-[0.5px]"
      />
      <AnimatePresence mode="wait" initial={false}>
        {darkMode ? (
          <motion.span
            key="sun-icon"
            initial={{ opacity: 0, scale: 0.55, rotate: 25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.33 }}
            className="relative z-10 text-[#e6fbff] drop-shadow-[0_0_8px_rgba(34,230,255,0.75)] flex items-center justify-center"
          >
            <Sun className="w-4 h-4" />
          </motion.span>
        ) : (
          <motion.span
            key="moon-icon"
            initial={{ opacity: 0, scale: 0.55, rotate: -25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.33 }}
            className="relative z-10 text-[#e6fbff] drop-shadow-[0_0_8px_rgba(34,230,255,0.75)] flex items-center justify-center"
          >
            <Moon className="w-4 h-4" />
          </motion.span>
        )}
      </AnimatePresence>
      {label && (
        <span className="relative z-10 text-sm sm:text-base font-semibold tracking-wide text-[#e6fbff] drop-shadow-[0_0_10px_rgba(34,230,255,0.65)]">
          {label}
        </span>
      )}
    </button>
  )
}

export default AnimatedThemeToggler
