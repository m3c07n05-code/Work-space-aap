import { cn } from "@/lib/utils";
import React, {
  useState,
  useRef,
  useEffect,
  forwardRef,
  useImperativeHandle,
  useMemo,
  useCallback,
  Children,
} from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  ArrowRight,
  KeyRound,
  Link2,
  Gem,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  X,
  AlertCircle,
  PartyPopper,
  Loader,
  ClipboardPaste,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  Variants,
  Transition,
} from "framer-motion";
import type {
  GlobalOptions as ConfettiGlobalOptions,
  CreateTypes as ConfettiInstance,
  Options as ConfettiOptions,
} from "canvas-confetti";
import confetti from "canvas-confetti";
import { backendGateway, type VerifiedCorsAck } from "@/lib/backend-gateway";
import { LiquidToggle, NimbusToggleIcons } from "@/components/ui/liquid-glass-toggle";
import { useThemeTone } from "@/lib/use-theme-tone";
import { toast } from "@/components/ui/toaster";

// --- CONFETTI LOGIC ---
type Api = { fire: (options?: ConfettiOptions) => void };
export type ConfettiRef = Api | null;

const Confetti = forwardRef<
  ConfettiRef,
  React.ComponentPropsWithRef<"canvas"> & {
    options?: ConfettiOptions;
    globalOptions?: ConfettiGlobalOptions;
    manualstart?: boolean;
  }
>((props, ref) => {
  const {
    options,
    globalOptions = { resize: true, useWorker: true },
    manualstart = false,
    ...rest
  } = props;
  const instanceRef = useRef<ConfettiInstance | null>(null);
  const canvasRef = useCallback(
    (node: HTMLCanvasElement | null) => {
      if (node !== null) {
        if (instanceRef.current) return;
        instanceRef.current = confetti.create(node, {
          ...globalOptions,
          resize: true,
        });
      } else {
        if (instanceRef.current) {
          instanceRef.current.reset();
          instanceRef.current = null;
        }
      }
    },
    [globalOptions]
  );
  const fire = useCallback(
    (opts = {}) => instanceRef.current?.({ ...options, ...opts }),
    [options]
  );
  const api = useMemo(() => ({ fire }), [fire]);
  useImperativeHandle(ref, () => api, [api]);
  useEffect(() => {
    if (!manualstart) fire();
  }, [manualstart, fire]);
  return <canvas ref={canvasRef} {...rest} />;
});
Confetti.displayName = "Confetti";

// --- TEXT LOOP ANIMATION COMPONENT ---
type TextLoopProps = {
  children: React.ReactNode[];
  className?: string;
  interval?: number;
  transition?: Transition;
  variants?: Variants;
  onIndexChange?: (index: number) => void;
  stopOnEnd?: boolean;
};

export function TextLoop({
  children,
  className,
  interval = 2,
  transition = { duration: 0.3 },
  variants,
  onIndexChange,
  stopOnEnd = false,
}: TextLoopProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const items = Children.toArray(children);

  useEffect(() => {
    const intervalMs = interval * 1000;
    const timer = setInterval(() => {
      setCurrentIndex((current) => {
        if (stopOnEnd && current === items.length - 1) {
          clearInterval(timer);
          return current;
        }
        const next = (current + 1) % items.length;
        onIndexChange?.(next);
        return next;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [items.length, interval, onIndexChange, stopOnEnd]);

  const motionVariants: Variants = {
    initial: { y: 20, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: -20, opacity: 0 },
  };

  return (
    <div className={cn("relative inline-block whitespace-nowrap", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={currentIndex}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={transition}
          variants={variants || motionVariants}
        >
          {items[currentIndex]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// --- BUILT-IN BLUR FADE ANIMATION COMPONENT ---
interface BlurFadeProps {
  children: React.ReactNode;
  className?: string;
  variant?: { hidden: { y: number }; visible: { y: number } };
  duration?: number;
  delay?: number;
  yOffset?: number;
  inView?: boolean;
  inViewMargin?: string;
  blur?: string;
}

function BlurFade({
  children,
  className,
  variant,
  duration = 0.4,
  delay = 0,
  yOffset = 6,
  inView = true,
  inViewMargin = "-50px",
  blur = "6px",
}: BlurFadeProps) {
  const ref = useRef(null);
  const inViewResult = useInView(ref, {
    once: true,
    margin: inViewMargin as never,
  });
  const isInView = !inView || inViewResult;
  const defaultVariants: Variants = {
    hidden: { y: yOffset, opacity: 0, filter: `blur(${blur})` },
    visible: { y: -yOffset, opacity: 1, filter: "blur(0px)" },
  };
  const combinedVariants = variant || defaultVariants;
  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      exit="hidden"
      variants={combinedVariants}
      transition={{ delay: 0.04 + delay, duration, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// --- BUILT-IN GLASS BUTTON COMPONENT (WITH CLICK FIX) ---
const glassButtonVariants = cva(
  "relative isolate all-unset cursor-pointer rounded-full transition-all",
  {
    variants: {
      size: {
        default: "text-base font-medium",
        sm: "text-sm font-medium",
        lg: "text-lg font-medium",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { size: "default" },
  }
);

const glassButtonTextVariants = cva(
  "glass-button-text relative block select-none tracking-tight",
  {
    variants: {
      size: {
        default: "px-6 py-3.5",
        sm: "px-4 py-2",
        lg: "px-8 py-4",
        icon: "flex h-10 w-10 items-center justify-center",
      },
    },
    defaultVariants: { size: "default" },
  }
);

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  contentClassName?: string;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, children, size, contentClassName, onClick, type = "button", ...props }, ref) => {
    const handleWrapperClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const button = e.currentTarget.querySelector("button");
      if (button && e.target !== button && !button.contains(e.target as Node)) {
        button.click();
      }
    };
    return (
      <div
        className={cn("glass-button-wrap cursor-pointer rounded-full relative", className)}
        onClick={handleWrapperClick}
      >
        <button
          type={type}
          className={cn("glass-button relative z-10", glassButtonVariants({ size }))}
          ref={ref}
          onClick={onClick}
          {...props}
        >
          <span className={cn(glassButtonTextVariants({ size }), contentClassName)}>
            {children}
          </span>
        </button>
        <div className="glass-button-shadow rounded-full pointer-events-none" />
      </div>
    );
  }
);
GlassButton.displayName = "GlassButton";

// --- THEME-AWARE SVG GRADIENT BACKGROUND WITH SUBTLE ANIMATION ---
const GradientBackground = () => (
  <>
    <style>
      {`
        @keyframes float1 { 0% { transform: translate(0, 0); } 50% { transform: translate(-10px, 10px); } 100% { transform: translate(0, 0); } }
        @keyframes float2 { 0% { transform: translate(0, 0); } 50% { transform: translate(10px, -10px); } 100% { transform: translate(0, 0); } }
      `}
    </style>
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 800 600"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
      className="absolute top-0 left-0 w-full h-full"
    >
      <defs>
        <linearGradient id="rev_grad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: "var(--color-primary)", stopOpacity: 0.72 }} />
          <stop offset="100%" style={{ stopColor: "var(--color-chart-3)", stopOpacity: 0.52 }} />
        </linearGradient>
        <linearGradient id="rev_grad2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: "var(--color-chart-4)", stopOpacity: 0.78 }} />
          <stop offset="50%" style={{ stopColor: "var(--color-secondary)", stopOpacity: 0.6 }} />
          <stop offset="100%" style={{ stopColor: "var(--color-chart-1)", stopOpacity: 0.55 }} />
        </linearGradient>
        <radialGradient id="rev_grad3" cx="50%" cy="50%" r="50%">
          <stop offset="0%" style={{ stopColor: "var(--color-destructive)", stopOpacity: 0.55 }} />
          <stop offset="100%" style={{ stopColor: "var(--color-chart-5)", stopOpacity: 0.35 }} />
        </radialGradient>
        <filter id="rev_blur1" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="35" />
        </filter>
        <filter id="rev_blur2" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="25" />
        </filter>
        <filter id="rev_blur3" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="45" />
        </filter>
      </defs>
      <g style={{ animation: "float1 20s ease-in-out infinite" }}>
        <ellipse
          cx="200"
          cy="500"
          rx="250"
          ry="180"
          fill="url(#rev_grad1)"
          filter="url(#rev_blur1)"
          transform="rotate(-30 200 500)"
        />
        <rect
          x="500"
          y="100"
          width="300"
          height="250"
          rx="80"
          fill="url(#rev_grad2)"
          filter="url(#rev_blur2)"
          transform="rotate(15 650 225)"
        />
      </g>
      <g style={{ animation: "float2 25s ease-in-out infinite" }}>
        <circle
          cx="650"
          cy="450"
          r="150"
          fill="url(#rev_grad3)"
          filter="url(#rev_blur3)"
          opacity="0.65"
        />
        <ellipse
          cx="50"
          cy="150"
          rx="180"
          ry="120"
          fill="var(--color-accent)"
          filter="url(#rev_blur2)"
          opacity="0.6"
        />
      </g>
    </svg>
  </>
);

const modalSteps = [
  {
    message: "กำลังตรวจสอบโทเคน...",
    icon: <Loader className="w-12 h-12 text-indigo-600 dark:text-indigo-400 animate-spin" />,
  },
  {
    message: "กำลังยืนยัน CORS JSON ACK...",
    icon: <Loader className="w-12 h-12 text-indigo-600 dark:text-indigo-400 animate-spin" />,
  },
  {
    message: "เข้าสู่ระบบ CRD สำเร็จ!",
    icon: <PartyPopper className="w-12 h-12 text-emerald-500" />,
  },
];
const TEXT_LOOP_INTERVAL = 1.2;

const DefaultLogo = () => (
  <div className="text-indigo-600 dark:text-indigo-400 p-1">
    <Gem className="h-5 w-5" />
  </div>
);

// --- MAIN COMPONENT ---
export interface AuthComponentProps {
  logo?: React.ReactNode;
  brandName?: string;
  onAuthenticated?: (ack: VerifiedCorsAck) => void;
}

export const AuthComponent = ({
  logo = <DefaultLogo />,
  brandName = "",
  onAuthenticated,
}: AuthComponentProps) => {
  const { tone, isDark, setDarkTheme } = useThemeTone();
  const [endpointUrl, setEndpointUrl] = useState<string>(() =>
    backendGateway.getEndpointUrl()
  );
  const [token, setToken] = useState<string>("");
  const [showToken, setShowToken] = useState<boolean>(false);
  const [rememberDevice, setRememberDevice] = useState<boolean>(true);
  const [authStep, setAuthStep] = useState<"token" | "endpoint">("token");
  const [modalStatus, setModalStatus] = useState<
    "closed" | "loading" | "error" | "success"
  >("closed");
  const [modalErrorMessage, setModalErrorMessage] = useState<string>("");
  const confettiRef = useRef<ConfettiRef>(null);

  const tokenInputRef = useRef<HTMLInputElement>(null);
  const endpointInputRef = useRef<HTMLInputElement>(null);

  const isTokenValid = token.trim().length >= 4;
  const isEndpointValid = /^https:\/\/.+/i.test(endpointUrl.trim());

  const fireSideCanons = useCallback(() => {
    const fire = confettiRef.current?.fire;
    if (fire) {
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };
      const particleCount = 50;
      fire({ ...defaults, particleCount, origin: { x: 0, y: 1 }, angle: 60 });
      fire({ ...defaults, particleCount, origin: { x: 1, y: 1 }, angle: 120 });
    }
  }, []);

  const verifyGatewayToken = async (overrideToken?: string) => {
    if (modalStatus !== "closed") return;

    const effectiveToken = (overrideToken ?? token).trim();
    if (effectiveToken.length < 4) {
      setModalErrorMessage("กรุณาใส่รหัสโทเคนอย่างน้อย 4 ตัวอักษร (เช่น CRD-2026)");
      setModalStatus("error");
      return;
    }

    if (overrideToken && overrideToken !== token) {
      setToken(overrideToken);
    }

    setModalStatus("loading");
    try {
      const ack = await backendGateway.ping(
        effectiveToken,
        isEndpointValid ? endpointUrl : "",
        rememberDevice
      );
      setModalStatus("success");
      fireSideCanons();
      toast.success(
        rememberDevice
          ? `เข้าสู่ระบบสำเร็จ · จำเครื่องนี้ไว้ 30 วัน (${ack.latencyMs} ms)`
          : `เข้าสู่ระบบสำเร็จ (${ack.latencyMs} ms)`
      );
      setTimeout(() => {
        onAuthenticated?.(ack);
      }, 650);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : "ไม่สามารถยืนยันโทเคนกับ GAS Gateway ได้";
      setModalErrorMessage(errMsg);
      setModalStatus("error");
      toast.error(errMsg);
    }
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void verifyGatewayToken(token.trim() || "CRD-2026");
  };

  const handlePasteFromClipboard = async (target: "token" | "endpoint") => {
    try {
      if (!navigator.clipboard?.readText) {
        toast.error("เบราว์เซอร์ไม่รองรับการวางอัตโนมัติ กรุณากดค้างในช่องเพื่อวาง");
        return;
      }
      const clipText = (await navigator.clipboard.readText()).trim();
      if (!clipText) {
        toast.error("ไม่พบข้อความในคลิปบอร์ด");
        return;
      }
      if (target === "token") {
        setToken(clipText);
        toast.success("วางโทเคนแล้ว กดลูกศร → เพื่อเข้าสู่ระบบ");
      } else {
        setEndpointUrl(clipText);
        toast.success("วางลิงก์ /exec เรียบร้อยแล้ว");
      }
    } catch {
      toast.error("กรุณาอนุญาตการวาง หรือแตะค้างในช่องเพื่อวาง");
    }
  };

  const handleEnterTokenButton = () => {
    if (authStep !== "token") {
      setAuthStep("token");
      setTimeout(() => tokenInputRef.current?.focus(), 200);
      return;
    }
    if (isTokenValid) {
      void verifyGatewayToken();
    } else {
      tokenInputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void verifyGatewayToken();
    }
  };

  const handleGoBack = () => {
    if (authStep === "endpoint") {
      setAuthStep("token");
    }
  };

  const closeModal = () => {
    setModalStatus("closed");
    setModalErrorMessage("");
  };

  useEffect(() => {
    if (authStep === "endpoint") {
      setTimeout(() => endpointInputRef.current?.focus(), 300);
    }
  }, [authStep]);

  useEffect(() => {
    if (modalStatus === "success") {
      fireSideCanons();
    }
  }, [modalStatus, fireSideCanons]);

  const Modal = () => (
    <AnimatePresence>
      {modalStatus !== "closed" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm px-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="relative crd-glass-card rounded-3xl p-8 w-full max-w-sm flex flex-col items-center gap-4 text-center"
          >
            {(modalStatus === "error" || modalStatus === "success") && (
              <button
                type="button"
                onClick={closeModal}
                aria-label="ปิดหน้าต่าง"
                className="absolute top-3 right-3 p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
            {modalStatus === "error" && (
              <>
                <AlertCircle className="w-12 h-12 text-rose-500" />
                <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-white leading-relaxed break-words">
                  {modalErrorMessage}
                </p>
                <GlassButton onClick={closeModal} size="sm" className="mt-2">
                  ลองใหม่อีกครั้ง
                </GlassButton>
              </>
            )}
            {modalStatus === "loading" && (
              <TextLoop interval={TEXT_LOOP_INTERVAL} stopOnEnd={true}>
                {modalSteps.slice(0, -1).map((step, i) => (
                  <div key={i} className="flex flex-col items-center gap-4">
                    {step.icon}
                    <p className="text-base font-medium text-slate-900 dark:text-white">
                      {step.message}
                    </p>
                  </div>
                ))}
              </TextLoop>
            )}
            {modalStatus === "success" && (
              <div className="flex flex-col items-center gap-4">
                {modalSteps[modalSteps.length - 1].icon}
                <p className="text-base font-semibold text-slate-900 dark:text-white">
                  {modalSteps[modalSteps.length - 1].message}
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="crd-glass-auth-root fixed inset-0 overflow-y-auto min-h-[100dvh] w-full flex flex-col">
      <style>{`
        .crd-glass-auth-root {
          --glass-bg: #f5f7fa;
          --glass-fg: #0f172a;
          --color-primary: #38bdf8;
          --color-secondary: #a78bfa;
          --color-accent: #22d3ee;
          --color-destructive: #f472b6;
          --color-chart-1: #6366f1;
          --color-chart-3: #818cf8;
          --color-chart-4: #fde68a;
          --color-chart-5: #c084fc;
          background-color: var(--glass-bg);
          color: var(--glass-fg);
        }
        .dark .crd-glass-auth-root {
          --glass-bg: #0b1120;
          --glass-fg: #f8fafc;
          --color-primary: #4f46e5;
          --color-secondary: #7c3aed;
          --color-accent: #0891b2;
          --color-destructive: #db2777;
          --color-chart-1: #3b82f6;
          --color-chart-3: #6366f1;
          --color-chart-4: #4338ca;
          --color-chart-5: #9333ea;
        }
        .dark .crd-glass-auth-root .glass-button {
          background: linear-gradient(135deg, rgba(30, 41, 59, 0.72) 0%, rgba(15, 23, 42, 0.82) 100%);
          border: 1px solid rgba(255, 255, 255, 0.18);
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.24),
            inset 0 -1px 2px rgba(0, 0, 0, 0.35),
            0 10px 26px -8px rgba(0, 0, 0, 0.55);
        }
        .dark .crd-glass-auth-root .glass-button:hover {
          background: linear-gradient(135deg, rgba(51, 65, 85, 0.78) 0%, rgba(30, 41, 59, 0.86) 100%);
          border-color: rgba(148, 197, 255, 0.42);
        }
        .dark .crd-glass-auth-root .glass-button-text {
          color: #f8fafc;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
        }
        .dark .crd-glass-auth-root .glass-input {
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.76) 0%, rgba(30, 41, 59, 0.68) 100%);
          border: 1px solid rgba(255, 255, 255, 0.18);
          box-shadow:
            inset 0 1px 1px rgba(255, 255, 255, 0.18),
            0 12px 28px -10px rgba(0, 0, 0, 0.6);
        }
        .dark .crd-glass-auth-root .glass-input-wrap:focus-within .glass-input {
          border-color: rgba(129, 140, 248, 0.6);
        }
        .crd-glass-auth-root input[type="password"]::-ms-reveal,
        .crd-glass-auth-root input[type="password"]::-ms-clear { display: none !important; }
        .crd-glass-auth-root input[type="password"]::-webkit-credentials-auto-fill-button,
        .crd-glass-auth-root input[type="password"]::-webkit-strong-password-auto-fill-button { display: none !important; }
        .crd-glass-auth-root input:-webkit-autofill,
        .crd-glass-auth-root input:-webkit-autofill:hover,
        .crd-glass-auth-root input:-webkit-autofill:focus,
        .crd-glass-auth-root input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 30px transparent inset !important;
          -webkit-text-fill-color: var(--glass-fg) !important;
          background-color: transparent !important;
          background-clip: content-box !important;
          transition: background-color 5000s ease-in-out 0s !important;
          color: var(--glass-fg) !important;
          caret-color: var(--glass-fg) !important;
        }
        @property --angle-1 { syntax: "<angle>"; inherits: false; initial-value: -75deg; }
        @property --angle-2 { syntax: "<angle>"; inherits: false; initial-value: -45deg; }
        .glass-button-wrap {
          --anim-time: 400ms;
          --anim-ease: cubic-bezier(0.25, 1, 0.5, 1);
          --border-width: clamp(1px, 0.0625em, 4px);
          position: relative;
          z-index: 2;
          transform-style: preserve-3d;
          transition: transform var(--anim-time) var(--anim-ease);
        }
        .glass-button-wrap:has(.glass-button:active) { transform: rotateX(25deg); }
        .glass-button-shadow {
          --shadow-cutoff-fix: 2em;
          position: absolute;
          width: calc(100% + var(--shadow-cutoff-fix));
          height: calc(100% + var(--shadow-cutoff-fix));
          top: calc(0% - var(--shadow-cutoff-fix) / 2);
          left: calc(0% - var(--shadow-cutoff-fix) / 2);
          filter: blur(clamp(2px, 0.125em, 12px));
          transition: filter var(--anim-time) var(--anim-ease);
          pointer-events: none;
          z-index: 0;
        }
        .glass-button-shadow::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          background: linear-gradient(180deg, oklch(from var(--glass-fg) l c h / 20%), oklch(from var(--glass-fg) l c h / 10%));
          width: calc(100% - var(--shadow-cutoff-fix) - 0.25em);
          height: calc(100% - var(--shadow-cutoff-fix) - 0.25em);
          top: calc(var(--shadow-cutoff-fix) - 0.5em);
          left: calc(var(--shadow-cutoff-fix) - 0.875em);
          padding: 0.125em;
          box-sizing: border-box;
          mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          mask-composite: exclude;
          transition: all var(--anim-time) var(--anim-ease);
          opacity: 1;
        }
        .glass-button {
          -webkit-tap-highlight-color: transparent;
          backdrop-filter: blur(clamp(4px, 0.25em, 12px));
          -webkit-backdrop-filter: blur(clamp(4px, 0.25em, 12px));
          transition: all var(--anim-time) var(--anim-ease);
          background: linear-gradient(-75deg, oklch(from var(--glass-bg) l c h / 45%), oklch(from var(--glass-bg) l c h / 72%), oklch(from var(--glass-bg) l c h / 45%));
          box-shadow:
            inset 0 0.125em 0.125em oklch(from var(--glass-fg) l c h / 6%),
            inset 0 -0.125em 0.125em oklch(from var(--glass-bg) l c h / 55%),
            0 0.25em 0.25em -0.125em oklch(from var(--glass-fg) l c h / 20%),
            0 0 0.1em 0.25em inset oklch(from var(--glass-bg) l c h / 30%);
        }
        .glass-button:hover {
          transform: scale(0.975);
          box-shadow:
            inset 0 0.125em 0.125em oklch(from var(--glass-fg) l c h / 8%),
            inset 0 -0.125em 0.125em oklch(from var(--glass-bg) l c h / 60%),
            0 0.15em 0.08em -0.1em oklch(from var(--glass-fg) l c h / 25%),
            0 0 0.05em 0.1em inset oklch(from var(--glass-bg) l c h / 60%);
        }
        .glass-button-text {
          color: var(--glass-fg);
          text-shadow: 0em 0.12em 0.05em oklch(from var(--glass-fg) l c h / 8%);
          transition: all var(--anim-time) var(--anim-ease);
        }
        .glass-button-text::after {
          content: "";
          display: block;
          position: absolute;
          width: calc(100% - var(--border-width));
          height: calc(100% - var(--border-width));
          top: calc(0% + var(--border-width) / 2);
          left: calc(0% + var(--border-width) / 2);
          box-sizing: border-box;
          border-radius: 9999px;
          overflow: clip;
          background: linear-gradient(var(--angle-2), transparent 0%, oklch(from var(--glass-bg) l c h / 55%) 40% 50%, transparent 55%);
          z-index: 3;
          mix-blend-mode: screen;
          pointer-events: none;
          background-size: 200% 200%;
          background-position: 0% 50%;
          transition: background-position calc(var(--anim-time) * 1.25) var(--anim-ease), --angle-2 calc(var(--anim-time) * 1.25) var(--anim-ease);
        }
        .glass-button:hover .glass-button-text::after { background-position: 25% 50%; }
        .glass-button:active .glass-button-text::after { background-position: 50% 15%; --angle-2: -15deg; }
        .glass-button::after {
          content: "";
          position: absolute;
          z-index: 1;
          inset: 0;
          border-radius: 9999px;
          width: calc(100% + var(--border-width));
          height: calc(100% + var(--border-width));
          top: calc(0% - var(--border-width) / 2);
          left: calc(0% - var(--border-width) / 2);
          padding: var(--border-width);
          box-sizing: border-box;
          background: conic-gradient(from var(--angle-1) at 50% 50%, oklch(from var(--glass-fg) l c h / 45%) 0%, transparent 5% 40%, oklch(from var(--glass-fg) l c h / 45%) 50%, transparent 60% 95%, oklch(from var(--glass-fg) l c h / 45%) 100%), linear-gradient(180deg, oklch(from var(--glass-bg) l c h / 60%), oklch(from var(--glass-bg) l c h / 60%));
          mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          mask-composite: exclude;
          transition: all var(--anim-time) var(--anim-ease), --angle-1 500ms ease;
          box-shadow: inset 0 0 0 calc(var(--border-width) / 2) oklch(from var(--glass-bg) l c h / 55%);
          pointer-events: none;
        }
        .glass-button:hover::after { --angle-1: -125deg; }
        .glass-button:active::after { --angle-1: -75deg; }
        .glass-input-wrap {
          position: relative;
          z-index: 2;
          transform-style: preserve-3d;
          border-radius: 9999px;
        }
        .glass-input {
          display: flex;
          position: relative;
          width: 100%;
          min-height: 48px;
          align-items: center;
          gap: 0.5rem;
          border-radius: 9999px;
          padding: 0.25rem;
          -webkit-tap-highlight-color: transparent;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          transition: all 400ms cubic-bezier(0.25, 1, 0.5, 1);
          background: linear-gradient(-75deg, oklch(from var(--glass-bg) l c h / 55%), oklch(from var(--glass-bg) l c h / 78%), oklch(from var(--glass-bg) l c h / 55%));
          box-shadow:
            inset 0 0.125em 0.125em oklch(from var(--glass-fg) l c h / 5%),
            inset 0 -0.125em 0.125em oklch(from var(--glass-bg) l c h / 55%),
            0 0.25em 0.25em -0.125em oklch(from var(--glass-fg) l c h / 18%),
            0 0 0.1em 0.25em inset oklch(from var(--glass-bg) l c h / 35%);
        }
        .glass-input::after {
          content: "";
          position: absolute;
          z-index: 1;
          inset: 0;
          border-radius: 9999px;
          width: calc(100% + clamp(1px, 0.0625em, 4px));
          height: calc(100% + clamp(1px, 0.0625em, 4px));
          top: calc(0% - clamp(1px, 0.0625em, 4px) / 2);
          left: calc(0% - clamp(1px, 0.0625em, 4px) / 2);
          padding: clamp(1px, 0.0625em, 4px);
          box-sizing: border-box;
          background: conic-gradient(from var(--angle-1) at 50% 50%, oklch(from var(--glass-fg) l c h / 45%) 0%, transparent 5% 40%, oklch(from var(--glass-fg) l c h / 45%) 50%, transparent 60% 95%, oklch(from var(--glass-fg) l c h / 45%) 100%), linear-gradient(180deg, oklch(from var(--glass-bg) l c h / 60%), oklch(from var(--glass-bg) l c h / 60%));
          mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          mask-composite: exclude;
          transition: all 400ms cubic-bezier(0.25, 1, 0.5, 1), --angle-1 500ms ease;
          box-shadow: inset 0 0 0 calc(clamp(1px, 0.0625em, 4px) / 2) oklch(from var(--glass-bg) l c h / 55%);
          pointer-events: none;
        }
        .glass-input-wrap:focus-within .glass-input::after { --angle-1: -125deg; }
        .glass-input-text-area {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          pointer-events: none;
        }
        .glass-input-text-area::after {
          content: "";
          display: block;
          position: absolute;
          width: calc(100% - clamp(1px, 0.0625em, 4px));
          height: calc(100% - clamp(1px, 0.0625em, 4px));
          top: calc(0% + clamp(1px, 0.0625em, 4px) / 2);
          left: calc(0% + clamp(1px, 0.0625em, 4px) / 2);
          box-sizing: border-box;
          border-radius: 9999px;
          overflow: clip;
          background: linear-gradient(var(--angle-2), transparent 0%, oklch(from var(--glass-bg) l c h / 50%) 40% 50%, transparent 55%);
          z-index: 3;
          mix-blend-mode: screen;
          pointer-events: none;
          background-size: 200% 200%;
          background-position: 0% 50%;
          transition: background-position calc(400ms * 1.25) cubic-bezier(0.25, 1, 0.5, 1), --angle-2 calc(400ms * 1.25) cubic-bezier(0.25, 1, 0.5, 1);
        }
        .glass-input-wrap:focus-within .glass-input-text-area::after { background-position: 25% 50%; }
      `}</style>

      <Confetti
        ref={confettiRef}
        manualstart
        className="fixed top-0 left-0 w-full h-full pointer-events-none z-[999]"
      />
      <Modal />

      {/* Top Logo (Transparent — Letters Only, Zero Black Background) */}
      <div className="fixed top-5 left-4 z-20 flex items-center gap-2 md:left-1/2 md:-translate-x-1/2">
        {logo}
        {brandName && (
          <h1 className="text-base font-bold text-slate-900 dark:text-white">
            {brandName}
          </h1>
        )}
      </div>

      {/* Top-Right Theme LiquidToggle */}
      <div className="fixed top-5 right-4 z-20 flex items-center gap-2 rounded-full bg-white/65 dark:bg-slate-900/75 backdrop-blur-md border border-white/75 dark:border-white/15 px-2.5 py-1 shadow-sm">
        <LiquidToggle
          size={24}
          tone={tone}
          checked={isDark}
          onCheckedChange={(checked) => setDarkTheme(checked)}
          icons={{ off: NimbusToggleIcons.sun, on: NimbusToggleIcons.moon }}
          label="สลับโหมดสว่างและมืด"
        />
      </div>

      {/* Centered Animated Gradient + Refractive Glass Token Entry */}
      <div className="flex w-full flex-1 min-h-[100dvh] items-center justify-center relative overflow-hidden px-4 py-20">
        <div className="absolute inset-0 z-0">
          <GradientBackground />
        </div>

        <fieldset
          disabled={modalStatus !== "closed"}
          className="relative z-10 flex flex-col items-center gap-5 w-full max-w-[340px] mx-auto p-4"
        >
          <AnimatePresence mode="wait">
            {authStep === "token" && (
              <motion.div
                key="token-header"
                initial={{ y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="w-full flex flex-col items-center text-center"
              >
                <BlurFade delay={0.08} className="w-full">
                  <p className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white dark:drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                    CRD CENTER V2
                  </p>
                </BlurFade>
              </motion.div>
            )}

            {authStep === "endpoint" && (
              <motion.div
                key="endpoint-header"
                initial={{ y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="w-full flex flex-col items-center text-center gap-1.5"
              >
                <BlurFade delay={0} className="w-full">
                  <p className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
                    ตั้งค่าลิงก์ /exec
                  </p>
                </BlurFade>
              </motion.div>
            )}
          </AnimatePresence>

          <form
            name="crd-gateway-login"
            onSubmit={handleFinalSubmit}
            className="w-full max-w-[330px] space-y-3.5"
          >
            {/* Hidden username field enables native iOS/Android Keychain & Face ID 1-tap autofill */}
            <input
              type="text"
              name="username"
              value="crd-gateway"
              readOnly
              autoComplete="username"
              aria-hidden="true"
              tabIndex={-1}
              className="sr-only"
            />
            <AnimatePresence mode="wait">
              {authStep === "token" && (
                <motion.div
                  key="token-field"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="w-full space-y-3.5"
                >
                  <BlurFade delay={0.15} inView={true} className="w-full">
                    <div className="glass-input-wrap w-full">
                      <div className="glass-input">
                        <span className="glass-input-text-area" />
                        <div className="relative z-10 flex-shrink-0 flex items-center justify-center w-10 pl-1.5">
                          {token.length > 0 ? (
                            <button
                              type="button"
                              aria-label={showToken ? "ซ่อนโทเคน" : "แสดงโทเคน"}
                              onClick={() => setShowToken((prev) => !prev)}
                              className="text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors p-2 rounded-full cursor-pointer"
                            >
                              {showToken ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          ) : (
                            <Lock className="h-4 w-4 text-slate-700 dark:text-slate-200 flex-shrink-0" />
                          )}
                        </div>
                        <input
                          ref={tokenInputRef}
                          name="password"
                          type={showToken ? "text" : "password"}
                          placeholder="ใส่รหัสโทเคน (เช่น CRD-2026)"
                          value={token}
                          onChange={(e) => setToken(e.target.value)}
                          onKeyDown={handleKeyDown}
                          autoComplete="current-password"
                          className="relative z-10 h-10 w-0 flex-grow bg-transparent text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-600/80 dark:placeholder:text-slate-300/70 focus:outline-none pr-1"
                        />
                        {token.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => void handlePasteFromClipboard("token")}
                            title="วางโทเคนจากคลิปบอร์ด"
                            className="relative z-10 flex-shrink-0 h-8 px-2.5 mr-1 rounded-full inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white/60 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-700 border border-white/80 dark:border-white/15 transition-colors cursor-pointer"
                          >
                            <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>วาง</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setToken("");
                              tokenInputRef.current?.focus();
                            }}
                            aria-label="ล้างโทเคน"
                            className="relative z-10 flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        <div
                          className={cn(
                            "relative z-10 flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out",
                            isTokenValid ? "w-11 pr-0.5" : "w-0"
                          )}
                        >
                          <GlassButton
                            type="submit"
                            size="icon"
                            aria-label="ยืนยันโทเคน"
                            contentClassName="text-slate-900 dark:text-white"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </GlassButton>
                        </div>
                      </div>
                    </div>
                  </BlurFade>

                  {/* Remember This Device Toggle (30 days) */}
                  <div className="flex items-center justify-between gap-2 px-4 py-2 rounded-full bg-white/65 dark:bg-slate-900/75 backdrop-blur-md border border-white/80 dark:border-white/15 shadow-sm">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      จำเครื่องนี้ไว้ 30 วัน
                    </span>
                    <LiquidToggle
                      size={24}
                      tone={tone}
                      checked={rememberDevice}
                      onCheckedChange={setRememberDevice}
                      icons={{ off: NimbusToggleIcons.close, on: NimbusToggleIcons.check }}
                      label="จำเครื่องนี้ไว้ 30 วัน"
                    />
                  </div>

                  {/* Compact 2-Button Action Row (Zero Clutter) */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <GlassButton
                      type="button"
                      onClick={() => setAuthStep("endpoint")}
                      contentClassName="flex items-center justify-center gap-1.5"
                      size="sm"
                    >
                      <span
                        className={cn(
                          "w-2 h-2 rounded-full",
                          isEndpointValid ? "bg-emerald-500" : "bg-sky-500"
                        )}
                      />
                      <Link2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        ตั้งค่า /exec
                      </span>
                    </GlassButton>

                    <GlassButton
                      type="submit"
                      contentClassName="flex items-center justify-center gap-1.5"
                      size="sm"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        เข้าสู่ระบบ
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                    </GlassButton>
                  </div>
                </motion.div>
              )}

              {authStep === "endpoint" && (
                <motion.div
                  key="endpoint-field"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="w-full space-y-4"
                >
                  <div className="glass-input-wrap w-full">
                    <div className="glass-input">
                      <span className="glass-input-text-area" />
                      <div className="relative z-10 flex-shrink-0 flex items-center justify-center w-10 pl-1.5">
                        <Link2 className="h-4 w-4 text-slate-700 dark:text-slate-200 flex-shrink-0" />
                      </div>
                      <input
                        ref={endpointInputRef}
                        type="url"
                        inputMode="url"
                        placeholder="https://script.google.com/macros/s/.../exec"
                        value={endpointUrl}
                        onChange={(e) => setEndpointUrl(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="relative z-10 h-10 w-0 flex-grow bg-transparent text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-600/80 dark:placeholder:text-slate-300/70 focus:outline-none pr-1"
                      />
                      {endpointUrl.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setEndpointUrl("");
                            endpointInputRef.current?.focus();
                          }}
                          aria-label="ล้างลิงก์ /exec"
                          className="relative z-10 flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      <div
                        className={cn(
                          "relative z-10 flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out",
                          isEndpointValid ? "w-11 pr-0.5" : "w-0"
                        )}
                      >
                        <GlassButton
                          type="button"
                          onClick={() => {
                            if (isTokenValid) {
                              void verifyGatewayToken();
                            } else {
                              setAuthStep("token");
                              setTimeout(() => tokenInputRef.current?.focus(), 200);
                            }
                          }}
                          size="icon"
                          aria-label="ไปใส่โทเคน"
                          contentClassName="text-slate-900 dark:text-white"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </GlassButton>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>กลับไปใส่โทเคน</span>
                    </button>

                    <GlassButton
                      type="button"
                      onClick={() => void handlePasteFromClipboard("endpoint")}
                      contentClassName="flex items-center justify-center gap-1.5"
                      size="sm"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        วางลิงก์
                      </span>
                    </GlassButton>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </fieldset>
      </div>
    </div>
  );
};
