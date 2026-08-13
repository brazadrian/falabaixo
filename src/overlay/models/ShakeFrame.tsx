import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";

export function ShakeFrame({ intensity, color, reducedMotion, preview }: VisualModelProps) {
  const amplitude = reducedMotion ? 0 : Math.min(3 + intensity * 1.8, 14);
  const thickness = preview ? 3 : 8 + intensity * 2;

  return (
    <motion.div
      className={`pointer-events-none inset-0 ${preview ? "absolute" : "fixed"}`}
      style={{
        boxShadow: `inset 0 0 0 ${thickness}px ${color}, inset 0 0 24px ${color}88`,
      }}
      animate={
        reducedMotion
          ? {}
          : {
              x: [0, -amplitude, amplitude * 0.8, -amplitude * 0.8, amplitude * 0.4, 0],
              y: [0, amplitude * 0.6, -amplitude * 0.6, amplitude * 0.3, 0],
            }
      }
      transition={
        reducedMotion
          ? undefined
          : { duration: 0.35, repeat: Infinity, ease: "linear" }
      }
    />
  );
}

