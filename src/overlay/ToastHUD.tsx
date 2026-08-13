import { useEffect, useState } from "react";
import { Mic, Pause, Moon, Octagon, Sparkles } from "lucide-react";

export interface ToastData {
  title: string;
  subtitle?: string;
  icon?: string;
  durationMs?: number;
}

interface Props {
  toast: ToastData | null;
  onDone: () => void;
}

export function ToastHUD({ toast, onDone }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) {
      setVisible(false);
      return;
    }

    const enterTimer = setTimeout(() => setVisible(true), 10);
    const duration = toast.durationMs ?? 2200;

    const hideTimer = setTimeout(() => {
      setVisible(false);
    }, duration);

    const doneTimer = setTimeout(() => {
      onDone();
    }, duration + 350);

    return () => {
      clearTimeout(enterTimer);
      clearTimeout(hideTimer);
      clearTimeout(doneTimer);
    };
  }, [toast, onDone]);

  if (!toast) return null;

  function renderIconBadge() {
    switch (toast?.icon) {
      case "mic":
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.3)]">
            <Mic size={15} />
          </span>
        );
      case "pause":
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.3)]">
            <Pause size={15} />
          </span>
        );
      case "snooze":
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40 shadow-[0_0_12px_rgba(99,102,241,0.3)]">
            <Moon size={15} />
          </span>
        );
      case "stop":
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.3)]">
            <Octagon size={15} />
          </span>
        );
      default:
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40 shadow-[0_0_12px_rgba(14,165,233,0.3)]">
            <Sparkles size={15} />
          </span>
        );
    }
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-7 z-50 flex justify-center px-4 select-none">
      <div
        style={{
          background: "linear-gradient(180deg, rgba(22, 25, 33, 0.96) 0%, rgba(12, 14, 18, 0.98) 100%)",
          boxShadow:
            "0 20px 48px -8px rgba(0, 0, 0, 0.9), 0 6px 16px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.18)",
        }}
        className={`flex items-center gap-3.5 rounded-full border border-white/15 px-4 py-2.5 backdrop-blur-2xl transition-all duration-300 ease-out ${
          visible
            ? "translate-y-0 opacity-100 scale-100"
            : "-translate-y-6 opacity-0 scale-90"
        }`}
      >
        {renderIconBadge()}
        <div className="flex flex-col pr-1.5 text-left">
          <span className="text-[13px] font-semibold text-white tracking-tight leading-tight">
            {toast.title}
          </span>
          {toast.subtitle && (
            <span className="mt-0.5 text-[11px] font-medium text-white/70 leading-tight">
              {toast.subtitle}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
