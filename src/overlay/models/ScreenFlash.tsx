import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";
import { MAX_FLASH_HZ, MAX_OPACITY } from "@/core/constants";

/** GOAL §6.4: nunca opaco 100%, nunca pisca acima de 3Hz (proteção fotossensível). */
export function ScreenFlash({ intensity, color, reducedMotion, preview }: VisualModelProps) {
  const peakOpacity = Math.min(0.18 + intensity * 0.06, MAX_OPACITY);
  const hz = reducedMotion ? 0 : Math.min(1 + intensity * 0.3, MAX_FLASH_HZ);
  const duration = hz > 0 ? 1 / hz : 0;

  return (
    <motion.div
      className={`pointer-events-none inset-0 ${preview ? "absolute" : "fixed"}`}
      style={{
        background: `radial-gradient(ellipse at center, ${color}33 0%, ${color} 100%)`,
        opacity: preview ? peakOpacity * 0.6 : 0,
      }}
      animate={
        reducedMotion
          ? { opacity: peakOpacity * 0.5 }
          : { opacity: [0, peakOpacity, 0] }
      }
      transition={
        reducedMotion
          ? undefined
          : { duration, repeat: Infinity, ease: "easeInOut" }
      }
    />
  );
}

