"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "info" | "success" | "warning" | "danger";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastApi {
  toast: (t: { title: string; description?: string; tone?: ToastTone }) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const TONE_STYLE: Record<ToastTone, { icon: typeof Info; cls: string }> = {
  info: { icon: Info, cls: "text-info" },
  success: { icon: CircleCheck, cls: "text-success" },
  warning: { icon: TriangleAlert, cls: "text-warning" },
  danger: { icon: CircleX, cls: "text-danger" },
};

let seq = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);

  const toast = useCallback<ToastApi["toast"]>(
    ({ title, description, tone = "info" }) => {
      const id = ++seq;
      setItems((xs) => [...xs.slice(-3), { id, title, description, tone }]);
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
        {items.map((t) => {
          const { icon: Icon, cls } = TONE_STYLE[t.tone];
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex animate-slide-in-right items-start gap-3 rounded-xl border border-line-strong bg-elevated/95 p-3.5 shadow-2xl shadow-black/40 backdrop-blur"
            >
              <Icon className={cn("mt-0.5 size-4 shrink-0", cls)} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{t.title}</div>
                {t.description && <div className="mt-0.5 text-xs text-muted">{t.description}</div>}
              </div>
              <button onClick={() => dismiss(t.id)} className="text-subtle hover:text-fg" aria-label="Đóng">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
