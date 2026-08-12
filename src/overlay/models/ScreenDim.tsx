import { motion } from "framer-motion";
import type { VisualModelProps } from "../../types/config";
import { MAX_OPACITY } from "../../constants";

/** GOAL §6.3: cap de 70% de opacidade — nunca cobre a tela por completo. */
export function ScreenDim({ intensity, reducedMotion, preview }: VisualModelProps) {
  const target = Math.min(0.15 + intensity * 0.11, MAX_OPACITY);

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 bg-black"
      initial={{ opacity: preview ? target * 0.6 : 0 }}
      animate={{ opacity: target }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.8, ease: "easeInOut" }}
    />
  );
}
