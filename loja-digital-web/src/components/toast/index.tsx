"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export type ToastTone = "neutral" | "success" | "warning" | "danger" | "info";
export type ToastInput = { title: string; description?: string; tone?: ToastTone };
type ToastItem = ToastInput & { id: number; leaving?: boolean };

const AUTO_DISMISS_MS = 5000;
const EXIT_MS = 120; // casa com --duration-fast (animate-fade-out)
// Erros/avisos ficam ate o usuario fechar: sumir sozinho em 5s nao da tempo de ler/agir.
const PERSISTENT_TONES: ToastTone[] = ["danger", "warning"];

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
  const [mounted, setMounted] = useState(false);
  const nextId = useRef(0);
  const timeouts = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => setMounted(true), []);

  const dismiss = useCallback((id: number) => {
    const pending = timeouts.current.get(id);
    if (pending) clearTimeout(pending);
    setItems((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    timeouts.current.set(
      id,
      setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id));
        timeouts.current.delete(id);
      }, EXIT_MS),
    );
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextId.current++;
      setItems((prev) => [...prev, { ...input, id }]);
      if (!PERSISTENT_TONES.includes(input.tone ?? "neutral")) {
        timeouts.current.set(
          id,
          setTimeout(() => dismiss(id), AUTO_DISMISS_MS),
        );
      }
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timeouts.current;
    return () => {
      map.forEach(clearTimeout);
      map.clear();
    };
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  const region = (
    <div
      role="region"
      aria-live="polite"
      aria-label="Notificacoes"
      className="fixed top-4 right-4 z-(--z-toast) flex w-80 max-w-[calc(100%-2rem)] flex-col gap-2"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className={cn(
            "flex items-start gap-2 rounded-md border-l-4 bg-surface p-3 shadow-md",
            toneClass[t.tone ?? "neutral"],
            t.leaving ? "animate-fade-out" : "animate-fade-in",
          )}
        >
          <div className="flex-1">
            <p className="text-sm font-semibold text-text">{t.title}</p>
            {t.description && <p className="text-sm text-text-muted">{t.description}</p>}
          </div>
          {PERSISTENT_TONES.includes(t.tone ?? "neutral") && (
            <button
              type="button"
              aria-label="Fechar notificação"
              onClick={() => dismiss(t.id)}
              className="shrink-0 rounded-md p-1 text-text-muted hover:bg-surface-muted"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Portal: um ancestral com animate-enter pode virar containing block e prender o fixed. */}
      {mounted && createPortal(region, document.body)}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de <ToastProvider>");
  return ctx;
}
