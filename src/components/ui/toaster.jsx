import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

let listeners = [];
let toastIdCounter = 0;

export const toast = {
  success: (message, options) => addToast({ type: "success", message, ...options }),
  error: (message, options) => addToast({ type: "error", message, ...options }),
  info: (message, options) => addToast({ type: "info", message, ...options }),
};

function addToast(toastObj) {
  const id = ++toastIdCounter;
  const newToast = { id, ...toastObj };
  listeners.forEach((listener) => listener((prev) => [...prev, newToast]));
  setTimeout(() => {
    removeToast(id);
  }, 3500);
  return id;
}

function removeToast(id) {
  listeners.forEach((listener) => listener((prev) => prev.filter((t) => t.id !== id)));
}

export function Toaster() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  return (
    <div className="fixed bottom-24 md:bottom-4 right-4 left-4 sm:left-auto z-[65] flex flex-col gap-2 max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 bg-card border border-border shadow-xl rounded-2xl text-sm font-medium text-foreground"
          >
            {t.type === "error" ? (
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => removeToast(t.id)}
              className="text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
