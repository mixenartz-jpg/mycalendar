"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type ShowToast = (text: string, undo?: () => void) => void;

const DURATION_MS = 5000;
const ToastContext = createContext<ShowToast>(() => {});

export const useToast = (): ShowToast => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const show = useCallback<ShowToast>((text, undo) => setToast({ id: Date.now() + Math.random(), text, undo }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-40 flex justify-center">
        {toast && (
          <div className="pointer-events-auto flex min-h-11 items-center gap-3 rounded-xl bg-ink py-2 pr-2 pl-4 text-white">
            <span className="pr-2">{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                className="min-h-8 rounded-lg bg-white/15 px-3 font-semibold transition-colors duration-150 hover:bg-white/25 focus-visible:outline-white"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
              >
                Geri al
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
