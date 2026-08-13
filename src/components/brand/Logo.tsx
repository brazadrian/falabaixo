import { motion } from "framer-motion";

interface AppIconProps {
  size?: number | "xs" | "sm" | "md" | "lg" | "xl" | "hero";
  className?: string;
  animated?: boolean;
}

const SIZE_MAP: Record<string, number> = {
  xs: 20,
  sm: 28,
  md: 36,
  lg: 48,
  xl: 64,
  hero: 88,
};

/**
 * Ícone Oficial em SVG do FalaBaixo.
 * Design premium: Squircle obsidiana com anel de luz, ondas sonoras neon e núcleo dinâmico.
 */
export function AppIcon({ size = "md", className = "", animated = false }: AppIconProps) {
  const pixelSize = typeof size === "number" ? size : SIZE_MAP[size] || 36;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    >
      <svg
        width={pixelSize}
        height={pixelSize}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full filter drop-shadow-md"
      >
        <defs>
          {/* Gradiente de fundo do squircle */}
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E2235" />
            <stop offset="50%" stopColor="#121420" />
            <stop offset="100%" stopColor="#0A0C14" />
          </linearGradient>

          {/* Borda iluminada superior */}
          <linearGradient id="borderHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.8" />
            <stop offset="40%" stopColor="#6366F1" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.05" />
          </linearGradient>

          {/* Gradiente das ondas de áudio */}
          <linearGradient id="waveGradCenter" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="50%" stopColor="#FB7185" />
            <stop offset="100%" stopColor="#FDA4AF" />
          </linearGradient>

          <linearGradient id="waveGradInner" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="50%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>

          <linearGradient id="waveGradOuter" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>

          {/* Brilho neon (Glow) */}
          <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Squircle / Base do Ícone */}
        <rect
          x="4"
          y="4"
          width="92"
          height="92"
          rx="22"
          fill="url(#bgGrad)"
          stroke="url(#borderHighlight)"
          strokeWidth="2"
        />

        {/* Anel acústico suave de fundo */}
        <circle cx="50" cy="50" r="32" stroke="#818CF8" strokeOpacity="0.12" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle cx="50" cy="50" r="23" stroke="#818CF8" strokeOpacity="0.18" strokeWidth="1" />

        {/* Grupo de Ondas Sonoras Equalizadoras */}
        <g filter="url(#neonGlow)">
          {/* Barra 1 - Esquerda Extrema */}
          <rect x="26" y="40" width="5" height="20" rx="2.5" fill="url(#waveGradOuter)" />

          {/* Barra 2 - Esquerda Média */}
          <rect x="37" y="31" width="5.5" height="38" rx="2.75" fill="url(#waveGradInner)" />

          {/* Barra 3 - Centro (Pico de Voz / Limiar) */}
          <rect x="47.25" y="22" width="6" height="56" rx="3" fill="url(#waveGradCenter)" />

          {/* Barra 4 - Direita Média */}
          <rect x="58" y="31" width="5.5" height="38" rx="2.75" fill="url(#waveGradInner)" />

          {/* Barra 5 - Direita Extrema */}
          <rect x="69" y="40" width="5" height="20" rx="2.5" fill="url(#waveGradOuter)" />
        </g>

        {/* Linha discreta de microfone / sussurro na base */}
        <path
          d="M33 72 C33 78, 67 78, 67 72"
          stroke="#818CF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
        <line x1="50" y1="77" x2="50" y2="83" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.7" />

        {/* Ponto indicador de monitoramento ativo */}
        {animated ? (
          <motion.circle
            cx="76"
            cy="24"
            r="3.5"
            fill="#4ADE80"
            animate={{ opacity: [0.6, 1, 0.6], scale: [0.9, 1.1, 0.9] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        ) : (
          <circle cx="76" cy="24" r="3.5" fill="#4ADE80" />
        )}
        <circle cx="76" cy="24" r="5" stroke="#4ADE80" strokeOpacity="0.4" strokeWidth="1" />
      </svg>
    </div>
  );
}

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl" | "hero";
  showTagline?: boolean;
  animated?: boolean;
  className?: string;
}

/**
 * Logotipo Completo do FalaBaixo com Ícone Vetorial e Tipografia Premium.
 */
export function Logo({
  size = "md",
  showTagline = false,
  animated = false,
  className = "",
}: LogoProps) {
  const textSizes: Record<string, { title: string; tag: string }> = {
    sm: { title: "text-base", tag: "text-[10px]" },
    md: { title: "text-lg", tag: "text-xs" },
    lg: { title: "text-2xl", tag: "text-sm" },
    xl: { title: "text-3xl", tag: "text-sm" },
    hero: { title: "text-4xl", tag: "text-base" },
  };

  const { title, tag } = textSizes[size] || textSizes.md;

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <AppIcon size={size} animated={animated} />
      <div className="flex flex-col">
        <div className="flex items-baseline tracking-tight">
          <span className={`${title} font-extrabold text-text tracking-tight`}>Fala</span>
          <span className={`${title} font-extrabold bg-gradient-to-r from-accent via-[#A78BFA] to-[#F43F5E] bg-clip-text text-transparent`}>
            Baixo
          </span>
        </div>
        {showTagline && (
          <span className={`${tag} font-medium text-faint tracking-normal`}>
            Seu fone não te avisa. Ele sim.
          </span>
        )}
      </div>
    </div>
  );
}
