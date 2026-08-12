import { motion } from "framer-motion";
import type { VisualModelProps } from "../../types/config";

interface Props extends VisualModelProps {
  text?: string;
}

export function GiantText({ intensity, color, reducedMotion, preview, text = "FALA BAIXO" }: Props) {
  const opacity = Math.min(0.3 + intensity * 0.08, 0.7);

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 flex items-center justify-center"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity, scale: 1 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.5, ease: "easeOut" }}
    >
      <span
        className={`font-black uppercase tracking-wide ${preview ? "text-[10px]" : "text-[10vw]"}`}
        style={{ color }}
      >
        {text}
      </span>
    </motion.div>
  );
}
