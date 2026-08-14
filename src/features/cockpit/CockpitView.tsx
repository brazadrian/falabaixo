import { useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Sliders,
  Zap,
  Sparkles,
  Check,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { LevelMeter } from "./LevelMeter";
import { Logo } from "@/core/brand/Logo";
import { TestAlertButton } from "@/features/alerts/TestAlertButton";
import { useConfigStore } from "@/core/store/configStore";
import { useLiveStore } from "@/core/store/liveStore";
import { getDictionary } from "@/core/i18n";
import { formatDb, levelBand, THRESHOLD_PRESETS } from "@/core/lib/level";
import type { VisualModel, SoundModel } from "@/core/types/config";

interface Props {
  onNavigate: (tabId: string) => void;
}

/** Cockpit interativo de controle em tempo real, perfis rápidos e sensibilidade. */
export function CockpitView({ onNavigate }: Props) {
  const config = useConfigStore((s) => s.config);
  const patch = useConfigStore((s) => s.patch);
  const patchActiveProfile = useConfigStore((s) => s.patchActiveProfile);

  const monitoring = useLiveStore((s) => s.monitoring);
  const setMonitoring = useLiveStore((s) => s.setMonitoring);
  const detectorState = useLiveStore((s) => s.detectorState);
  const [startError, setStartError] = useState<string | null>(null);

  const t = getDictionary("pt-BR");
  const activeProfile = config?.profiles.find((p) => p.id === config.activeProfileId);
  const visualModel: VisualModel = activeProfile?.visual.model ?? "border_pulse";
  const soundModel: SoundModel = activeProfile?.sound.model ?? "double_beep";
  const soundVolume: number = activeProfile?.sound.volume ?? 50;

  const customSoundEntry =
    soundModel === "custom" && activeProfile?.sound.customPath
      ? config?.audio?.customSounds?.find((s) => s.path === activeProfile.sound.customPath)
      : null;

  const activeSoundLabel =
    soundModel === "custom"
      ? customSoundEntry?.name ?? "Som Personalizado"
      : t.soundModels[soundModel] ?? soundModel;

  const statusDot =
    detectorState === "error" || detectorState === "critical"
      ? "bg-danger"
      : detectorState === "warning"
        ? "bg-warn"
        : monitoring
          ? "bg-ok"
          : "bg-faint";

  const warnVal = activeProfile?.detection.warnThreshold ?? 62;
  const sustainMs = activeProfile?.detection.sustainWindowMs ?? 2000;
  const isImmediate = sustainMs === 0;

  async function toggleMonitoring() {
    setStartError(null);
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      if (monitoring) {
        await invoke("stop_monitoring");
        setMonitoring(false);
      } else {
        await invoke("start_monitoring");
        setMonitoring(true);
      }
    } catch (e) {
      // O `catch` vazio anterior engolia a falha real de abrir o microfone: o
      // botão simplesmente não virava e nenhum erro aparecia em lugar nenhum.
      console.error("falha ao alternar o monitoramento", e);
      setStartError(String(e));
    }
  }

  function handleQuickThresholdChange(warnThreshold: number) {
    if (!activeProfile) return;
    const criticalThreshold = Math.max(activeProfile.detection.criticalThreshold, warnThreshold + 1);
    patchActiveProfile({
      detection: {
        warnThreshold,
        criticalThreshold,
      },
    });
  }

  function handleQuickPreset(warn: number, critical: number) {
    patchActiveProfile({
      detection: {
        warnThreshold: warn,
        criticalThreshold: critical,
      },
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="flex flex-col gap-5"
    >
      {/* 1. Hero Banner Oficial */}
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-elevated/90 via-surface/70 to-bg p-5 shadow-card">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <Logo size="lg" showTagline={true} />
          <div className="flex items-center gap-2">
            <span className="chip border-border/80 bg-elevated/90 px-3 py-1.5 text-xs shadow-sm">
              <span className={`h-2.5 w-2.5 rounded-full ${statusDot} animate-pulse`} aria-hidden />
              <span className="font-semibold text-text">
                {monitoring ? "Monitoramento Ativo" : "Monitoramento Pausado"}
              </span>
            </span>
            <button
              type="button"
              onClick={toggleMonitoring}
              className="btn-ghost text-xs px-3 py-1.5 border border-border/60 flex items-center gap-1.5"
            >
              {monitoring ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
              {monitoring ? "Pausar" : "Retomar"}
            </button>
          </div>
        </div>

        {startError && (
          <p className="relative z-10 mt-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
            Não consegui abrir o microfone: {startError}. Confira o dispositivo selecionado em
            Detecção e as permissões do sistema.
          </p>
        )}
      </div>

      {/* 2. Seletor de Perfis em 1 Clique */}
      <div className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-surface/70 p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-faint">
            <Users size={13} className="text-accent" /> Perfil Ativo (Troca Rápida)
          </span>
          <button
            type="button"
            onClick={() => onNavigate("profiles")}
            className="flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            Gerenciar Perfis <ChevronRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {config?.profiles.map((p) => {
            const isSelected = p.id === config.activeProfileId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => patch({ activeProfileId: p.id })}
                className={`group relative flex items-center justify-between rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? "border-accent bg-accent/15 ring-1 ring-accent/60 shadow-sm"
                    : "border-border/60 bg-elevated/30 hover:border-border hover:bg-elevated/60"
                }`}
              >
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-text">{p.name}</span>
                    {isSelected && (
                      <span className="rounded bg-accent px-1.5 py-0.2 text-[9px] font-extrabold text-[#0F1113]">
                        ATIVO
                      </span>
                    )}
                  </div>
                  <span className="text-[10.5px] text-faint">
                    Limiar {p.detection.warnThreshold} · {p.detection.sustainWindowMs === 0 ? "0s" : `${(p.detection.sustainWindowMs / 1000).toFixed(1)}s`}
                  </span>
                </div>
                {isSelected && <Check size={14} className="text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Medidor Dinâmico de Volume Ao Vivo */}
      <LevelMeter />

      {/* 4. Ajuste Rápido de Sensibilidade Direto no Cockpit */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-surface/70 p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders size={16} className="text-accent" />
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-faint">
                Ajuste Rápido do Limiar de Disparo
              </span>
              <p className="text-xs text-muted">
                Regule o volume que ativa o alerta sem sair da tela inicial
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${levelBand(warnVal).bg}/20 ${levelBand(warnVal).text}`}>
              {levelBand(warnVal).label}
            </span>
            <span className="font-mono text-xs font-bold tabular-nums text-text">
              {warnVal} <span className="text-[10px] text-muted">({formatDb(warnVal)})</span>
            </span>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={warnVal}
          onChange={(e) => handleQuickThresholdChange(Number(e.target.value))}
          className="h-2.5 w-full cursor-pointer accent-warn"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-faint">Presets rápidos:</span>
          <div className="flex flex-wrap gap-1.5">
            {THRESHOLD_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleQuickPreset(preset.warn, preset.critical)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all ${
                  warnVal === preset.warn
                    ? "bg-warn/20 text-warn font-bold border border-warn/40"
                    : "bg-elevated/40 text-muted hover:bg-elevated hover:text-text border border-border/50"
                }`}
              >
                {preset.name} ({preset.warn})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Cards de Resumo e Ação Rápida */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Card 1: Tempo de Resposta */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-surface/70 p-4 shadow-card">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-faint">
                <Zap size={13} className="text-accent" /> Tempo de Resposta
              </span>
              <button
                type="button"
                onClick={() => onNavigate("detection")}
                className="text-xs font-medium text-accent hover:underline"
              >
                Ajustar Detecção
              </button>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-base font-bold text-text">
                {isImmediate ? "⚡ Imediato (0s)" : `⏱️ ${(sustainMs / 1000).toFixed(1)} segundos`}
              </span>
              <span className="rounded bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent">
                {isImmediate ? "Instantâneo" : sustainMs <= 1000 ? "Rápido" : sustainMs <= 2000 ? "Equilibrado" : "Tolerante"}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {isImmediate
                ? "Dispara no milissegundo em que sua voz passar do limite."
                : `Exige ${(sustainMs / 1000).toFixed(1)}s contínuos de voz alta para não apitar em risadas.`}
            </p>
          </div>

          <div className="rounded-lg bg-elevated/40 px-3 py-2 text-[11px] text-faint flex items-center justify-between">
            <span>Limiar crítico: <strong>{activeProfile?.detection.criticalThreshold ?? 85}</strong></span>
            <span>Histerese: <strong>{activeProfile?.detection.hysteresis ?? 8} pts</strong></span>
          </div>
        </div>

        {/* Card 2: Alertas Ativos */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-surface/70 p-4 shadow-card">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-faint">
                <Sparkles size={13} className="text-accent" /> Alertas Ativos
              </span>
              <button
                type="button"
                onClick={() => onNavigate("visual")}
                className="text-xs font-medium text-accent hover:underline"
              >
                Configurar
              </button>
            </div>

            <div className="mt-2 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-text">
                <span>🎨 Visual:</span>
                <span className="text-accent">{t.visualModels[visualModel] ?? visualModel}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <span>🔊 Som:</span>
                <span className="font-medium text-text">{activeSoundLabel}</span>
                <span className="text-faint">({soundVolume}%)</span>
              </div>
            </div>
          </div>

          <div className="pt-1">
            <TestAlertButton visualModel={visualModel} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
