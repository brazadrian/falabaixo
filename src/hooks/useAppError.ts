import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import type { AppErrorEvent } from "../types/events";

/** Assina app://error — banner persistente para falhas (GOAL §15: "falha
 * visível, não silenciosa"). Erros não recuperáveis ficam até serem
 * descartados manualmente; recuperáveis desaparecem sozinhos. */
export function useAppError() {
  const [error, setError] = useState<AppErrorEvent | null>(null);

  useEffect(() => {
    const unlisten = listen<AppErrorEvent>("app://error", (event) => {
      setError(event.payload);
      if (event.payload.recoverable) {
        setTimeout(() => setError((current) => (current === event.payload ? null : current)), 6000);
      }
    });
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  return { error, dismiss: () => setError(null) };
}
