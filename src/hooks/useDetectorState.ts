import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useLiveStore } from "../store/liveStore";
import type { DetectorStateEvent } from "../types/events";

/** Assina o evento detector://state, emitido só em mudança de estado. */
export function useDetectorState() {
  const setDetectorState = useLiveStore((s) => s.setDetectorState);
  const setMonitoring = useLiveStore((s) => s.setMonitoring);

  useEffect(() => {
    const unlistenState = listen<DetectorStateEvent>("detector://state", (event) => {
      setDetectorState(event.payload.state);
    });

    const unlistenMonitoring = listen<{ monitoring: boolean }>("monitoring-changed", (event) => {
      setMonitoring(event.payload.monitoring);
    });

    return () => {
      unlistenState.then((f) => f());
      unlistenMonitoring.then((f) => f());
    };
  }, [setDetectorState, setMonitoring]);
}
