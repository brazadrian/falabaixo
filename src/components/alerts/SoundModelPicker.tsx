import { invoke } from "@tauri-apps/api/core";
import type { SoundModel } from "../../types/config";

const LABELS: Record<SoundModel, string> = {
  soft_chime: "Sino suave",
  beep: "Bip",
  double_beep: "Bip duplo",
  siren: "Sirene",
  static_burst: "Estouro de ruído",
  voice_ptbr: "Voz (fala baixo)",
  heartbeat: "Batida cardíaca",
  custom: "Arquivo customizado",
};

interface Props {
  value: SoundModel;
  volume: number;
  onChange: (model: SoundModel) => void;
}

export function SoundModelPicker({ value, volume, onChange }: Props) {
  async function play(model: SoundModel) {
    try {
      await invoke("test_sound_alert", { model, volume });
    } catch (e) {
      console.error("falha ao testar som", e);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      {(Object.keys(LABELS) as SoundModel[]).map((model) => (
        <label key={model} className="flex items-center gap-2 text-sm">
          <input type="radio" name="sound-model" checked={model === value} onChange={() => onChange(model)} />
          <span className="flex-1">{LABELS[model]}</span>
          <button
            onClick={() => play(model)}
            className="rounded border border-border px-2 py-0.5 text-xs hover:border-muted"
          >
            ▶
          </button>
        </label>
      ))}
    </div>
  );
}
