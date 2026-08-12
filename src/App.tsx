import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { LevelMeter } from "./components/meter/LevelMeter";
import { useConfigStore } from "./store/configStore";
import { VisualModelPicker } from "./components/alerts/VisualModelPicker";
import { SoundModelPicker } from "./components/alerts/SoundModelPicker";
import { TestAlertButton } from "./components/alerts/TestAlertButton";
import { Onboarding } from "./components/setup/Onboarding";
import { PermissionCard } from "./components/setup/PermissionCard";
import { CalibrationWizard } from "./components/setup/CalibrationWizard";
import { DetectionSettings } from "./components/detection/DetectionSettings";
import { ProfileManager } from "./components/profiles/ProfileManager";
import { ScheduleEditor } from "./components/schedule/ScheduleEditor";
import { ShortcutsSection } from "./components/shortcuts/ShortcutsSection";
import { TutorialDrawer } from "./components/tutorial/TutorialDrawer";
import { AboutSection } from "./components/about/AboutSection";
import { Sidebar } from "./components/layout/Sidebar";
import { Section } from "./components/layout/Section";
import { ErrorBanner } from "./components/layout/ErrorBanner";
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
  const detectorState = useLiveStore((s) => s.detectorState);
  const [error, setError] = useState<string | null>(null);
  const [visualModel, setVisualModel] = useState<VisualModel>("border_pulse");
  const [soundModel, setSoundModel] = useState<SoundModel>("double_beep");
  const [onboardingDone, setOnboardingDone] = useState(false);
  const t = getDictionary("pt-BR");

  useEffect(() => {
    invoke<{ monitoring: boolean }>("get_monitoring_state")
      .then((s) => setMonitoring(s.monitoring))
      .catch(() => {});
  }, [setMonitoring]);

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

  const navItems = [
    { id: "now", label: t.nav.now },
    { id: "detection", label: t.nav.detection },
    { id: "visual", label: t.nav.visual },
    { id: "sound", label: t.nav.sound },
    { id: "profiles", label: t.nav.profiles },
    { id: "schedule", label: t.nav.schedule },
    { id: "permissions", label: t.nav.permissions },
    { id: "shortcuts", label: t.nav.shortcuts },
    { id: "tutorials", label: t.nav.tutorials },
    { id: "about", label: t.nav.about },
  ];

  return (
    <div className="flex min-h-screen">
      <div className="sticky top-0 z-10 hidden" />
      <Sidebar items={navItems} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-bg/95 px-6 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <span
              className={`h-2 w-2 rounded-full ${
                detectorState === "error"
                  ? "bg-danger"
                  : detectorState === "critical"
                    ? "bg-danger"
                    : detectorState === "warning"
                      ? "bg-warn"
                      : monitoring
                        ? "bg-ok"
                        : "bg-muted"
              }`}
              aria-hidden
            />
            <h1 className="text-lg font-semibold">{t.appName}</h1>
            <span className="text-xs text-muted">{t.tagline}</span>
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

        <main className="flex flex-col gap-4 p-6">
          <ErrorBanner />

          {error && (
            <div className="rounded-md border border-danger bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}

          <div id="now" className="scroll-mt-20">
            <LevelMeter />
          </div>

          <Section id="detection" title={t.sections.detectionTitle} description={t.sections.detectionDesc}>
            <DetectionSettings />
          </Section>

          <Section id="visual" title={t.sections.visualTitle} description={t.sections.visualDesc}>
            <VisualModelPicker value={visualModel} onChange={setVisualModel} />
            <div className="mt-3">
              <TestAlertButton visualModel={visualModel} />
            </div>
          </Section>

          <Section id="sound" title={t.sections.soundTitle} description={t.sections.soundDesc}>
            <SoundModelPicker value={soundModel} volume={50} onChange={setSoundModel} />
          </Section>

          <Section id="profiles" title={t.sections.profilesTitle} description={t.sections.profilesDesc}>
            <ProfileManager />
          </Section>

          <Section id="schedule" title={t.sections.scheduleTitle} description={t.sections.scheduleDesc}>
            <ScheduleEditor />
          </Section>

          <Section
            id="permissions"
            title={t.sections.permissionsTitle}
            description={t.sections.permissionsDesc}
          >
            <PermissionCard />
            <div className="mt-3">
              <CalibrationWizard />
            </div>
          </Section>

          <Section id="shortcuts" title={t.sections.shortcutsTitle} description={t.sections.shortcutsDesc}>
            <ShortcutsSection />
          </Section>

          <Section id="tutorials" title={t.sections.tutorialsTitle} description={t.sections.tutorialsDesc}>
            <TutorialDrawer />
          </Section>

          <Section id="about" title={t.sections.aboutTitle} description={t.sections.aboutDesc}>
            <AboutSection />
          </Section>
        </main>
      </div>
    </div>
  );
}

export default App;
