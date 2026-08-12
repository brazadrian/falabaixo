import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useLiveStore } from "../store/liveStore";
import type { DetectorStateEvent } from "../types/events";

/** Assina o evento detector://state, emitido só em mudança de estado. */
export function useDetectorState() {
  const setDetectorState = useLiveStore((s) => s.setDetectorState);

  useEffect(() => {
    const unlisten = listen<DetectorStateEvent>("detector://state", (event) => {
      setDetectorState(event.payload.state);
    });

    return () => {
      unlisten.then((f) => f());
    };
  }, [setDetectorState]);
}
