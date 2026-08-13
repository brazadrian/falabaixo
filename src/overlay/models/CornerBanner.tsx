import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";

interface Props extends VisualModelProps {
  corner?: "tl" | "tr" | "bl" | "br";
  text?: string;
}

const cornerClass: Record<string, string> = {
  tl: "top-5 left-5",
  tr: "top-5 right-5",
  bl: "bottom-5 left-5",
  br: "bottom-5 right-5",
};

export function CornerBanner({
  intensity,
  color,
  reducedMotion,
  preview,
  corner = "tr",
  text = "FALA BAIXO",
}: Props) {
  const size = preview
    ? "px-2 py-1 text-[8px] gap-1 rounded-md"
    : "px-4 py-2.5 text-sm md:text-base gap-2.5 rounded-xl shadow-2xl backdrop-blur-xl border border-white/20";

  return (
    <motion.div
      className={`pointer-events-none ${preview ? "absolute" : "fixed"} ${cornerClass[corner]} flex items-center font-bold text-white tracking-wide ${size}`}
      style={{
        background: `linear-gradient(135deg, ${color}EE 0%, ${color}CC 100%)`,
        boxShadow: preview ? undefined : `0 8px 32px -4px ${color}88, 0 0 16px ${color}66`,
      }}
      initial={{ opacity: 0, scale: 0.85, y: corner.startsWith("t") ? -12 : 12 }}
      animate={{
        opacity: 1,
        scale: 1 + intensity * 0.015,
        y: 0,
      }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 350, damping: 22 }
      }
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
      <span>{text}</span>
    </motion.div>
  );
}

