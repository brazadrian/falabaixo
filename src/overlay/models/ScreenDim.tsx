import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";
import { MAX_OPACITY } from "@/core/constants";

/** GOAL §6.3: cap de 70% de opacidade — nunca cobre a tela por completo. */
export function ScreenDim({ intensity, reducedMotion, preview }: VisualModelProps) {
  const target = Math.min(0.22 + intensity * 0.1, MAX_OPACITY);

  return (
    <motion.div
      className={`pointer-events-none inset-0 bg-black/90 ${preview ? "absolute" : "fixed"}`}
      initial={{ opacity: preview ? target * 0.6 : 0 }}
      animate={{ opacity: target }}
      exit={{ opacity: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.6, ease: "easeInOut" }}
    />
  );
}

