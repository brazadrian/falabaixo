import { create } from "zustand";
import type { DetectorState } from "../types/events";

interface LiveState {
  monitoring: boolean;
  level: number;
  peak: number;
  db: number;
  noiseFloor: number;
  isVoice: boolean;
  detectorState: DetectorState;
  setMonitoring: (monitoring: boolean) => void;
  setLevel: (level: number, peak: number, db: number, noiseFloor: number, isVoice: boolean) => void;
  setDetectorState: (state: DetectorState) => void;
}

export const useLiveStore = create<LiveState>((set) => ({
  monitoring: false,
  level: 0,
  peak: 0,
  db: -60,
  noiseFloor: -60,
  isVoice: false,
  detectorState: "idle",
  setMonitoring: (monitoring) => set({ monitoring }),
  setLevel: (level, peak, db, noiseFloor, isVoice) => set({ level, peak, db, noiseFloor, isVoice }),
  setDetectorState: (detectorState) => set({ detectorState }),
}));
