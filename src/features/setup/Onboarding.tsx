import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { PermissionCard } from "./PermissionCard";
import { CalibrationWizard } from "./CalibrationWizard";
import { MicrophonePicker } from "@/features/audio/MicrophonePicker";
import { usePermissions } from "@/core/hooks/usePermissions";
import { useConfigStore } from "@/core/store/configStore";
import { Logo } from "@/core/brand/Logo";

type Screen = "welcome" | "privacy" | "permission" | "calibration" | "preferences";

const ORDER: Screen[] = ["welcome", "privacy", "permission", "calibration", "preferences"];

interface Props {
  onFinish: () => void;
}

/** Onboarding de 5 telas (GOAL §13.3). Pular é permitido em todas exceto Permissão. */
export function Onboarding({ onFinish }: Props) {
  const [index, setIndex] = useState(0);
  const [startError, setStartError] = useState<string | null>(null);
  const permissions = usePermissions(true);
  const { status } = permissions;
  const patch = useConfigStore((s) => s.patch);
  const screen = ORDER[index];

  function next() {
    if (index < ORDER.length - 1) {
      setIndex(index + 1);
    } else {
      finish();
    }
  }

  function finish() {
    patch({ onboardingCompleted: true });
    onFinish();
  }

  async function finishAndStart() {
    patch({ onboardingCompleted: true, startup: { startMonitoring: true } });
    try {
      await invoke("start_monitoring");
    } catch (e) {
      // Sem isso o onboarding terminava "com sucesso" mesmo quando o
      // microfone não abria, e o app caía na tela principal mudo.
      console.error("falha ao iniciar monitoramento no onboarding", e);
      setStartError(String(e));
      return;
    }
    onFinish();
  }

  const canSkip = screen !== "permission";
  const permissionGranted = status === "granted";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="card w-full max-w-lg p-7">
        {screen === "welcome" && (
          <div className="flex flex-col items-center text-center gap-4 py-3">
            <Logo size="hero" showTagline={true} />
            <p className="mt-1 text-sm text-muted max-w-sm">
              Um app leve que escuta seu microfone localmente e te avisa com alertas visuais e
              sonoros quando você estiver falando alto demais para quem dorme por perto.
            </p>
          </div>
        )}

        {screen === "privacy" && (
          <>
            <h2 className="text-xl font-semibold tracking-tight">Privacidade</h2>
            <p className="mt-2 text-sm text-muted">
              Nada é gravado. Nada sai do seu computador. Sem conta, sem internet. O áudio existe
              só em memória, por milissegundos, o tempo de calcular o volume.
            </p>
          </>
        )}

        {screen === "permission" && (
          <>
            <h2 className="mb-4 text-xl font-semibold tracking-tight">Permissão</h2>
            <PermissionCard permissions={permissions} />
            {/* Escolher o mic certo aqui evita calibrar pelo dispositivo errado
                no passo seguinte. */}
            <div className="mt-4">
              <MicrophonePicker />
            </div>
          </>
        )}

        {screen === "calibration" && (
          <>
            <h2 className="mb-4 text-xl font-semibold tracking-tight">Calibração</h2>
            <CalibrationWizard />
          </>
        )}

        {screen === "preferences" && (
          <>
            <h2 className="text-xl font-semibold tracking-tight">Preferências rápidas</h2>
            <p className="mt-2 text-sm text-muted">
              Intensidade padrão: Firme (3). Modo madrugada ligado (00:00–07:00). Você pode ajustar
              tudo isso depois na tela principal.
            </p>
          </>
        )}

        {startError && (
          <p className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
            Não consegui abrir o microfone: {startError}. Volte ao passo de permissão, confira o
            dispositivo escolhido e tente de novo.
          </p>
        )}

        <div className="mt-7 flex items-center justify-center gap-1.5" aria-hidden>
          {ORDER.map((s, i) => (
            <span
              key={s}
              className={`h-1 rounded-full transition-all ${
                i === index ? "w-6 bg-accent" : i < index ? "w-1.5 bg-accent/40" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between">
          {canSkip ? (
            <button onClick={finish} className="text-sm text-faint hover:text-text">
              Pular
            </button>
          ) : (
            <span />
          )}

          {screen === "preferences" ? (
            <button
              onClick={finishAndStart}
              className="btn-primary px-4"
            >
              Começar a monitorar
            </button>
          ) : (
            <button
              onClick={next}
              disabled={screen === "permission" && !permissionGranted}
              className="btn-ghost px-4"
            >
              Continuar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
