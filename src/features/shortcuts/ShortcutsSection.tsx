import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  RotateCcw,
  Sparkles,
  Eye,
  X,
} from "lucide-react";
import { useConfigStore } from "@/core/store/configStore";
import { getDictionary } from "@/core/i18n";

interface ShortcutRowProps {
  label: string;
  description: string;
  value: string | null;
  isMac: boolean;
  onChange: (newValue: string | null) => void;
}

function formatKeyPart(part: string, isMac: boolean): string {
  const p = part.trim();
  if (p === "CommandOrControl" || p === "CmdOrCtrl") return isMac ? "⌘ Cmd" : "Ctrl";
  if (p === "Command" || p === "Cmd") return "⌘ Cmd";
  if (p === "Control" || p === "Ctrl") return "Ctrl";
  if (p === "Shift") return isMac ? "⇧ Shift" : "Shift";
  if (p === "Alt" || p === "Option") return isMac ? "⌥ Option" : "Alt";
  if (p === "Escape") return "Esc";
  if (p.startsWith("Key")) return p.replace("Key", "");
  if (p.startsWith("Digit")) return p.replace("Digit", "");
  return p;
}

function ShortcutRow({ label, description, value, isMac, onChange }: ShortcutRowProps) {
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!recording) return;

    function handleKeyDown(e: KeyboardEvent) {
      e.preventDefault();
      e.stopPropagation();

      // Ignora apenas modificadores sozinhos
      if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) {
        return;
      }

      if (e.key === "Escape" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setRecording(false);
        return;
      }

      const parts: string[] = [];
      if (e.metaKey || e.ctrlKey) parts.push("CommandOrControl");
      if (e.altKey) parts.push("Alt");
      if (e.shiftKey) parts.push("Shift");

      let mainKey = e.code;
      if (mainKey.startsWith("Key")) {
        mainKey = mainKey.replace("Key", "");
      } else if (mainKey.startsWith("Digit")) {
        mainKey = mainKey.replace("Digit", "");
      }

      parts.push(mainKey);

      const accel = parts.join("+");
      onChange(accel);
      setRecording(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [recording, onChange]);

  const keys = value && value.trim() ? value.split("+") : [];

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-borderStrong sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-text">{label}</span>
        <span className="text-xs text-muted">{description}</span>
      </div>

      <div className="flex items-center gap-2">
        {recording ? (
          <div className="flex items-center gap-2 rounded-lg border border-accent bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent animate-pulse">
            <span>Pressione o atalho... (Esc para cancelar)</span>
            <button
              onClick={() => setRecording(false)}
              className="ml-1 text-muted hover:text-text"
              title="Cancelar"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRecording(true)}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-elevated px-3 py-1.5 text-xs font-semibold text-text shadow-sm transition-all hover:border-accent hover:bg-elevated/80"
              title="Clique para gravar novo atalho"
            >
              {keys.length > 0 ? (
                keys.map((k, i) => (
                  <span
                    key={i}
                    className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] shadow-sm ring-1 ring-border"
                  >
                    {formatKeyPart(k, isMac)}
                  </span>
                ))
              ) : (
                <span className="text-faint">Sem atalho configurado</span>
              )}
            </button>

            {value && (
              <button
                onClick={() => onChange(null)}
                className="rounded-lg p-1.5 text-faint hover:bg-elevated hover:text-danger"
                title="Desativar atalho"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ShortcutsSection() {
  const config = useConfigStore((s) => s.config);
  const patch = useConfigStore((s) => s.patch);
  const t = getDictionary("pt-BR");
  const isMac = typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.platform);

  if (!config) return null;
  const { shortcuts } = config;

  async function updateShortcut(key: "togglePause" | "snooze10min" | "panicStop", value: string | null) {
    await patch({ shortcuts: { [key]: value } });
    try {
      await invoke("sync_shortcuts");
    } catch (e) {
      console.error("falha ao sincronizar atalhos", e);
    }
  }

  async function toggleFloatingToast(show: boolean) {
    await patch({ shortcuts: { showFloatingToast: show } });
  }

  async function handleResetDefault() {
    await patch({
      shortcuts: {
        togglePause: "CommandOrControl+Shift+M",
        snooze10min: "CommandOrControl+Shift+S",
        panicStop: "CommandOrControl+Shift+Escape",
        showFloatingToast: true,
      },
    });
    try {
      await invoke("sync_shortcuts");
    } catch (e) {
      console.error("falha ao sincronizar atalhos", e);
    }
  }

  async function handleTestToast() {
    try {
      await invoke("test_floating_toast");
    } catch (e) {
      console.error("falha ao testar toast flutuante", e);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Lista de Atalhos Globais */}
      <div className="flex flex-col gap-3">
        <ShortcutRow
          label={t.shortcuts.togglePause}
          description="Pausa ou retoma a detecção do microfone sem abrir o aplicativo."
          value={shortcuts.togglePause ?? "CommandOrControl+Shift+M"}
          isMac={isMac}
          onChange={(val) => updateShortcut("togglePause", val)}
        />

        <ShortcutRow
          label={t.shortcuts.snooze10min}
          description="Suspende alertas e monitoramento por 10 minutos (retoma sozinho)."
          value={shortcuts.snooze10min ?? "CommandOrControl+Shift+S"}
          isMac={isMac}
          onChange={(val) => updateShortcut("snooze10min", val)}
        />

        <ShortcutRow
          label={t.shortcuts.panicStop}
          description="Corta qualquer alerta visual e som tocando instantaneamente."
          value={shortcuts.panicStop ?? "CommandOrControl+Shift+Escape"}
          isMac={isMac}
          onChange={(val) => updateShortcut("panicStop", val)}
        />
      </div>

      {/* 2. Opção de Notificação Flutuante (HUD Toast) */}
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/30">
              <Sparkles size={15} />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-text">
                Notificação Flutuante na Tela (HUD)
              </span>
              <p className="text-xs text-muted">
                Exibe um aviso discreto sobre jogos e aplicativos em tela cheia ao ativar,
                pausar ou colocar o FalaBaixo em soneca via atalhos globais.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleTestToast}
              className="btn-ghost px-2.5 py-1 text-xs"
              title="Testar como o aviso flutuante aparece na tela"
            >
              <Eye size={12} />
              Testar aviso
            </button>

            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                checked={shortcuts.showFloatingToast ?? true}
                onChange={(e) => toggleFloatingToast(e.target.checked)}
                className="peer sr-only"
              />
              <div className="peer h-5 w-9 rounded-full bg-borderStrong after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:border after:border-border after:bg-text after:transition-all after:content-[''] peer-checked:bg-accent peer-checked:after:translate-x-full peer-checked:after:border-white" />
            </label>
          </div>
        </div>
      </div>

      {/* 3. Ações e Dicas */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span>Os atalhos funcionam globalmente, mesmo com jogos em foco.</span>

        <button
          onClick={handleResetDefault}
          className="btn-ghost text-xs"
          title="Restaurar atalhos originais"
        >
          <RotateCcw size={12} />
          Restaurar padrões
        </button>
      </div>
    </div>
  );
}
