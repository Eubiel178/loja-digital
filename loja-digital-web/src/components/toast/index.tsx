"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ToastTone = "neutral" | "success" | "warning" | "danger" | "info";
export type ToastInput = { title: string; description?: string; tone?: ToastTone };
type ToastItem = ToastInput & { id: number };

const AUTO_DISMISS_MS = 5000;
const ToastContext = createContext<{ toast: (input: ToastInput) => void } | null>(null);

const toneClass: Record<ToastTone, string> = {
  neutral: "border-border",
  success: "border-success",
  warning: "border-warning",
  danger: "border-danger",
  info: "border-info",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const toast = useCallback((input: ToastInput) => {
    const id = nextId.current++;
    setItems((prev) => [...prev, { ...input, id }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), AUTO_DISMISS_MS);
  }, []);
  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-live="polite"
        aria-label="Notificacoes"
        className="fixed right-4 bottom-4 z-(--z-toast) flex w-80 max-w-[calc(100%-2rem)] flex-col gap-2"
      >
        {items.map((t) => (
          <div key={t.id} className={cn("rounded-md border-l-4 bg-surface p-3 shadow-md", toneClass[t.tone ?? "neutral"])}>
            <p className="text-sm font-semibold text-text">{t.title}</p>
            {t.description && <p className="text-sm text-text-muted">{t.description}</p>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de <ToastProvider>");
  return ctx;
}
