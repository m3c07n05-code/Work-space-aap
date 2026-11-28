import { cn } from "@/lib/utils";
import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle, useMemo, useCallback, createContext, Children } from "react";
// Importing class-variance-authority for the built-in button component
import { cva, type VariantProps } from "class-variance-authority";
// Importing icons from lucide-react
import { ArrowRight, Mail, Gem, Lock, Eye, EyeOff, ArrowLeft, X, AlertCircle, PartyPopper, Loader } from "lucide-react";
// Importing animation components from framer-motion
import { AnimatePresence, motion, useInView, type Variants, type Transition } from "framer-motion";

// --- CONFETTI LOGIC ---
import type { GlobalOptions as ConfettiGlobalOptions, CreateTypes as ConfettiInstance, Options as ConfettiOptions } from "canvas-confetti";
import confetti from "canvas-confetti";

type Api = { fire: (options?: ConfettiOptions) => void };
export type ConfettiRef = Api | null;

const Confetti = forwardRef<ConfettiRef, React.ComponentPropsWithRef<"canvas"> & { options?: ConfettiOptions; globalOptions?: ConfettiGlobalOptions; manualstart?: boolean }>((props, ref) => {
  const { options, globalOptions = { resize: true, useWorker: true }, manualstart = false, ...rest } = props;
  const instanceRef = useRef<ConfettiInstance | null>(null);
  const canvasRef = useCallback((node: HTMLCanvasElement | null) => {
    if (node !== null) {
      if (instanceRef.current) return;
      instanceRef.current = confetti.create(node, { ...globalOptions, resize: true });
    } else {
      if (instanceRef.current) {
        instanceRef.current.reset();
        instanceRef.current = null;
      }
    }
  }, [globalOptions]);
  const fire = useCallback((opts = {}) => instanceRef.current?.({ ...options, ...opts }), [options]);
  const api = useMemo(() => ({ fire }), [fire]);
  useImperativeHandle(ref, () => api, [api]);
  useEffect(() => { if (!manualstart) fire(); }, [manualstart, fire]);
  return <canvas ref={canvasRef} {...rest} />;
});
Confetti.displayName = "Confetti";

// --- TEXT LOOP ANIMATION COMPONENT ---
type TextLoopProps = { children: React.ReactNode[]; className?: string; interval?: number; transition?: Transition; variants?: Variants; onIndexChange?: (index: number) => void; stopOnEnd?: boolean; };
export function TextLoop({ children, className, interval = 2, transition = { duration: 0.3 }, variants, onIndexChange, stopOnEnd = false }: TextLoopProps) {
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
    <div className={cn('relative inline-block whitespace-nowrap', className)}>
      <AnimatePresence mode='popLayout' initial={false}>
        <motion.div key={currentIndex} initial='initial' animate='animate' exit='exit' transition={transition} variants={variants || motionVariants}>
          {items[currentIndex]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// --- BUILT-IN BLUR FADE ANIMATION COMPONENT ---
interface BlurFadeProps { children: React.ReactNode; className?: string; variant?: { hidden: { y: number }; visible: { y: number } }; duration?: number; delay?: number; yOffset?: number; inView?: boolean; inViewMargin?: string; blur?: string; }
function BlurFade({ children, className, variant, duration = 0.4, delay = 0, yOffset = 6, inView = true, inViewMargin = "-50px", blur = "6px" }: BlurFadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inViewResult = useInView(ref, { once: true, margin: inViewMargin as any });
  const isInView = !inView || inViewResult;
  const defaultVariants: Variants = {
    hidden: { y: yOffset, opacity: 0, filter: `blur(${blur})` },
    visible: { y: -yOffset, opacity: 1, filter: `blur(0px)` },
  };
  const combinedVariants = variant || defaultVariants;
  return (
    <motion.div ref={ref} initial="hidden" animate={isInView ? "visible" : "hidden"} exit="hidden" variants={combinedVariants} transition={{ delay: 0.04 + delay, duration, ease: "easeOut" }} className={className}>
      {children}
    </motion.div>
  );
}

// --- BUILT-IN GLASS BUTTON COMPONENT (WITH CLICK FIX & VOLUMETRIC GLASS SHADOW) ---
const glassButtonVariants = cva("relative isolate all-unset cursor-pointer rounded-full transition-all duration-300", {
  variants: {
    size: {
      default: "text-base font-medium",
      sm: "text-sm font-medium",
      lg: "text-lg font-medium",
      icon: "h-10 w-10 flex items-center justify-center"
    }
  },
  defaultVariants: { size: "default" }
});

const glassButtonTextVariants = cva("glass-button-text relative block select-none tracking-tighter", {
  variants: {
    size: {
      default: "px-6 py-3.5",
      sm: "px-4 py-2",
      lg: "px-8 py-4",
      icon: "flex h-10 w-10 items-center justify-center p-0"
    }
  },
  defaultVariants: { size: "default" }
});

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof glassButtonVariants> {
  contentClassName?: string;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, children, size, contentClassName, onClick, disabled, ...props }, ref) => {
    const handleWrapperClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const button = e.currentTarget.querySelector('button');
      if (button && e.target !== button && !disabled) button.click();
    };
    return (
      <div className={cn("glass-button-wrap cursor-pointer rounded-full relative inline-block select-none", disabled && "opacity-50 pointer-events-none cursor-not-allowed", className)} onClick={handleWrapperClick}>
        <button
          className={cn("glass-button relative z-10 w-full", glassButtonVariants({ size }))}
          ref={ref}
          onClick={onClick}
          disabled={disabled}
          {...props}
        >
          <span className={cn(glassButtonTextVariants({ size }), contentClassName)}>{children}</span>
        </button>
        {/* Volumetric Diffused Glass Shadow */}
        <div className="glass-button-shadow rounded-full pointer-events-none" aria-hidden="true" />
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
        @keyframes float1 { 0% { transform: translate(0, 0); } 50% { transform: translate(-15px, 15px); } 100% { transform: translate(0, 0); } }
        @keyframes float2 { 0% { transform: translate(0, 0); } 50% { transform: translate(15px, -15px); } 100% { transform: translate(0, 0); } }
      `}
    </style>
    <svg width="100%" height="100%" viewBox="0 0 800 600" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" className="absolute top-0 left-0 w-full h-full pointer-events-none select-none">
      <defs>
        <linearGradient id="rev_grad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22e6ff" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#b78bff" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="rev_grad2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff3fb4" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#7c3aed" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id="rev_grad3" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ec4899" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.35" />
        </radialGradient>
        <filter id="rev_blur1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40" /></filter>
        <filter id="rev_blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30" /></filter>
        <filter id="rev_blur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="50" /></filter>
      </defs>
      <g style={{ animation: 'float1 18s ease-in-out infinite' }}>
        <ellipse cx="200" cy="500" rx="260" ry="190" fill="url(#rev_grad1)" filter="url(#rev_blur1)" transform="rotate(-30 200 500)" />
        <rect x="500" y="100" width="320" height="260" rx="80" fill="url(#rev_grad2)" filter="url(#rev_blur2)" transform="rotate(15 650 225)" />
      </g>
      <g style={{ animation: 'float2 22s ease-in-out infinite' }}>
        <circle cx="650" cy="450" r="160" fill="url(#rev_grad3)" filter="url(#rev_blur3)" opacity="0.7" />
        <ellipse cx="70" cy="150" rx="200" ry="130" fill="url(#rev_grad1)" filter="url(#rev_blur2)" opacity="0.75" />
      </g>
    </svg>
  </>
);

// --- SOCIAL ICONS ---
const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" className="w-5 h-5">
    <g fillRule="evenodd" fill="none">
      <g fillRule="nonzero" transform="translate(3, 2)">
        <path fill="#4285F4" d="M57.8123233,30.1515267 C57.8123233,27.7263183 57.6155321,25.9565533 57.1896408,24.1212666 L29.4960833,24.1212666 L29.4960833,35.0674653 L45.7515771,35.0674653 C45.4239683,37.7877475 43.6542033,41.8844383 39.7213169,44.6372555 L39.6661883,45.0037254 L48.4223791,51.7870338 L49.0290201,51.8475849 C54.6004021,46.7020943 57.8123233,39.1313952 57.8123233,30.1515267"></path>
        <path fill="#34A853" d="M29.4960833,58.9921667 C37.4599129,58.9921667 44.1456164,56.3701671 49.0290201,51.8475849 L39.7213169,44.6372555 C37.2305867,46.3742596 33.887622,47.5868638 29.4960833,47.5868638 C21.6960582,47.5868638 15.0758763,42.4415991 12.7159637,35.3297782 L12.3700541,35.3591501 L3.26524241,42.4054492 L3.14617358,42.736447 C7.9965904,52.3717589 17.959737,58.9921667 29.4960833,58.9921667"></path>
        <path fill="#FBBC05" d="M12.7159637,35.3297782 C12.0932812,33.4944915 11.7329116,31.5279353 11.7329116,29.4960833 C11.7329116,27.4640054 12.0932812,25.4976752 12.6832029,23.6623884 L12.6667095,23.2715173 L3.44779955,16.1120237 L3.14617358,16.2554937 C1.14708246,20.2539019 0,24.7439491 0,29.4960833 C0,34.2482175 1.14708246,38.7380388 3.14617358,42.736447 L12.7159637,35.3297782"></path>
        <path fill="#EB4335" d="M29.4960833,11.4050769 C35.0347044,11.4050769 38.7707997,13.7975244 40.9011602,15.7968415 L49.2255853,7.66898166 C44.1130815,2.91684746 37.4599129,0 29.4960833,0 C17.959737,0 7.9965904,6.62018183 3.14617358,16.2554937 L12.6832029,23.6623884 C15.0758763,16.5505675 21.6960582,11.4050769 29.4960833,11.4050769"></path>
      </g>
    </g>
  </svg>
);

const GitHubIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" className="w-5 h-5">
    <path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>
  </svg>
);

const modalSteps = [
  { message: "Signing you up...", icon: <Loader className="w-12 h-12 text-primary animate-spin" /> },
  { message: "Onboarding you...", icon: <Loader className="w-12 h-12 text-primary animate-spin" /> },
  { message: "Finalizing...", icon: <Loader className="w-12 h-12 text-primary animate-spin" /> },
  { message: "Welcome Aboard!", icon: <PartyPopper className="w-12 h-12 text-emerald-400" /> }
];
const TEXT_LOOP_INTERVAL = 1.5;

const DefaultLogo = () => (
  <div className="bg-gradient-to-tr from-cyan-400 via-blue-500 to-fuchsia-500 text-white rounded-xl p-2 shadow-lg shadow-cyan-500/20">
    <Gem className="h-5 w-5" />
  </div>
);

// --- MAIN AUTH COMPONENT ---
export interface AuthComponentProps {
  logo?: React.ReactNode;
  brandName?: string;
  onSwitchBack?: () => void;
  onSuccess?: () => void;
}

export const AuthComponent = ({
  logo = <DefaultLogo />,
  brandName = "NATEE",
  onSwitchBack,
  onSuccess
}: AuthComponentProps) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authStep, setAuthStep] = useState<"email" | "password" | "confirmPassword">("email");
  const [modalStatus, setModalStatus] = useState<'closed' | 'loading' | 'error' | 'success'>('closed');
  const [modalErrorMessage, setModalErrorMessage] = useState('');
  const confettiRef = useRef<ConfettiRef>(null);

  const isEmailValid = /\S+@\S+\.\S+/.test(email);
  const isPasswordValid = password.length >= 6;
  const isConfirmPasswordValid = confirmPassword.length >= 6;

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const confirmPasswordInputRef = useRef<HTMLInputElement>(null);

  const fireSideCanons = () => {
    const fire = confettiRef.current?.fire;
    if (fire) {
      const defaults = { startVelocity: 35, spread: 360, ticks: 70, zIndex: 100 };
      const particleCount = 60;
      fire({ ...defaults, particleCount, origin: { x: 0.1, y: 0.9 }, angle: 60 });
      fire({ ...defaults, particleCount, origin: { x: 0.9, y: 0.9 }, angle: 120 });
    }
  };

  const handleFinalSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (modalStatus !== 'closed' || authStep !== 'confirmPassword') return;

    if (password !== confirmPassword) {
      setModalErrorMessage("Passwords do not match!");
      setModalStatus('error');
    } else {
      setModalStatus('loading');
      const loadingStepsCount = modalSteps.length - 1;
      const totalDuration = loadingStepsCount * TEXT_LOOP_INTERVAL * 1000;
      setTimeout(() => {
        fireSideCanons();
        setModalStatus('success');
        if (onSuccess) {
          setTimeout(onSuccess, 1600);
        }
      }, totalDuration);
    }
  };

  const handleProgressStep = () => {
    if (authStep === 'email') {
      if (isEmailValid) setAuthStep("password");
    } else if (authStep === 'password') {
      if (isPasswordValid) setAuthStep("confirmPassword");
    } else if (authStep === 'confirmPassword') {
      if (isConfirmPasswordValid) handleFinalSubmit();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleProgressStep();
    }
  };

  const handleGoBack = () => {
    if (authStep === 'confirmPassword') {
      setAuthStep('password');
      setConfirmPassword('');
    } else if (authStep === 'password') {
      setAuthStep('email');
    }
  };

  const closeModal = () => {
    setModalStatus('closed');
    setModalErrorMessage('');
  };

  useEffect(() => {
    if (authStep === 'password') setTimeout(() => passwordInputRef.current?.focus(), 400);
    else if (authStep === 'confirmPassword') setTimeout(() => confirmPasswordInputRef.current?.focus(), 400);
  }, [authStep]);

  useEffect(() => {
    if (modalStatus === 'success') {
      fireSideCanons();
    }
  }, [modalStatus]);

  const Modal = () => (
    <AnimatePresence>
      {modalStatus !== 'closed' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-card/95 border-2 border-border/80 rounded-3xl p-8 w-full max-w-sm flex flex-col items-center gap-4 shadow-2xl shadow-cyan-500/10 text-center">
            {(modalStatus === 'error' || modalStatus === 'success') && (
              <button onClick={closeModal} className="absolute top-4 right-4 p-1.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors cursor-pointer" aria-label="Close modal">
                <X className="w-5 h-5" />
              </button>
            )}
            {modalStatus === 'error' && (
              <>
                <AlertCircle className="w-12 h-12 text-destructive animate-bounce" />
                <p className="text-lg font-semibold text-foreground">{modalErrorMessage}</p>
                <GlassButton onClick={closeModal} size="sm" className="mt-4">Try Again</GlassButton>
              </>
            )}
            {modalStatus === 'loading' && (
              <TextLoop interval={TEXT_LOOP_INTERVAL} stopOnEnd={true}>
                {modalSteps.slice(0, -1).map((step, i) => (
                  <div key={i} className="flex flex-col items-center gap-4">
                    {step.icon}
                    <p className="text-lg font-semibold text-foreground">{step.message}</p>
                  </div>
                ))}
              </TextLoop>
            )}
            {modalStatus === 'success' && (
              <div className="flex flex-col items-center gap-4">
                {modalSteps[modalSteps.length - 1].icon}
                <p className="text-xl font-bold text-foreground">{modalSteps[modalSteps.length - 1].message}</p>
                <p className="text-xs text-muted-foreground">Account created successfully with full credentials.</p>
                {onSuccess && (
                  <GlassButton onClick={onSuccess} size="sm" className="mt-2">
                    Enter Application →
                  </GlassButton>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="bg-background text-foreground min-h-screen w-full relative flex flex-col justify-between overflow-x-hidden selection:bg-cyan-500/20">
      <style>{`
        input[type="password"]::-ms-reveal, input[type="password"]::-ms-clear { display: none !important; }
        input[type="password"]::-webkit-credentials-auto-fill-button, input[type="password"]::-webkit-strong-password-auto-fill-button { display: none !important; }
        input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus, input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 30px transparent inset !important;
          -webkit-text-fill-color: var(--foreground) !important;
          background-color: transparent !important;
          background-clip: content-box !important;
          transition: background-color 5000s ease-in-out 0s !important;
        }

        /* --- ADVANCED 3D LIQUID GLASS BUTTON & VOLUMETRIC GLASS SHADOW --- */
        @property --angle-1 {
          syntax: "<angle>";
          inherits: false;
          initial-value: -75deg;
        }
        @property --angle-2 {
          syntax: "<angle>";
          inherits: false;
          initial-value: -45deg;
        }

        .glass-button-wrap {
          --anim-time: 400ms;
          --anim-ease: cubic-bezier(0.25, 1, 0.5, 1);
          --border-width: clamp(1px, 0.0625em, 4px);
          position: relative;
          z-index: 2;
          transform-style: preserve-3d;
          transition: transform var(--anim-time) var(--anim-ease), filter var(--anim-time) var(--anim-ease);
        }
        .glass-button-wrap:has(.glass-button:active) {
          transform: rotateX(25deg) scale(0.97);
        }

        /* Volumetric Glass Depth Shadow (Cutoff-Fix Prevents Hard Edge Clipping) */
        .glass-button-shadow {
          --shadow-cutoff-fix: 2.5em;
          position: absolute;
          width: calc(100% + var(--shadow-cutoff-fix));
          height: calc(100% + var(--shadow-cutoff-fix));
          top: calc(0% - var(--shadow-cutoff-fix) / 2);
          left: calc(0% - var(--shadow-cutoff-fix) / 2);
          filter: blur(clamp(3px, 0.18em, 16px));
          -webkit-filter: blur(clamp(3px, 0.18em, 16px));
          overflow: visible;
          pointer-events: none;
          z-index: 0;
          transition: opacity var(--anim-time) var(--anim-ease), transform var(--anim-time) var(--anim-ease);
        }
        .glass-button-shadow::before {
          content: "";
          position: absolute;
          inset: calc(var(--shadow-cutoff-fix) / 2 - 4px);
          border-radius: 999vw;
          background: radial-gradient(ellipse at center, rgba(34, 230, 255, 0.6) 0%, rgba(183, 139, 255, 0.35) 45%, transparent 75%);
          filter: blur(14px);
          opacity: 0.85;
          pointer-events: none;
          transition: opacity var(--anim-time) var(--anim-ease), transform var(--anim-time) var(--anim-ease);
        }
        .glass-button-shadow::after {
          content: "";
          position: absolute;
          inset: calc(var(--shadow-cutoff-fix) / 2);
          border-radius: 999vw;
          background: radial-gradient(ellipse at center, rgba(34, 230, 255, 0.5) 0%, rgba(183, 139, 255, 0.35) 45%, rgba(0, 0, 0, 0.55) 85%);
          box-shadow: 
            0 16px 38px -4px rgba(0, 0, 0, 0.65), 
            0 0 32px rgba(34, 230, 255, 0.4),
            0 0 50px rgba(183, 139, 255, 0.3);
          opacity: 0.88;
          transition: opacity var(--anim-time) var(--anim-ease), transform var(--anim-time) var(--anim-ease);
        }
        .glass-button-wrap:hover .glass-button-shadow::before {
          opacity: 1;
          transform: scale(1.05);
          filter: blur(18px);
          background: radial-gradient(ellipse at center, rgba(34, 230, 255, 0.85) 0%, rgba(255, 63, 180, 0.5) 50%, transparent 75%);
        }
        .glass-button-wrap:hover .glass-button-shadow::after {
          opacity: 1;
          transform: translateY(2px) scale(1.02);
          background: radial-gradient(ellipse at center, rgba(34, 230, 255, 0.75) 0%, rgba(255, 63, 180, 0.45) 50%, rgba(0, 0, 0, 0.6) 85%);
          box-shadow: 
            0 24px 50px -4px rgba(0, 0, 0, 0.72), 
            0 0 42px rgba(34, 230, 255, 0.6),
            0 0 70px rgba(255, 63, 180, 0.4);
        }

        /* Glass Surface & Caustic Border */
        .glass-button {
          all: unset;
          cursor: pointer;
          position: relative;
          z-index: 2;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999vw;
          background: linear-gradient(
            var(--angle-1),
            rgba(255, 255, 255, 0.28) 0%,
            rgba(255, 255, 255, 0.08) 40%,
            rgba(255, 255, 255, 0.02) 60%,
            rgba(255, 255, 255, 0.18) 100%
          ),
          radial-gradient(ellipse at top left, rgba(255, 255, 255, 0.4), transparent 60%),
          rgba(255, 255, 255, 0.06);
          backdrop-filter: blur(18px) saturate(190%);
          -webkit-backdrop-filter: blur(18px) saturate(190%);
          border: var(--border-width) solid rgba(255, 255, 255, 0.25);
          box-shadow: 
            inset 0 1px 1px rgba(255, 255, 255, 0.85),
            inset 0 -1px 2px rgba(0, 0, 0, 0.35),
            0 8px 24px -4px rgba(0, 0, 0, 0.35);
          transition: all var(--anim-time) var(--anim-ease);
        }
        .glass-button:hover {
          background: linear-gradient(
            var(--angle-2),
            rgba(255, 255, 255, 0.45) 0%,
            rgba(255, 255, 255, 0.16) 40%,
            rgba(255, 255, 255, 0.05) 60%,
            rgba(255, 255, 255, 0.3) 100%
          ),
          radial-gradient(ellipse at top left, rgba(255, 255, 255, 0.55), transparent 60%),
          rgba(255, 255, 255, 0.12);
          border-color: rgba(255, 255, 255, 0.5);
          box-shadow: 
            inset 0 1px 2px rgba(255, 255, 255, 0.95),
            inset 0 -1px 2px rgba(0, 0, 0, 0.25),
            0 16px 36px -4px rgba(0, 0, 0, 0.45),
            0 0 20px rgba(34, 230, 255, 0.45);
        }
        .glass-button-text {
          position: relative;
          display: block;
          user-select: none;
          color: #ffffff;
          font-weight: 600;
          text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
        }
      `}</style>

      {/* Confetti Canvas */}
      <Confetti ref={confettiRef} className="fixed inset-0 pointer-events-none z-50 w-full h-full" manualstart={true} />

      {/* Animated Gradient Fluid Backdrop */}
      <GradientBackground />

      {/* Top Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {logo}
          <span className="font-extrabold tracking-tight text-lg sm:text-xl text-foreground font-mono">
            {brandName}
          </span>
        </div>

        {onSwitchBack && (
          <button
            type="button"
            onClick={onSwitchBack}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-card/60 backdrop-blur-md border border-border/80 hover:bg-card/90 text-foreground transition-all duration-200 cursor-pointer shadow-sm hover:shadow-cyan-500/20"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>กลับหน้าเดิม (Back)</span>
          </button>
        )}
      </header>

      {/* Center Auth Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4">
        <BlurFade delay={0.05} className="w-full max-w-md">
          <div className="relative rounded-3xl bg-card/75 dark:bg-card/60 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-6 sm:p-9 shadow-2xl shadow-cyan-500/10">
            {/* Step Header */}
            <div className="flex items-center justify-between mb-6">
              {authStep !== 'email' ? (
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Step 1 of 3</span>
              )}

              {authStep !== 'email' && (
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  {authStep === 'password' ? 'Step 2 of 3' : 'Step 3 of 3'}
                </span>
              )}
            </div>

            <div className="text-center mb-8">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mb-2">
                {authStep === 'email' && "Create an account"}
                {authStep === 'password' && "Set your password"}
                {authStep === 'confirmPassword' && "Confirm password"}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {authStep === 'email' && "Enter your email or continue with social provider"}
                {authStep === 'password' && "Must be at least 6 characters long"}
                {authStep === 'confirmPassword' && "Re-enter your password to proceed"}
              </p>
            </div>

            {/* Social Logins on Step 1 */}
            {authStep === 'email' && (
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("demo.user@natee.org");
                      setAuthStep("password");
                    }}
                    className="flex items-center justify-center gap-2 h-11 px-4 rounded-2xl bg-card hover:bg-muted/80 border border-border/80 transition-all duration-200 text-xs font-semibold text-foreground cursor-pointer shadow-xs hover:border-cyan-400/40"
                  >
                    <GoogleIcon />
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("developer@github.com");
                      setAuthStep("password");
                    }}
                    className="flex items-center justify-center gap-2 h-11 px-4 rounded-2xl bg-card hover:bg-muted/80 border border-border/80 transition-all duration-200 text-xs font-semibold text-foreground cursor-pointer shadow-xs hover:border-cyan-400/40"
                  >
                    <GitHubIcon />
                    <span>GitHub</span>
                  </button>
                </div>

                <div className="relative flex items-center justify-center my-4">
                  <div className="w-full border-t border-border/60" />
                  <span className="absolute bg-card/90 px-3 text-[10px] font-mono tracking-wider uppercase text-muted-foreground">
                    Or continue with email
                  </span>
                </div>
              </div>
            )}

            {/* Form Steps */}
            <form onSubmit={(e) => { e.preventDefault(); handleProgressStep(); }} className="space-y-4">
              {/* Email Step */}
              {authStep === 'email' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="name@example.com"
                      autoFocus
                      required
                      className="w-full h-12 pl-11 pr-4 rounded-2xl bg-background/80 border border-border focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 text-sm font-medium transition-all outline-none"
                    />
                  </div>

                  <GlassButton
                    type="button"
                    onClick={handleProgressStep}
                    disabled={!isEmailValid}
                    className="w-full mt-2"
                  >
                    <span className="flex items-center justify-center gap-2 text-sm font-bold">
                      Continue with Email
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </GlassButton>
                </div>
              )}

              {/* Password Step */}
              {authStep === 'password' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      ref={passwordInputRef}
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Enter password (min 6 characters)"
                      required
                      className="w-full h-12 pl-11 pr-11 rounded-2xl bg-background/80 border border-border focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 text-sm font-medium transition-all outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <GlassButton
                    type="button"
                    onClick={handleProgressStep}
                    disabled={!isPasswordValid}
                    className="w-full mt-2"
                  >
                    <span className="flex items-center justify-center gap-2 text-sm font-bold">
                      Next Step
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </GlassButton>
                </div>
              )}

              {/* Confirm Password Step */}
              {authStep === 'confirmPassword' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      ref={confirmPasswordInputRef}
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleFinalSubmit();
                        }
                      }}
                      placeholder="Re-enter password to confirm"
                      required
                      className="w-full h-12 pl-11 pr-11 rounded-2xl bg-background/80 border border-border focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 text-sm font-medium transition-all outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <GlassButton
                    type="submit"
                    disabled={!isConfirmPasswordValid}
                    className="w-full mt-2"
                  >
                    <span className="flex items-center justify-center gap-2 text-sm font-bold">
                      Create Account
                      <PartyPopper className="w-4 h-4 text-amber-300" />
                    </span>
                  </GlassButton>
                </div>
              )}
            </form>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-border/50 text-center">
              <p className="text-xs text-muted-foreground">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setEmail("member00101@crd.org");
                    setPassword("password123");
                    setAuthStep("password");
                  }}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </div>
          </div>
        </BlurFade>
      </main>

      {/* Bottom Footer Credits */}
      <footer className="relative z-10 w-full text-center py-4 text-[11px] text-muted-foreground">
        <span>Protected by NATEE Zero-PII Boundary · Encrypted Session</span>
      </footer>

      {/* Feedback Modal */}
      <Modal />
    </div>
  );
};
