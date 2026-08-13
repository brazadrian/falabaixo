import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { VisualModel } from "@/core/types/config";

interface Props {
  visualModel: VisualModel;
  durationMs?: number;
}

export function TestAlertButton({ visualModel, durationMs = 3000 }: Props) {
  const [probingCount, setProbingCount] = useState<number | null>(null);

  async function testVisual() {
    try {
      await invoke("test_visual_alert", { model: visualModel, intensity: 3, durationMs });
    } catch (e) {
      console.error("falha ao testar alerta visual", e);
    }
  }

  async function testFull() {
    try {
      await invoke("test_full_alert", { durationMs });
    } catch (e) {
      console.error("falha ao testar alerta completo", e);
    }
  }

  async function probeOverGame() {
    if (probingCount !== null) return;
    try {
      setProbingCount(3);
      const timer = setInterval(() => {
        setProbingCount((c) => {
          if (c === null || c <= 1) {
            clearInterval(timer);
            setTimeout(() => setProbingCount(null), 4000);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      await invoke("probe_overlay_visibility");
    } catch (e) {
      setProbingCount(null);
      console.error("falha ao testar overlay sobre o jogo", e);
    }
  }

  return (
    <div className="flex gap-2 items-center flex-wrap">
      <button onClick={testVisual} className="btn-ghost">
        Testar visual
      </button>
      <button onClick={testFull} className="btn-ghost">
        Testar alerta completo
      </button>
      <button
        onClick={probeOverGame}
        disabled={probingCount !== null}
        className="btn-ghost disabled:opacity-60"
        title="Dá 3 segundos para você alternar para o jogo antes de exibir o alerta"
      >
        {probingCount === null
          ? "Testar sobre o jogo"
          : probingCount > 0
          ? `Mude para o jogo (${probingCount}s)...`
          : "Exibindo overlay..."}
      </button>
    </div>
  );
}
