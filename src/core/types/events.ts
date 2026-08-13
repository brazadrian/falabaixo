export interface AudioLevelEvent {
  level: number;
  peak: number;
  db: number;
  noiseFloor: number;
  isVoice: boolean;
}

export type DetectorState =
  | "idle"
  | "warning"
  | "critical"
  | "cooldown"
  | "paused"
  | "error";

export interface DetectorStateEvent {
  state: DetectorState;
  escalation: number;
  since: number;
}

export interface OverlayRenderEvent {
  intensity: number;
  escalation: number;
  level: number;
  model: string;
}

export interface AppErrorEvent {
  code: string;
  message: string;
  recoverable: boolean;
}
