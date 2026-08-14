import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Sliders,
  Sparkles,
  Volume2,
  Mic,
  Zap,
  Clock,
  ChevronRight,
  ShieldAlert,
  AlertTriangle,
  Info,
} from "lucide-react";
import { useConfigStore } from "@/core/store/configStore";
import { useLiveStore } from "@/core/store/liveStore";
import { CalibrationWizard } from "@/features/setup/CalibrationWizard";
import { MicrophonePicker } from "@/features/audio/MicrophonePicker";
import { formatDb, levelBand, LEVEL_MARKS, THRESHOLD_PRESETS } from "@/core/lib/level";
import { getDictionary } from "@/core/i18n";

interface ThresholdSliderProps {
  title: string;
  badge: string;
  badgeColor: string;
  description: string;
  example: string;
  value: number;
  accent: string;
  liveLevel: number;
  icon: React.ReactNode;
  onChange: (value: number) => void;
}

/** Slider de limiar com equivalência em dB, exemplos e marcador em tempo real */
function ThresholdSlider({
  title,
  badge,
  badgeColor,
  description,
  example,
  value,
  accent,
  liveLevel,
  icon,
  onChange,
}: ThresholdSliderProps) {
  const band = levelBand(value);
  const isCurrentlyOver = liveLevel >= value;

  return (
    <div
      className={`flex flex-col gap-2.5 rounded-xl border p-4 transition-colors ${
        isCurrentlyOver
          ? "border-accent/40 bg-accent/5 shadow-sm"
          : "border-border/70 bg-elevated/20"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-muted">{icon}</span>
          <span className="text-sm font-semibold text-text">{title}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeColor}`}>
            {badge}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${band.bg}/20 ${band.text}`}>
            {band.label}
          </span>
          <span className="font-mono text-xs font-bold tabular-nums text-muted">
            {formatDb(value)}
          </span>
        </div>
      </div>

      <p className="text-xs text-muted">{description}</p>

      {/* Exemplo explicativo */}
      <div className="flex items-start gap-1.5 text-[11px] text-faint">
        <Info size={13} className="shrink-0 mt-0.5 text-accent" />
        <span>{example}</span>
      </div>

      <div className="relative my-1.5">
        <input
          type="range"
          className={`h-2 w-full cursor-pointer rounded-lg bg-bg ${accent}`}
          min={0}
          max={100}
          value={value}
          aria-valuetext={`${value}, ${band.label}, ${formatDb(value)}`}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        {/* Marcador dinâmico do nível ao vivo */}
        <div
          className="pointer-events-none absolute -bottom-1.5 h-4 w-1.5 -translate-x-1/2 rounded-full bg-accent shadow-md transition-all duration-75"
          style={{ left: `${Math.min(Math.max(liveLevel, 0), 100)}%` }}
          title={`Seu nível agora: ${liveLevel}`}
          aria-hidden
        />
      </div>

      <div className="flex justify-between text-[11px] font-medium text-faint">
        {LEVEL_MARKS.map((mark) => (
          <div key={mark.level} className="flex flex-col items-center">
            <span>{mark.label}</span>
            <span className="text-[10px] text-faint/70">{mark.spl}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Presets rápidos de tempo de reação com exemplos práticos */
const REACTION_PRESETS = [
  {
    name: "Imediato",
    ms: 0,
    icon: Zap,
    tag: "0s",
    desc: "Dispara instantaneamente ao passar do limite.",
    example: "💡 Para quem quer correção de postura vocal imediata.",
  },
  {
    name: "Muito Rápido",
    ms: 500,
    icon: Clock,
    tag: "0.5s",
    desc: "Filtra estalos de teclado e ruídos relâmpago.",
    example: "💡 Ideal para streaming ou chamadas de trabalho.",
  },
  {
    name: "Rápido",
    ms: 1000,
    icon: Clock,
    tag: "1.0s",
    desc: "Espera 1 segundo de fala alta contínua.",
    example: "💡 Não dispara em risadas curtas ou interjeições.",
  },
  {
    name: "Equilibrado",
    ms: 2000,
    icon: Clock,
    tag: "2.0s",
    desc: "Padrão recomendado para conversas e jogos.",
    example: "💡 Só avisa se você continuar falando alto por 2 segundos.",
  },
  {
    name: "Tolerante",
    ms: 3500,
    icon: Clock,
    tag: "3.5s",
    desc: "Tolera momentos empolgados sem incomodar.",
    example: "💡 Só avisa se você se exaltar por bastante tempo.",
  },
];

/** Presets de Gate de Voz (dB acima do ruído de fundo) */
const GATE_DB_PRESETS = [
  { label: "0 dB (Desativado)", value: 0 },
  { label: "6 dB (Leve)", value: 6 },
  { label: "12 dB (Padrão)", value: 12 },
  { label: "20 dB (Filtro Forte)", value: 20 },
  { label: "35 dB (Extremo)", value: 35 },
  { label: "50 dB (Ultra)", value: 50 },
];

/** Ajustes de detecção do perfil ativo com calibração e botões de teste. */
export function DetectionSettings() {
  const config = useConfigStore((s) => s.config);
  const patchActiveProfile = useConfigStore((s) => s.patchActiveProfile);
  const liveLevel = useLiveStore((s) => s.level);
  const monitoring = useLiveStore((s) => s.monitoring);
  const detectorState = useLiveStore((s) => s.detectorState);
  const [calibrating, setCalibrating] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const t = getDictionary("pt-BR");

  const profile = config?.profiles.find((p) => p.id === config.activeProfileId);
  if (!profile) return null;
  const d = profile.detection;

  /** Garantir que os dois limiares não se cruzem */
  function setWarn(warnThreshold: number) {
    const criticalThreshold = Math.max(d.criticalThreshold, warnThreshold + 1);
    patchActiveProfile({ detection: { warnThreshold, criticalThreshold } });
  }

  function setCritical(criticalThreshold: number) {
    const warnThreshold = Math.min(d.warnThreshold, criticalThreshold - 1);
    patchActiveProfile({ detection: { criticalThreshold, warnThreshold } });
  }

  function applyPreset(preset: (typeof THRESHOLD_PRESETS)[0]) {
    patchActiveProfile({
      detection: {
        warnThreshold: preset.warn,
        criticalThreshold: preset.critical,
      },
    });
  }

  function setReactionTime(sustainWindowMs: number) {
    patchActiveProfile({
      detection: {
        sustainWindowMs,
      },
    });
  }

  async function testVisualAlert() {
    setTestError(null);
    try {
      await invoke("test_visual_alert", {
        model: profile!.visual.model,
        intensity: profile!.intensity ?? 3,
        durationMs: 2500,
      });
    } catch (e) {
      setTestError(String(e));
    }
  }

  async function testFullAlert() {
    setTestError(null);
    try {
      await invoke("test_full_alert", {
        durationMs: 3000,
      });
    } catch (e) {
      setTestError(String(e));
    }
  }

  const isImmediate = d.sustainWindowMs === 0;

  return (
    <div className="flex flex-col gap-6">
      {/* 0. Escolha e teste do microfone — antes de qualquer limiar, o app
          precisa estar ouvindo o dispositivo certo. */}
      <MicrophonePicker />

      {/* 1. Medidor e status ao vivo com indicador visual */}
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-elevated/40 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                  monitoring ? "bg-ok" : "bg-faint"
                }`}
              />
              <span
                className={`relative inline-flex h-3 w-3 rounded-full ${
                  monitoring ? "bg-ok" : "bg-faint"
                }`}
              />
            </span>
            <div>
              <span className="text-sm font-semibold text-text">Monitoramento da sua voz</span>
              <p className="text-xs text-muted">
                {monitoring
                  ? detectorState === "warning"
                    ? "⚠️ Alerta de voz alta ativo!"
                    : detectorState === "critical"
                      ? "🚨 Limiar crítico atingido!"
                      : "Microfone ativo — fale para testar os níveis"
                  : "Monitoramento pausado"}
              </p>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-sm font-bold ${levelBand(liveLevel).text}`}>
              {levelBand(liveLevel).label}
            </span>
            <span className="font-mono text-sm font-bold tabular-nums text-text">
              {liveLevel} <span className="text-xs font-normal text-muted">({formatDb(liveLevel)})</span>
            </span>
          </div>
        </div>

        {!monitoring && (
          <p className="mt-1 text-xs text-faint">
            Clique em <strong>Retomar</strong> no topo da janela para ativar a captação do microfone.
          </p>
        )}
      </div>

      {/* 2. Presets Rápidos de Sensibilidade com Exemplos */}
      <div className="flex flex-col gap-2.5">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-faint">
          <Sliders size={13} /> Presets Rápidos de Sensibilidade
        </label>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {THRESHOLD_PRESETS.map((preset) => {
            const isActive =
              d.warnThreshold === preset.warn && d.criticalThreshold === preset.critical;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all ${
                  isActive
                    ? "border-accent bg-accent/10 ring-1 ring-accent/40 shadow-sm"
                    : "border-border/70 bg-elevated/20 hover:border-borderStrong hover:bg-elevated/40"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-bold text-text">{preset.name}</span>
                  <span className="font-mono text-[11px] font-semibold text-accent">{preset.spl}</span>
                </div>
                <span className="text-[11px] text-muted">{preset.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Sliders de Limiar de Aviso e Crítico com Exemplos */}
      <div className="flex flex-col gap-3">
        <ThresholdSlider
          title="Limiar de Aviso (Alerta Inicial)"
          badge="Aviso"
          badgeColor="bg-warn/20 text-warn"
          description="Quando sua voz atingir este nível, o aviso visual discreto é acionado."
          example={`💡 Exemplo: Nível ${d.warnThreshold} (${formatDb(d.warnThreshold)}). Ideal para detectar quando você começa a falar mais alto que uma conversa comum.`}
          value={d.warnThreshold}
          accent="accent-warn"
          liveLevel={liveLevel}
          icon={<AlertTriangle size={16} className="text-warn" />}
          onChange={setWarn}
        />

        <ThresholdSlider
          title="Limiar Crítico (Gritos e Picos)"
          badge="Crítico"
          badgeColor="bg-danger/20 text-danger"
          description="Acima deste nível o alerta visual e sonoro tornam-se mais fortes e persistentes."
          example={`💡 Exemplo: Nível ${d.criticalThreshold} (${formatDb(d.criticalThreshold)}). Acionado em gritos, sustos ou risadas muito altas.`}
          value={d.criticalThreshold}
          accent="accent-danger"
          liveLevel={liveLevel}
          icon={<ShieldAlert size={16} className="text-danger" />}
          onChange={setCritical}
        />
      </div>

      {/* 4. SEÇÃO PRINCIPAL: TEMPO DE REAÇÃO / SUSTENTAÇÃO CONFIGURÁVEL COM EXEMPLOS */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-accent" />
            <div>
              <h3 className="text-sm font-semibold text-text">
                Tempo de Reação (Espera para Disparar Alerta)
              </h3>
              <p className="text-xs text-muted">
                Configure quanto tempo sua voz deve ficar acima do limite antes de o app emitir os avisos.
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-elevated px-2.5 py-1 text-xs font-bold text-accent">
            {isImmediate ? "⚡ Imediato (0s)" : `${(d.sustainWindowMs / 1000).toFixed(1)}s (${d.sustainWindowMs} ms)`}
          </span>
        </div>

        {/* Botões Rápidos de Tempo com Exemplos */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          {REACTION_PRESETS.map((preset) => {
            const isSelected = d.sustainWindowMs === preset.ms;
            const Icon = preset.icon;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => setReactionTime(preset.ms)}
                className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-all ${
                  isSelected
                    ? "border-accent bg-accent/15 ring-1 ring-accent/50 text-text shadow-sm"
                    : "border-border/60 bg-elevated/20 hover:border-border hover:bg-elevated/50 text-muted"
                }`}
                title={preset.desc}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex items-center gap-1 text-xs font-bold text-text">
                    <Icon size={12} className={isSelected ? "text-accent" : "text-faint"} />
                    {preset.name}
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-faint">{preset.tag}</span>
                </div>
                <span className="text-[10px] text-muted">{preset.desc}</span>
                <span className="text-[9.5px] text-faint/90 italic">{preset.example}</span>
              </button>
            );
          })}
        </div>

        {/* Slider de Ajuste Fino (0 a 10.000 ms) */}
        <div className="mt-2 flex flex-col gap-1.5 rounded-lg bg-elevated/30 p-3">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-muted">Ajuste fino do tempo de espera:</span>
            <span className="font-mono font-bold text-text">
              {isImmediate ? "0 ms (Disparo instantâneo)" : `${d.sustainWindowMs} ms (${(d.sustainWindowMs / 1000).toFixed(1)} segundos)`}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={10000}
            step={100}
            value={d.sustainWindowMs}
            onChange={(e) => setReactionTime(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-accent"
          />

          <div className="flex justify-between text-[10px] font-medium text-faint">
            <span className="font-bold text-accent">0s (Imediato)</span>
            <span>2.0s (Padrão)</span>
            <span>5.0s</span>
            <span>7.5s</span>
            <span>10.0s (Máx)</span>
          </div>
        </div>

        {/* Timeline Ilustrativa com Exemplo */}
        <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-elevated/15 px-3 py-2 text-xs text-muted">
          <Info size={14} className="shrink-0 text-accent" />
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-text">Exemplo do fluxo:</span>
            <span>Voz ultrapassa {d.warnThreshold}</span>
            <ChevronRight size={12} className="text-faint" />
            <span className="font-semibold text-accent">
              {isImmediate ? "⚡ Dispara Alerta Imediato" : `⏱️ Aguarda ${(d.sustainWindowMs / 1000).toFixed(1)}s contínuos`}
            </span>
            <ChevronRight size={12} className="text-faint" />
            <span>🚨 Emite Alerta Visual ({t.visualModels[profile.visual.model] ?? profile.visual.model}) e Som</span>
          </div>
        </div>
      </div>

      {/* 5. Botões de Calibração e Teste */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border/80 bg-elevated/30 p-3.5">
        <div className="flex flex-1 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCalibrating((v) => !v)}
            className="btn-ghost flex items-center gap-1.5 border border-border"
          >
            <Mic size={14} />
            {calibrating ? "Fechar Calibração" : "Calibrar em 10 Segundos"}
          </button>
          <button
            type="button"
            onClick={testVisualAlert}
            className="btn-ghost flex items-center gap-1.5 border border-border"
          >
            <Sparkles size={14} />
            Testar Alerta Visual ({t.visualModels[profile.visual.model] ?? profile.visual.model})
          </button>
          <button
            type="button"
            onClick={testFullAlert}
            className="btn-ghost flex items-center gap-1.5 border border-border"
          >
            <Volume2 size={14} />
            Testar Alerta Completo
          </button>
        </div>
      </div>

      {testError && <p className="text-sm text-danger">{testError}</p>}

      {calibrating && (
        <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
          <CalibrationWizard
            onComplete={(result) => {
              patchActiveProfile({
                detection: {
                  warnThreshold: result.warnThreshold,
                  criticalThreshold: result.criticalThreshold,
                },
              });
              setCalibrating(false);
            }}
          />
        </div>
      )}

      {/* 6. AJUSTES TÉCNICOS AVANÇADOS COM RANGE AMPLIADO DE dB E EXEMPLOS */}
      <details className="group rounded-xl border border-border/60 bg-surface/70 p-4 shadow-card transition-all" open>
        <summary className="flex cursor-pointer select-none items-center justify-between text-xs font-bold uppercase tracking-wider text-muted hover:text-text">
          <span className="flex items-center gap-2">
            <Sliders size={14} className="text-accent" />
            Ajustes Técnicos Avançados (Gate de Voz em dB Ampliado, Histerese e Cooldown)
          </span>
          <span className="text-[11px] font-semibold text-accent group-open:rotate-180 transition-transform">
            ▼
          </span>
        </summary>

        <p className="mt-2 text-xs text-muted">
          Estes parâmetros controlam o algoritmo de detecção inteligente para evitar falsos positivos com teclado mecânico, respiração ou ruídos intensos do ambiente.
        </p>

        <div className="mt-4 flex flex-col gap-4">
          {/* Card 1: Gate de Voz (dB Ampliado de 0 a 80 dB) */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-border/60 bg-elevated/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-text">Gate de Voz (Filtro de Ruído em dB)</span>
                <span className="rounded bg-elevated px-2 py-0.5 text-[10px] font-mono text-muted">voiceGateOffsetDb</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={d.voiceGateOffsetDb}
                  onChange={(e) => patchActiveProfile({ detection: { voiceGateOffsetDb: Math.max(0, Number(e.target.value)) } })}
                  className="input w-20 text-right font-mono font-bold"
                />
                <span className="text-xs font-semibold text-text">dB acima do ruído</span>
              </div>
            </div>

            <p className="text-xs text-muted">
              Diferença em decibéis (dB) que sua voz precisa ter acima do ruído de fundo (cooler do PC, ventilador, digitação mecânica) para ser considerada fala humana.
            </p>

            {/* Slider de dB ampliado (0 a 80 dB) */}
            <div className="mt-1 flex flex-col gap-1.5 rounded-lg bg-elevated/30 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                <span>Ajuste rápido de dB:</span>
                <span className="font-mono font-bold text-accent">+{d.voiceGateOffsetDb} dB</span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={1}
                value={Math.min(d.voiceGateOffsetDb, 80)}
                onChange={(e) => patchActiveProfile({ detection: { voiceGateOffsetDb: Number(e.target.value) } })}
                className="h-2 w-full cursor-pointer accent-accent"
              />
              <div className="flex justify-between text-[10px] font-medium text-faint">
                <span>0 dB (Desativado)</span>
                <span>12 dB (Padrão)</span>
                <span>25 dB (Forte)</span>
                <span>50 dB (Pesado)</span>
                <span>80 dB (Extremo)</span>
              </div>
            </div>

            {/* Presets rápidos de dB */}
            <div className="flex flex-wrap gap-1.5">
              {GATE_DB_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => patchActiveProfile({ detection: { voiceGateOffsetDb: preset.value } })}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all ${
                    d.voiceGateOffsetDb === preset.value
                      ? "bg-accent text-[#0F1113] font-bold"
                      : "bg-elevated/50 text-muted hover:bg-elevated hover:text-text border border-border/50"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[11px] text-muted">
              <strong className="text-accent">💡 Exemplo prático:</strong> Se o ruído de fundo do seu quarto/PC estiver em <strong className="text-text">-50 dB</strong> e o gate em <strong className="text-text">+{d.voiceGateOffsetDb} dB</strong>, qualquer som abaixo de <strong className="text-text">{-50 + d.voiceGateOffsetDb} dB</strong> é ignorado como ruído de fundo. Sons de teclado mecânico ou risadas baixas não acionam alertas.
            </div>
          </div>

          {/* Card 2: Histerese de Liberação */}
          <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-elevated/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-text">Histerese de Liberação</span>
                <span className="rounded bg-elevated px-2 py-0.5 text-[10px] font-mono text-muted">hysteresis</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={d.hysteresis}
                  onChange={(e) => patchActiveProfile({ detection: { hysteresis: Number(e.target.value) } })}
                  className="input w-20 text-right font-mono font-bold"
                />
                <span className="text-xs text-muted">pontos</span>
              </div>
            </div>
            <p className="text-xs text-muted">
              Quantos pontos abaixo do limiar o volume precisa cair antes de o app considerar que você parou de falar alto. Evita que o alerta fique piscando e ligando/desligando toda hora quando sua voz oscilar perto do limite.
            </p>
            <div className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[11px] text-muted">
              <strong className="text-accent">💡 Exemplo prático:</strong> Se seu limiar de aviso é <strong className="text-text">{d.warnThreshold}</strong> e a histerese é <strong className="text-text">{d.hysteresis}</strong>, o alerta só desliga quando o volume cair abaixo de <strong className="text-text">{Math.max(0, d.warnThreshold - d.hysteresis)}</strong> ({d.warnThreshold} - {d.hysteresis}). Valor maior = alerta mais estável; valor menor = encerra mais rápido.
            </div>
          </div>

          {/* Card 3: Ocupação Mínima na Janela */}
          <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-elevated/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-text">Ocupação Mínima na Janela</span>
                <span className="rounded bg-elevated px-2 py-0.5 text-[10px] font-mono text-muted">occupancyRatio</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={d.occupancyRatio}
                  onChange={(e) => patchActiveProfile({ detection: { occupancyRatio: Number(e.target.value) } })}
                  className="input w-20 text-right font-mono font-bold"
                />
                <span className="text-xs text-muted">({Math.round(d.occupancyRatio * 100)}%)</span>
              </div>
            </div>
            <p className="text-xs text-muted">
              Porcentagem mínima de tempo falando alto dentro do tempo de reação. Permite que o app reconheça frases naturais com pausas para respirar sem perder a contagem de tempo.
            </p>
            <div className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[11px] text-muted">
              <strong className="text-accent">💡 Exemplo prático:</strong> Com <strong className="text-text">{d.occupancyRatio} ({Math.round(d.occupancyRatio * 100)}%)</strong>, em uma janela de <strong className="text-text">{d.sustainWindowMs || 2000} ms</strong>, se você falar alto por pelo menos <strong className="text-text">{Math.round((d.sustainWindowMs || 2000) * d.occupancyRatio)} ms</strong>, o alerta dispara mesmo com pequenas pausas entre palavras.
            </div>
          </div>

          {/* Card 4: Cooldown entre Alertas */}
          <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-elevated/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-text">Cooldown entre Alertas (Tempo de Descanso)</span>
                <span className="rounded bg-elevated px-2 py-0.5 text-[10px] font-mono text-muted">cooldownMs</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={20000}
                  step={500}
                  value={d.cooldownMs}
                  onChange={(e) => patchActiveProfile({ detection: { cooldownMs: Number(e.target.value) } })}
                  className="input w-24 text-right font-mono font-bold"
                />
                <span className="text-xs text-muted">ms ({(d.cooldownMs / 1000).toFixed(1)}s)</span>
              </div>
            </div>
            <p className="text-xs text-muted">
              Tempo mínimo de espera após o término de um alerta antes que um novo alerta possa disparar. Evita repetições excessivas do som/overlay.
            </p>
            <div className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[11px] text-muted">
              <strong className="text-accent">💡 Exemplo prático:</strong> Com <strong className="text-text">{d.cooldownMs} ms ({(d.cooldownMs / 1000).toFixed(1)}s)</strong>, assim que você parar de falar e o alerta fechar, o app aguarda <strong className="text-text">{(d.cooldownMs / 1000).toFixed(1)} segundos</strong> de silêncio antes de permitir que um novo aviso sonoro toque.
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
