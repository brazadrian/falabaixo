import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";
import { MAX_OPACITY } from "@/core/constants";

export function BorderPulse({ intensity, color, reducedMotion, preview }: VisualModelProps) {
  const thickness = preview ? 3 + intensity * 1.5 : 6 + intensity * 6;
  const opacity = Math.min(0.35 + intensity * 0.07, MAX_OPACITY);
  const period = reducedMotion ? 0 : Math.max(1.4 - intensity * 0.15, 0.55);
  const blurSpread = preview ? 6 : 16 + intensity * 8;

  return (
    <motion.div
      className={`pointer-events-none inset-0 ${preview ? "absolute" : "fixed"}`}
      style={{
        boxShadow: `inset 0 0 0 ${thickness}px ${color}, inset 0 0 ${blurSpread}px ${color}`,
        opacity,
      }}
      animate={
        reducedMotion
          ? { opacity }
          : {
              opacity: [opacity * 0.45, opacity, opacity * 0.45],
              scale: preview ? [1, 1.01, 1] : [1, 1.002, 1],
            }
      }
      transition={
        reducedMotion
          ? undefined
          : { duration: period, repeat: Infinity, ease: "easeInOut" }
      }
    />
  );
}

