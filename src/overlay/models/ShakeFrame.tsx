import { motion } from "framer-motion";
import type { VisualModelProps } from "../../types/config";

export function ShakeFrame({ intensity, color, reducedMotion, preview }: VisualModelProps) {
  const amplitude = reducedMotion ? 0 : Math.min(2 + intensity * 1.5, 12);
  const thickness = preview ? 3 : 6 + intensity;

  return (
    <motion.div
      className="pointer-events-none fixed inset-0"
      style={{ boxShadow: `inset 0 0 0 ${thickness}px ${color}` }}
      animate={
        reducedMotion
          ? {}
          : { x: [0, -amplitude, amplitude, -amplitude, 0], y: [0, amplitude, -amplitude, 0, 0] }
      }
      transition={reducedMotion ? undefined : { duration: 0.4, repeat: Infinity, ease: "linear" }}
    />
  );
}
