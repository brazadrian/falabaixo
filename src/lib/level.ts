/** Conversões entre o "Nível de Voz" 0-100 mostrado na UI e o dBFS real medido
 * pelo analisador. Espelha `db_to_level` em src-tauri/src/audio/analyzer.rs —
 * se um dos dois mudar, o outro tem que mudar junto. */
export const FLOOR_DB = -60;
export const CEIL_DB = -6;

export function levelToDb(level: number): number {
  return FLOOR_DB + (level / 100) * (CEIL_DB - FLOOR_DB);
}

export function dbToLevel(db: number): number {
  return Math.min(100, Math.max(0, ((db - FLOOR_DB) / (CEIL_DB - FLOOR_DB)) * 100));
}

export function levelToSplEstimate(level: number): number {
  // Mapeia o nível 0..100 para uma estimativa aproximada de pressão sonora (dB SPL)
  // Onde 0 = ~35 dB (quarto muito silencioso) e 100 = ~90 dB (grito alto próximo ao mic)
  return Math.round(35 + (level / 100) * 55);
}

export function formatDb(level: number): string {
  const dbfs = levelToDb(level).toFixed(0);
  const spl = levelToSplEstimate(level);
  return `~${spl} dB SPL (${dbfs} dBFS)`;
}

interface Band {
  label: string;
  hint: string;
  text: string;
  bg: string;
}

/** Mesmas faixas do LevelMeter, para o slider falar a mesma língua do medidor. */
export function levelBand(level: number): Band {
  if (level < 20)
    return { label: "Silêncio", hint: "quarto vazio (~35-45 dB)", text: "text-faint", bg: "bg-faint" };
  if (level < 40)
    return { label: "Sussurro", hint: "cochicho / sussurro (~45-55 dB)", text: "text-ok", bg: "bg-ok" };
  if (level < 60)
    return { label: "Conversa normal", hint: "tom de voz normal (~55-68 dB)", text: "text-ok", bg: "bg-ok" };
  if (level < 80)
    return { label: "Voz alta", hint: "empolgado no jogo / voz alta (~68-78 dB)", text: "text-warn", bg: "bg-warn" };
  return { label: "Grito", hint: "grito / risco de incomodar (~80+ dB)", text: "text-danger", bg: "bg-danger" };
}

/** Marcas de referência desenhadas embaixo dos sliders com decibéis indicativos. */
export const LEVEL_MARKS: { level: number; label: string; spl: string }[] = [
  { level: 20, label: "Sussurro", spl: "~46 dB" },
  { level: 40, label: "Normal", spl: "~57 dB" },
  { level: 60, label: "Voz Alta", spl: "~68 dB" },
  { level: 80, label: "Grito", spl: "~79 dB" },
];

export const THRESHOLD_PRESETS = [
  {
    name: "Madrugada",
    desc: "Sensível (avisa ao falar normal)",
    warn: 50,
    critical: 68,
    spl: "~62 dB",
  },
  {
    name: "Dia a Dia",
    desc: "Equilibrado (avisa se alterar a voz)",
    warn: 65,
    critical: 82,
    spl: "~70 dB",
  },
  {
    name: "Jogos / Discord",
    desc: "Tolerante (avisa apenas se gritar)",
    warn: 75,
    critical: 90,
    spl: "~76 dB",
  },
];

