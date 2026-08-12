import { invoke } from "@tauri-apps/api/core";
import type { VisualModel } from "../../types/config";

interface Props {
  visualModel: VisualModel;
  durationMs?: number;
}

export function TestAlertButton({ visualModel, durationMs = 3000 }: Props) {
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
    try {
      await invoke("probe_overlay_visibility");
    } catch (e) {
      console.error("falha ao testar overlay sobre o jogo", e);
    }
  }

  return (
    <div className="flex gap-2">
      <button onClick={testVisual} className="rounded-md border border-border px-3 py-1.5 text-sm hover:border-muted">
        Testar visual
      </button>
      <button onClick={testFull} className="rounded-md border border-border px-3 py-1.5 text-sm hover:border-muted">
        Testar alerta completo
      </button>
      <button onClick={probeOverGame} className="rounded-md border border-border px-3 py-1.5 text-sm hover:border-muted">
        Testar sobre o jogo
      </button>
    </div>
  );
}
