import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { AnimatePresence, motion } from "framer-motion";
import { VISUAL_MODELS } from "./models";
import { ToastHUD, type ToastData } from "./ToastHUD";
import type { VisualModel } from "@/core/types/config";
import type { OverlayRenderEvent } from "@/core/types/events";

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

/** Roteia para o modelo visual ativo e toasts flutuantes (overlay://render, overlay://toast e overlay://hide). */
export function OverlayRoot() {
  const [render, setRender] = useState<OverlayRenderEvent | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const systemReducedMotion = useReducedMotionPref();

  useEffect(() => {
    const unlistenRender = listen<OverlayRenderEvent>("overlay://render", (event) => {
      setRender(event.payload);
    });
    const unlistenHide = listen("overlay://hide", () => {
      setRender(null);
    });
    const unlistenToast = listen<ToastData>("overlay://toast", (event) => {
      setToast(event.payload);
    });

    return () => {
      unlistenRender.then((f) => f());
      unlistenHide.then((f) => f());
      unlistenToast.then((f) => f());
    };
  }, []);

  const Model = render ? VISUAL_MODELS[render.model as VisualModel] : null;
  const intensity = render
    ? (Math.min(Math.max(Math.round(render.intensity) || 1, 1), 5) as 1 | 2 | 3 | 4 | 5)
    : 1;

  return (
    <>
      <ToastHUD toast={toast} onDone={() => setToast(null)} />
      <AnimatePresence>
        {Model && render && (
          <motion.div
            key={`alert-${render.model}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={systemReducedMotion ? { duration: 0 } : { duration: 0.25, ease: "easeOut" }}
            className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
          >
            <Model
              intensity={intensity}
              escalation={render.escalation}
              color="#F85149"
              reducedMotion={systemReducedMotion}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

