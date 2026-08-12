import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { PermissionCard } from "./PermissionCard";
import { CalibrationWizard } from "./CalibrationWizard";
import { usePermissions } from "../../hooks/usePermissions";
import { useConfigStore } from "../../store/configStore";

type Screen = "welcome" | "privacy" | "permission" | "calibration" | "preferences";

const ORDER: Screen[] = ["welcome", "privacy", "permission", "calibration", "preferences"];

interface Props {
  onFinish: () => void;
}

/** Onboarding de 5 telas (GOAL §13.3). Pular é permitido em todas exceto Permissão. */
export function Onboarding({ onFinish }: Props) {
  const [index, setIndex] = useState(0);
  const { status } = usePermissions();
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
      console.error("falha ao iniciar monitoramento no onboarding", e);
    }
    onFinish();
  }

  const canSkip = screen !== "permission";
  const permissionGranted = status === "granted";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-6">
        {screen === "welcome" && (
          <>
            <h2 className="text-xl font-semibold">FalaBaixo</h2>
            <p className="mt-2 text-sm text-muted">
              Um app leve que escuta seu microfone localmente e te avisa — com um alerta visual e
              sonoro — quando você está falando alto demais para quem dorme por perto.
            </p>
          </>
        )}

        {screen === "privacy" && (
          <>
            <h2 className="text-xl font-semibold">Privacidade</h2>
            <p className="mt-2 text-sm text-muted">
              Nada é gravado. Nada sai do seu computador. Sem conta, sem internet. O áudio existe
              só em memória, por milissegundos, o tempo de calcular o volume.
            </p>
          </>
        )}

        {screen === "permission" && (
          <>
            <h2 className="mb-3 text-xl font-semibold">Permissão</h2>
            <PermissionCard />
          </>
        )}

        {screen === "calibration" && (
          <>
            <h2 className="mb-3 text-xl font-semibold">Calibração</h2>
            <CalibrationWizard />
          </>
        )}

        {screen === "preferences" && (
          <>
            <h2 className="text-xl font-semibold">Preferências rápidas</h2>
            <p className="mt-2 text-sm text-muted">
              Intensidade padrão: Firme (3). Modo madrugada ligado (00:00–07:00). Você pode ajustar
              tudo isso depois na tela principal.
            </p>
          </>
        )}

        <div className="mt-6 flex justify-between">
          {canSkip ? (
            <button onClick={finish} className="text-sm text-muted hover:text-text">
              Pular
            </button>
          ) : (
            <span />
          )}

          {screen === "preferences" ? (
            <button
              onClick={finishAndStart}
              className="rounded-md border border-ok px-4 py-1.5 text-sm text-ok hover:bg-ok/10"
            >
              Começar a monitorar
            </button>
          ) : (
            <button
              onClick={next}
              disabled={screen === "permission" && !permissionGranted}
              className="rounded-md border border-border px-4 py-1.5 text-sm hover:border-muted disabled:opacity-40"
            >
              Continuar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
