import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useLiveStore } from "../store/liveStore";
import type { AudioLevelEvent } from "../types/events";

/** Assina o evento audio://level (20 Hz) emitido pelo worker Rust. */
export function useAudioLevel() {
  const setLevel = useLiveStore((s) => s.setLevel);

  useEffect(() => {
    const unlisten = listen<AudioLevelEvent>("audio://level", (event) => {
      const { level, peak, db, noiseFloor, isVoice } = event.payload;
      setLevel(level, peak, db, noiseFloor, isVoice);
    });

    return () => {
      unlisten.then((f) => f());
    };
  }, [setLevel]);
}
