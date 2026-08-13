import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";
import { MAX_OPACITY } from "@/core/constants";

export function Vignette({ intensity, color, reducedMotion, preview }: VisualModelProps) {
  const opacity = Math.min(0.28 + intensity * 0.08, MAX_OPACITY);
  const radius = preview ? "25%" : "40%";

  return (
    <motion.div
      className={`pointer-events-none inset-0 ${preview ? "absolute" : "fixed"}`}
      style={{
        background: `radial-gradient(ellipse at center, transparent ${radius}, ${color} 140%)`,
        opacity,
      }}
      animate={
        reducedMotion
          ? { opacity }
          : {
              opacity: [opacity * 0.65, opacity, opacity * 0.65],
            }
      }
      transition={
        reducedMotion
          ? undefined
          : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
      }
    />
  );
}

