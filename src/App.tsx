import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Activity,
  Gauge,
  Sparkles,
  Volume2,
  Users,
  CalendarClock,
  ShieldCheck,
  Keyboard,
  Palette,
  BookOpen,
  Info,
} from "lucide-react";

// Core
import { useConfigStore } from "@/core/store/configStore";
import { useLiveStore } from "@/core/store/liveStore";
import { useAudioLevel } from "@/core/hooks/useAudioLevel";
import { useDetectorState } from "@/core/hooks/useDetectorState";
import { useTheme } from "@/core/hooks/useTheme";
import { getDictionary } from "@/core/i18n";
import { Logo } from "@/core/brand/Logo";
import { Sidebar } from "@/core/layout/Sidebar";
import { Section } from "@/core/layout/Section";
import { ErrorBanner } from "@/core/layout/ErrorBanner";
import type { VisualModel, SoundModel } from "@/core/types/config";

// Features
import { CockpitView } from "@/features/cockpit/CockpitView";
import { DetectionSettings } from "@/features/detection/DetectionSettings";
import { VisualModelPicker } from "@/features/alerts/VisualModelPicker";
import { SoundModelPicker } from "@/features/alerts/SoundModelPicker";
import { TestAlertButton } from "@/features/alerts/TestAlertButton";
import { ProfileManager } from "@/features/profiles/ProfileManager";
import { ScheduleEditor } from "@/features/schedule/ScheduleEditor";
import { PermissionCard } from "@/features/setup/PermissionCard";
import { Onboarding } from "@/features/setup/Onboarding";
import { ShortcutsSection } from "@/features/shortcuts/ShortcutsSection";
import { ThemeSection } from "@/features/appearance/ThemeSection";
import { TutorialDrawer } from "@/features/tutorials/TutorialDrawer";
import { AboutSection } from "@/features/about/AboutSection";
import { UpdateBanner } from "@/features/updates/UpdateBanner";
import { useUpdater } from "@/features/updates/useUpdater";

export function App() {
  useAudioLevel();
  useDetectorState();
  useTheme();
  const updater = useUpdater();

  const loadConfig = useConfigStore((s) => s.load);
  const saveIndicator = useConfigStore((s) => s.saveIndicator);
  const config = useConfigStore((s) => s.config);
  const loaded = useConfigStore((s) => s.loaded);
  const patchActiveProfile = useConfigStore((s) => s.patchActiveProfile);

  const setMonitoring = useLiveStore((s) => s.setMonitoring);
  const [activeTab, setActiveTab] = useState<string>("now");
  const [onboardingDone, setOnboardingDone] = useState(false);

  const t = getDictionary("pt-BR");
  const activeProfile = config?.profiles.find((p) => p.id === config.activeProfileId);
  const visualModel: VisualModel = activeProfile?.visual.model ?? "border_pulse";
  const soundModel: SoundModel = activeProfile?.sound.model ?? "double_beep";
  const soundVolume: number = activeProfile?.sound.volume ?? 50;

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    invoke<{ monitoring: boolean }>("get_monitoring_state")
      .then((s) => setMonitoring(s.monitoring))
      .catch(() => {});
  }, [setMonitoring]);

  if (loaded && config && !config.onboardingCompleted && !onboardingDone) {
    return <Onboarding onFinish={() => setOnboardingDone(true)} />;
  }

  const navItems = [
    { id: "now", label: t.nav.now, icon: Activity },
    { id: "detection", label: t.nav.detection, icon: Gauge },
    { id: "visual", label: t.nav.visual, icon: Sparkles },
    { id: "sound", label: t.nav.sound, icon: Volume2 },
    { id: "profiles", label: t.nav.profiles, icon: Users },
    { id: "schedule", label: t.nav.schedule, icon: CalendarClock },
    { id: "permissions", label: t.nav.permissions, icon: ShieldCheck },
    { id: "shortcuts", label: t.nav.shortcuts, icon: Keyboard },
    { id: "appearance", label: t.nav.appearance, icon: Palette },
    { id: "tutorials", label: t.nav.tutorials, icon: BookOpen },
    { id: "about", label: t.nav.about, icon: Info },
  ];

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar items={navItems} activeTab={activeTab} onSelectTab={setActiveTab} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topo Limpo e Minimalista */}
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-bg/80 px-6 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Logo size="sm" showTagline={false} />
            <span className="hidden text-xs text-faint sm:inline border-l border-border/80 pl-3">
              {t.tagline}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {saveIndicator === "saving" && <span className="text-xs text-faint">salvando…</span>}
            {saveIndicator === "saved" && <span className="text-xs text-ok">salvo</span>}
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-6">
          <ErrorBanner />
          <UpdateBanner
            info={updater.info}
            phase={updater.phase}
            progress={updater.progress}
            error={updater.error}
            dismissed={updater.dismissed}
            onDismiss={updater.dismiss}
            onInstall={updater.install}
          />

          {/* Roteador de Telas e Funcionalidades */}
          {activeTab === "now" && <CockpitView onNavigate={setActiveTab} />}

          {activeTab === "detection" && (
            <Section
              id="detection"
              icon={Gauge}
              title={t.sections.detectionTitle}
              description={t.sections.detectionDesc}
            >
              <DetectionSettings />
            </Section>
          )}

          {activeTab === "visual" && (
            <Section
              id="visual"
              icon={Sparkles}
              title={t.sections.visualTitle}
              description={t.sections.visualDesc}
            >
              <VisualModelPicker
                value={visualModel}
                onChange={(model) => patchActiveProfile({ visual: { model } })}
              />
              <div className="mt-4">
                <TestAlertButton visualModel={visualModel} />
              </div>
            </Section>
          )}

          {activeTab === "sound" && (
            <Section
              id="sound"
              icon={Volume2}
              title={t.sections.soundTitle}
              description={t.sections.soundDesc}
            >
              <SoundModelPicker
                value={soundModel}
                volume={soundVolume}
                customPath={activeProfile?.sound.customPath ?? null}
                onChange={(model) => patchActiveProfile({ sound: { model } })}
                onVolumeChange={(volume) => patchActiveProfile({ sound: { volume } })}
                onCustomPathChange={(customPath) =>
                  patchActiveProfile({
                    sound: {
                      customPath,
                      model: customPath ? "custom" : soundModel === "custom" ? "double_beep" : soundModel,
                    },
                  })
                }
              />
            </Section>
          )}

          {activeTab === "profiles" && (
            <Section
              id="profiles"
              icon={Users}
              title={t.sections.profilesTitle}
              description={t.sections.profilesDesc}
            >
              <ProfileManager />
            </Section>
          )}

          {activeTab === "schedule" && (
            <Section
              id="schedule"
              icon={CalendarClock}
              title={t.sections.scheduleTitle}
              description={t.sections.scheduleDesc}
            >
              <ScheduleEditor />
            </Section>
          )}

          {activeTab === "permissions" && (
            <Section
              id="permissions"
              icon={ShieldCheck}
              title={t.sections.permissionsTitle}
              description={t.sections.permissionsDesc}
            >
              <PermissionCard />
            </Section>
          )}

          {activeTab === "shortcuts" && (
            <Section
              id="shortcuts"
              icon={Keyboard}
              title={t.sections.shortcutsTitle}
              description={t.sections.shortcutsDesc}
            >
              <ShortcutsSection />
            </Section>
          )}

          {activeTab === "appearance" && (
            <Section
              id="appearance"
              icon={Palette}
              title={t.sections.appearanceTitle}
              description={t.sections.appearanceDesc}
            >
              <ThemeSection />
            </Section>
          )}

          {activeTab === "tutorials" && (
            <Section
              id="tutorials"
              icon={BookOpen}
              title={t.sections.tutorialsTitle}
              description={t.sections.tutorialsDesc}
            >
              <TutorialDrawer />
            </Section>
          )}

          {activeTab === "about" && (
            <Section
              id="about"
              icon={Info}
              title={t.sections.aboutTitle}
              description={t.sections.aboutDesc}
            >
              <AboutSection updater={updater} />
            </Section>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
