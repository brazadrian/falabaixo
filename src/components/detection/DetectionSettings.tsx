import { useConfigStore } from "../../store/configStore";

/** Ajustes de detecção do perfil ativo (GOAL §13.1): limiares de aviso/crítico
 * sempre visíveis; o resto atrás de um `<details>` (power user). */
export function DetectionSettings() {
  const config = useConfigStore((s) => s.config);
  const patchActiveProfile = useConfigStore((s) => s.patchActiveProfile);
  const profile = config?.profiles.find((p) => p.id === config.activeProfileId);
  if (!profile) return null;
  const d = profile.detection;

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="flex justify-between">
          <span>Aviso em</span>
          <span className="tabular-nums text-muted">{d.warnThreshold}</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={d.warnThreshold}
          onChange={(e) =>
            patchActiveProfile({ detection: { warnThreshold: Number(e.target.value) } })
          }
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="flex justify-between">
          <span>Crítico em</span>
          <span className="tabular-nums text-muted">{d.criticalThreshold}</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={d.criticalThreshold}
          onChange={(e) =>
            patchActiveProfile({ detection: { criticalThreshold: Number(e.target.value) } })
          }
        />
      </label>

      <details>
        <summary className="cursor-pointer text-sm text-muted">Ajustes avançados</summary>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span>Janela de sustentação (ms)</span>
            <input
              type="number"
              min={500}
              max={8000}
              value={d.sustainWindowMs}
              onChange={(e) =>
                patchActiveProfile({ detection: { sustainWindowMs: Number(e.target.value) } })
              }
              className="rounded border border-border bg-bg px-2 py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Ocupação mínima</span>
            <input
              type="number"
              min={0.1}
              max={1}
              step={0.05}
              value={d.occupancyRatio}
              onChange={(e) =>
                patchActiveProfile({ detection: { occupancyRatio: Number(e.target.value) } })
              }
              className="rounded border border-border bg-bg px-2 py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Histerese</span>
            <input
              type="number"
              min={0}
              max={50}
              value={d.hysteresis}
              onChange={(e) => patchActiveProfile({ detection: { hysteresis: Number(e.target.value) } })}
              className="rounded border border-border bg-bg px-2 py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Gate de voz (dB acima do piso)</span>
            <input
              type="number"
              value={d.voiceGateOffsetDb}
              onChange={(e) =>
                patchActiveProfile({ detection: { voiceGateOffsetDb: Number(e.target.value) } })
              }
              className="rounded border border-border bg-bg px-2 py-1"
            />
          </label>
        </div>
      </details>
    </div>
  );
}
