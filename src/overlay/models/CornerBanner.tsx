import { motion } from "framer-motion";
import type { VisualModelProps } from "../../types/config";

interface Props extends VisualModelProps {
  corner?: "tl" | "tr" | "bl" | "br";
  text?: string;
}

const cornerClass: Record<string, string> = {
  tl: "top-4 left-4",
  tr: "top-4 right-4",
  bl: "bottom-4 left-4",
  br: "bottom-4 right-4",
};

export function CornerBanner({
  intensity,
  color,
  reducedMotion,
  preview,
  corner = "tr",
  text = "FALA BAIXO",
}: Props) {
  const size = preview ? "px-2 py-1 text-[8px]" : "px-4 py-2 text-lg";

  return (
    <motion.div
      className={`pointer-events-none ${preview ? "absolute" : "fixed"} ${cornerClass[corner]} rounded-md font-bold text-white ${size}`}
      style={{ backgroundColor: color }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 + intensity * 0.03 }}
      transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 20 }}
    >
      {text}
    </motion.div>
  );
}
