import { motion } from "framer-motion";
import type { VisualModelProps } from "../../types/config";
import { MAX_OPACITY } from "../../constants";

export function BorderPulse({ intensity, color, reducedMotion, preview }: VisualModelProps) {
  const thickness = preview ? 4 + intensity * 2 : 4 + intensity * 8;
  const opacity = Math.min(0.25 + intensity * 0.08, MAX_OPACITY);
  const period = reducedMotion ? 0 : Math.max(1.6 - intensity * 0.15, 0.6);

  return (
    <motion.div
      className="pointer-events-none fixed inset-0"
      style={{
        boxShadow: `inset 0 0 0 ${thickness}px ${color}`,
        opacity,
      }}
      animate={reducedMotion ? {} : { opacity: [opacity * 0.6, opacity, opacity * 0.6] }}
      transition={reducedMotion ? undefined : { duration: period, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
