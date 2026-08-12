import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { VISUAL_MODELS } from "./models";
import type { VisualModel } from "../types/config";
import type { OverlayRenderEvent } from "../types/events";

function useReducedMotionPref(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Roteia para o modelo visual ativo, escutando overlay://render e overlay://hide. */
export function OverlayRoot() {
  const [render, setRender] = useState<OverlayRenderEvent | null>(null);
  const systemReducedMotion = useReducedMotionPref();

  useEffect(() => {
    const unlistenRender = listen<OverlayRenderEvent>("overlay://render", (event) => {
      setRender(event.payload);
    });
    const unlistenHide = listen("overlay://hide", () => {
      setRender(null);
    });
    return () => {
      unlistenRender.then((f) => f());
      unlistenHide.then((f) => f());
    };
  }, []);

  if (!render) return null;

  const Model = VISUAL_MODELS[render.model as VisualModel];
  if (!Model) return null;

  const intensity = Math.min(Math.max(Math.round(render.intensity) || 1, 1), 5) as 1 | 2 | 3 | 4 | 5;

  return (
    <Model
      intensity={intensity}
      escalation={render.escalation}
      color="#F85149"
      reducedMotion={systemReducedMotion}
    />
  );
}
