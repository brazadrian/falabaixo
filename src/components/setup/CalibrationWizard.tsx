import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

type Step = "silence" | "normal" | "loud";

interface CalibrationResult {
  floorDb: number;
  ceilDb: number;
  warnThreshold: number;
  criticalThreshold: number;
  warning: string | null;
}

interface Progress {
  step: string;
  elapsedMs: number;
  totalMs: number;
  measuredDb: number;
}

const STEP_ORDER: Step[] = ["silence", "normal", "loud"];

const STEP_COPY: Record<Step, { title: string; instructions: string }> = {
  silence: {
    title: "Passo 1 — Silêncio",
    instructions: "Fique em silêncio. Não fale, não digite.",
  },
  normal: {
    title: "Passo 2 — Voz normal",
    instructions:
      'Fale normalmente, como se estivesse conversando de dia. Leia em voz alta: "O gato preto dormiu no sofá da sala durante toda a tarde de domingo."',
  },
  loud: {
    title: "Passo 3 — Voz alta",
    instructions: "Agora fale no volume que você acha que incomoda os outros. Não precisa gritar.",
  },
};

interface Props {
  onComplete?: (result: CalibrationResult) => void;
}

/** Wizard de 3 passos (GOAL §12), reexecutável a qualquer momento. */
export function CalibrationWizard({ onComplete }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [result, setResult] = useState<CalibrationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const step = STEP_ORDER[stepIndex];

  useEffect(() => {
    const unlisten = listen<Progress>("calibration://progress", (e) => setProgress(e.payload));
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  async function runStep() {
    setRunning(true);
    setError(null);
    try {
      await invoke("start_calibration", { step });
      await new Promise((resolve) =>
        setTimeout(resolve, step === "normal" ? 8200 : 5200),
      );
      if (stepIndex < STEP_ORDER.length - 1) {
        setStepIndex(stepIndex + 1);
      } else {
        const res = await invoke<CalibrationResult>("finish_calibration");
        setResult(res);
        onComplete?.(res);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setRunning(false);
    }
  }

  async function cancel() {
    await invoke("cancel_calibration");
    setRunning(false);
  }

  if (result) {
    return (
      <div className="rounded-lg border border-border bg-surface p-4">
        <h3 className="font-medium">Calibração concluída</h3>
        <p className="mt-2 text-sm text-muted">
          Limiar de aviso: {result.warnThreshold} · Limiar crítico: {result.criticalThreshold}
        </p>
        {result.warning && (
          <p className="mt-2 text-sm text-warn">{result.warning}</p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <h3 className="font-medium">{STEP_COPY[step].title}</h3>
      <p className="mt-1 text-sm text-muted">{STEP_COPY[step].instructions}</p>

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {running && progress && (
        <div className="mt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-bg">
            <div
              className="h-full bg-ok transition-[width]"
              style={{ width: `${Math.min(100, (progress.elapsedMs / progress.totalMs) * 100)}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-muted">{Math.round(progress.measuredDb)} dB</p>
        </div>
      )}

      <div className="mt-3 flex gap-2">
        {!running ? (
          <button
            onClick={runStep}
            className="rounded-md border border-ok px-3 py-1.5 text-sm text-ok hover:bg-ok/10"
          >
            Iniciar
          </button>
        ) : (
          <button
            onClick={cancel}
            className="rounded-md border border-danger px-3 py-1.5 text-sm text-danger hover:bg-danger/10"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
