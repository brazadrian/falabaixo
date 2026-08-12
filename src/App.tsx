import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { LevelMeter } from "./components/meter/LevelMeter";
import { useConfigStore } from "./store/configStore";
import { VisualModelPicker } from "./components/alerts/VisualModelPicker";
import { SoundModelPicker } from "./components/alerts/SoundModelPicker";
import { TestAlertButton } from "./components/alerts/TestAlertButton";
import { Onboarding } from "./components/setup/Onboarding";
import { PermissionCard } from "./components/setup/PermissionCard";
import { useAudioLevel } from "./hooks/useAudioLevel";
import { useDetectorState } from "./hooks/useDetectorState";
import { useLiveStore } from "./store/liveStore";
import { getDictionary } from "./i18n";
import type { SoundModel, VisualModel } from "./types/config";

function App() {
  useAudioLevel();
  useDetectorState();
  const loadConfig = useConfigStore((s) => s.load);
  const saveIndicator = useConfigStore((s) => s.saveIndicator);
  const config = useConfigStore((s) => s.config);
  const loaded = useConfigStore((s) => s.loaded);
  useEffect(() => {
    loadConfig();
  }, [loadConfig]);
  const monitoring = useLiveStore((s) => s.monitoring);
  const setMonitoring = useLiveStore((s) => s.setMonitoring);
  const [error, setError] = useState<string | null>(null);
  const [visualModel, setVisualModel] = useState<VisualModel>("border_pulse");
  const [soundModel, setSoundModel] = useState<SoundModel>("double_beep");
  const [onboardingDone, setOnboardingDone] = useState(false);
  const t = getDictionary("pt-BR");

  async function toggleMonitoring() {
    try {
      if (monitoring) {
        await invoke("stop_monitoring");
        setMonitoring(false);
      } else {
        await invoke("start_monitoring");
        setMonitoring(true);
      }
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }

  if (loaded && config && !config.onboardingCompleted && !onboardingDone) {
    return <Onboarding onFinish={() => setOnboardingDone(true)} />;
  }

  return (
    <div className="flex min-h-screen flex-col gap-4 p-6">
      <header className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h1 className="text-lg font-semibold">{t.appName}</h1>
          <p className="text-xs text-muted">{t.tagline}</p>
        </div>
        <div className="flex items-center gap-2">
          {saveIndicator === "saving" && <span className="text-xs text-muted">salvando…</span>}
          {saveIndicator === "saved" && <span className="text-xs text-ok">salvo</span>}
          <button
            onClick={toggleMonitoring}
            className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm hover:border-muted"
          >
            {monitoring ? t.status.pause : t.status.resume}
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-md border border-danger bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </div>
      )}

      <LevelMeter />

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="mb-3 text-sm text-muted">AVISO VISUAL</h2>
        <VisualModelPicker value={visualModel} onChange={setVisualModel} />
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="mb-3 text-sm text-muted">AVISO SONORO</h2>
        <SoundModelPicker value={soundModel} volume={50} onChange={setSoundModel} />
      </section>

      <TestAlertButton visualModel={visualModel} />

      <PermissionCard />
    </div>
  );
}

export default App;
