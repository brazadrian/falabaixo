import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";

interface Props extends VisualModelProps {
  text?: string;
}

export function GiantText({ intensity, color, reducedMotion, preview, text = "FALA BAIXO" }: Props) {
  const opacity = Math.min(0.35 + intensity * 0.08, 0.75);

  return (
    <motion.div
      className={`pointer-events-none inset-0 flex items-center justify-center ${preview ? "absolute" : "fixed"}`}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{
        opacity,
        scale: reducedMotion ? 1 : [1, 1.03, 1],
      }}
      transition={
        reducedMotion
          ? { duration: 0.2 }
          : {
              opacity: { duration: 0.3, ease: "easeOut" },
              scale: { duration: 1.2, repeat: Infinity, ease: "easeInOut" },
            }
      }
    >
      <span
        className={`font-black uppercase tracking-wider drop-shadow-2xl ${preview ? "text-[11px]" : "text-[12vw]"}`}
        style={{
          color,
          textShadow: preview ? undefined : `0 0 40px ${color}, 0 0 80px ${color}88`,
        }}
      >
        {text}
      </span>
    </motion.div>
  );
}

