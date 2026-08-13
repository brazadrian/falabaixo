import { useConfigStore } from "@/core/store/configStore";
import { getDictionary } from "@/core/i18n";
import { Check, Monitor, Moon, Sun, Zap, Waves } from "lucide-react";
import type { ThemeId } from "@/core/hooks/useTheme";

interface ThemeOption {
  id: ThemeId;
  icon: typeof Sun;
  colors: {
    bg: string;
    surface: string;
    elevated: string;
    border: string;
    accent: string;
    text: string;
    muted: string;
  };
}

const THEMES: ThemeOption[] = [
  {
    id: "dark",
    icon: Moon,
    colors: {
      bg: "#0F1113",
      surface: "#17191D",
      elevated: "#1E2126",
      border: "#2A2E35",
      accent: "#7C8CF8",
      text: "#E8EAED",
      muted: "#9AA2AC",
    },
  },
  {
    id: "light",
    icon: Sun,
    colors: {
      bg: "#F5F6F8",
      surface: "#FFFFFF",
      elevated: "#EEF0F3",
      border: "#D8DCE2",
      accent: "#5B6BE8",
      text: "#1A1D21",
      muted: "#5F6872",
    },
  },
  {
    id: "oled",
    icon: Zap,
    colors: {
      bg: "#000000",
      surface: "#0A0A0B",
      elevated: "#141416",
      border: "#1E1F22",
      accent: "#8B9BFF",
      text: "#E8EAED",
      muted: "#9AA2AC",
    },
  },
  {
    id: "midnight",
    icon: Waves,
    colors: {
      bg: "#0B0E1A",
      surface: "#111628",
      elevated: "#181E34",
      border: "#242C4A",
      accent: "#6E8EFF",
      text: "#E0E4F0",
      muted: "#8E96B8",
    },
  },
  {
    id: "system",
    icon: Monitor,
    colors: {
      bg: "linear-gradient(135deg, #0F1113 50%, #F5F6F8 50%)",
      surface: "#17191D",
      elevated: "#1E2126",
      border: "#2A2E35",
      accent: "#7C8CF8",
      text: "#E8EAED",
      muted: "#9AA2AC",
    },
  },
];

export function ThemeSection() {
  const t = getDictionary("pt-BR");
  const config = useConfigStore((s) => s.config);
  const patch = useConfigStore((s) => s.patch);
  const currentTheme = (config?.theme ?? "dark") as ThemeId;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {THEMES.map((theme) => {
          const isActive = currentTheme === theme.id;
          const Icon = theme.icon;
          const isSystem = theme.id === "system";

          return (
            <button
              key={theme.id}
              onClick={() => patch({ theme: theme.id })}
              className={`group relative flex flex-col overflow-hidden rounded-xl border-2 transition-all duration-200 ${
                isActive
                  ? "border-accent ring-2 ring-accent/20"
                  : "border-border hover:border-borderStrong hover:shadow-pop"
              }`}
            >
              {/* Miniatura de preview do tema */}
              <div
                className="relative h-[88px] w-full p-2.5"
                style={{ background: isSystem ? undefined : theme.colors.bg }}
              >
                {/* Fundo gradiente para o tema "system" */}
                {isSystem && (
                  <div
                    className="absolute inset-0"
                    style={{ background: theme.colors.bg }}
                  />
                )}

                {/* Mock de interface */}
                <div className="relative flex h-full gap-1.5">
                  {/* Sidebar mock */}
                  <div
                    className="flex w-6 shrink-0 flex-col gap-1 rounded-md p-1"
                    style={{ background: theme.colors.surface }}
                  >
                    <div
                      className="h-1 w-full rounded-full"
                      style={{ background: theme.colors.accent }}
                    />
                    <div
                      className="h-1 w-full rounded-full opacity-40"
                      style={{ background: theme.colors.muted }}
                    />
                    <div
                      className="h-1 w-full rounded-full opacity-40"
                      style={{ background: theme.colors.muted }}
                    />
                  </div>

                  {/* Content area mock */}
                  <div className="flex flex-1 flex-col gap-1.5">
                    {/* Header mock */}
                    <div
                      className="flex h-3 items-center gap-1 rounded-md px-1"
                      style={{ background: theme.colors.surface }}
                    >
                      <div
                        className="h-1 w-6 rounded-full"
                        style={{ background: theme.colors.text, opacity: 0.7 }}
                      />
                    </div>

                    {/* Card mock */}
                    <div
                      className="flex-1 rounded-md p-1.5"
                      style={{
                        background: theme.colors.surface,
                        border: `1px solid ${theme.colors.border}`,
                      }}
                    >
                      <div
                        className="mb-1 h-1 w-10 rounded-full"
                        style={{ background: theme.colors.text, opacity: 0.6 }}
                      />
                      <div
                        className="h-3 rounded"
                        style={{ background: theme.colors.elevated }}
                      />
                    </div>
                  </div>
                </div>

                {/* Check badge */}
                {isActive && (
                  <div className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[#0F1113] shadow-md">
                    <Check size={12} strokeWidth={3} />
                  </div>
                )}
              </div>

              {/* Label */}
              <div
                className="flex items-center gap-2 border-t px-3 py-2.5"
                style={{
                  borderColor: isActive
                    ? "var(--color-accent)"
                    : theme.colors.border,
                  background: theme.colors.surface,
                }}
              >
                <Icon
                  size={14}
                  style={{
                    color: isActive ? theme.colors.accent : theme.colors.muted,
                  }}
                />
                <span
                  className="text-sm font-medium"
                  style={{
                    color: isActive ? theme.colors.accent : theme.colors.text,
                  }}
                >
                  {t.themes[theme.id]}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-faint">
        {t.themesDesc}
      </p>
    </div>
  );
}
