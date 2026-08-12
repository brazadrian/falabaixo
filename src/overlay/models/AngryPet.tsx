import { motion } from "framer-motion";
import type { VisualModelProps } from "../../types/config";

/** Gato SVG inline que fica mais furioso conforme o escalonamento (GOAL §6.3, #8). */
export function AngryPet({ intensity, escalation, reducedMotion, preview }: VisualModelProps) {
  const fury = Math.min(intensity + escalation, 8);
  const eyeAngle = 6 + fury * 3;
  const size = preview ? 40 : 140;

  return (
    <motion.div
      className="pointer-events-none fixed bottom-8 right-8"
      animate={reducedMotion ? {} : { y: [0, -6, 0] }}
      transition={reducedMotion ? undefined : { duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="55" r="30" fill="#2b2b33" />
        <path d="M25 35 L15 10 L38 28 Z" fill="#2b2b33" />
        <path d="M75 35 L85 10 L62 28 Z" fill="#2b2b33" />
        <line
          x1={35 - eyeAngle}
          y1={48 - eyeAngle}
          x2={35 + eyeAngle}
          y2={48 + eyeAngle}
          stroke="#F85149"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1={65 + eyeAngle}
          y1={48 - eyeAngle}
          x2={65 - eyeAngle}
          y2={48 + eyeAngle}
          stroke="#F85149"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d={`M35 68 Q50 ${68 + fury * 2} 65 68`}
          stroke="#F85149"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
}
