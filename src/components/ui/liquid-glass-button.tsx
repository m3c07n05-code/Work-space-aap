"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const liquidbuttonVariants = cva(
  "inline-flex items-center justify-center cursor-pointer gap-2 whitespace-nowrap rounded-full text-xs sm:text-sm font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring select-none",
  {
    variants: {
      variant: {
        default: "bento-pill-btn text-slate-800 dark:text-slate-100",
        glowing: "bento-pill-primary text-white shadow-[0_6px_18px_rgba(79,70,229,0.24)]",
        prism: "bento-pill-btn text-slate-800 dark:text-slate-100",
        ocean: "bento-pill-btn text-sky-800 dark:text-sky-200",
        gold: "bento-pill-btn text-amber-800 dark:text-amber-200",
        emerald: "bento-pill-btn text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
        destructive: "bg-rose-600 text-white hover:bg-rose-700 shadow-sm",
        outline: "bento-pill-btn text-slate-800 dark:text-slate-100",
        secondary: "bento-pill-btn text-slate-700 dark:text-slate-200",
        ghost: "hover:bg-slate-100/80 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-5 py-2 text-xs font-semibold",
        sm: "h-8 text-xs gap-1.5 px-3.5",
        lg: "h-11 rounded-full px-6 text-sm font-semibold",
        xl: "h-12 rounded-full px-8 text-sm font-bold tracking-tight",
        xxl: "h-14 rounded-full px-10 text-base font-bold",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface LiquidButtonExtraProps {
  glow?: boolean;
  beacon?: boolean;
  beaconText?: string;
}

export function LiquidButton({
  className,
  variant,
  size,
  asChild = false,
  glow = false,
  beacon = false,
  beaconText,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof liquidbuttonVariants> &
  LiquidButtonExtraProps & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(
        liquidbuttonVariants({
          variant: glow && (!variant || variant === "default") ? "glowing" : variant,
          size,
          className,
        })
      )}
      {...props}
    >
      {beacon && (
        <span className="relative flex h-2 w-2 mr-0.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
      )}
      {children}
      {beaconText && (
        <span className="px-2 py-0.5 rounded-full text-[10px] bg-card text-foreground font-bold border border-border">
          {beaconText}
        </span>
      )}
    </Comp>
  )
}

export interface MetalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "success" | "error" | "gold" | "bronze";
}

export const MetalButton = React.forwardRef<HTMLButtonElement, MetalButtonProps>(
  ({ children, className, variant = "default", ...props }, ref) => {
    const isPrimary = variant === "primary";
    return (
      <button
        ref={ref}
        className={cn(
          isPrimary ? "bento-pill-primary" : "bento-pill-btn",
          "inline-flex h-10 items-center justify-center px-5 py-2 text-xs sm:text-sm font-semibold cursor-pointer",
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
MetalButton.displayName = "MetalButton";

export { liquidbuttonVariants }
