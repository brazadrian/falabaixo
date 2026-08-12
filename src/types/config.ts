export type VisualModel =
  | "border_pulse"
  | "screen_flash"
  | "corner_banner"
  | "vignette"
  | "screen_dim"
  | "shake_frame"
  | "giant_text"
  | "angry_pet";

export type SoundModel =
  | "soft_chime"
  | "beep"
  | "double_beep"
  | "siren"
  | "static_burst"
  | "voice_ptbr"
  | "heartbeat"
  | "custom";

export interface VisualModelProps {
  intensity: 1 | 2 | 3 | 4 | 5;
  escalation: number;
  color: string;
  reducedMotion: boolean;
  /** true = renderização em miniatura (grid de escolha), não o overlay real. */
  preview?: boolean;
}
