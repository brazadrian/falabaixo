import { motion } from "framer-motion";
import type { VisualModelProps } from "@/core/types/config";

/** Gato SVG inline que fica mais furioso conforme o escalonamento (GOAL §6.3, #8). */
export function AngryPet({ intensity, escalation, reducedMotion, preview, color = "#F85149" }: VisualModelProps) {
  const fury = Math.min(intensity + escalation, 8);
  const eyeAngle = 6 + fury * 3.2;
  const size = preview ? 44 : 150;

  return (
    <motion.div
      className={`pointer-events-none ${preview ? "bottom-1 right-1 absolute" : "bottom-10 right-10 fixed"} z-50 filter drop-shadow-2xl`}
      initial={{ scale: 0.8, opacity: 0, y: 20 }}
      animate={
        reducedMotion
          ? { scale: 1, opacity: 1, y: 0 }
          : {
              scale: 1,
              opacity: 1,
              y: [0, -8, 0],
              rotate: [0, -2, 2, 0],
            }
      }
      exit={{ scale: 0.8, opacity: 0, y: 20 }}
      transition={
        reducedMotion
          ? { duration: 0.2 }
          : {
              duration: Math.max(0.7 - fury * 0.05, 0.35),
              repeat: Infinity,
              ease: "easeInOut",
            }
      }
    >
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        {/* Sombra suave */}
        <ellipse cx="50" cy="88" rx="28" ry="6" fill="rgba(0,0,0,0.4)" />
        {/* Corpo/Cabeça */}
        <circle cx="50" cy="54" r="30" fill="#1e1f24" stroke="#2e313a" strokeWidth="2" />
        {/* Orelhas */}
        <path d="M25 35 L14 10 L38 27 Z" fill="#1e1f24" stroke="#2e313a" strokeWidth="2" />
        <path d="M22 30 L16 14 L34 26 Z" fill="#3a3e48" />
        <path d="M75 35 L86 10 L62 27 Z" fill="#1e1f24" stroke="#2e313a" strokeWidth="2" />
        <path d="M78 30 L84 14 L66 26 Z" fill="#3a3e48" />
        {/* Olhos furiosos com brilho */}
        <line
          x1={34 - eyeAngle}
          y1={47 - eyeAngle}
          x2={34 + eyeAngle}
          y2={47 + eyeAngle}
          stroke={color}
          strokeWidth={preview ? 3 : 4.5}
          strokeLinecap="round"
        />
        <line
          x1={66 + eyeAngle}
          y1={47 - eyeAngle}
          x2={66 - eyeAngle}
          y2={47 + eyeAngle}
          stroke={color}
          strokeWidth={preview ? 3 : 4.5}
          strokeLinecap="round"
        />
        {/* Focinho e bigodes */}
        <circle cx="50" cy="57" r="2.5" fill="#5A6070" />
        <line x1="26" y1="58" x2="16" y2="56" stroke="#5A6070" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="26" y1="62" x2="17" y2="63" stroke="#5A6070" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="74" y1="58" x2="84" y2="56" stroke="#5A6070" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="74" y1="62" x2="83" y2="63" stroke="#5A6070" strokeWidth="1.5" strokeLinecap="round" />
        {/* Boca brava */}
        <path
          d={`M36 67 Q50 ${67 + fury * 2.2} 64 67`}
          stroke={color}
          strokeWidth={preview ? 2 : 3.5}
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
}

