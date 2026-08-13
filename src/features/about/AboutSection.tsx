import { invoke } from "@tauri-apps/api/core";
import { useConfigStore } from "@/core/store/configStore";
import { getDictionary } from "@/core/i18n";
import { Logo } from "@/core/brand/Logo";
import { Download, RotateCcw, ShieldCheck } from "lucide-react";

export function AboutSection() {
  const t = getDictionary("pt-BR");
  const reset = useConfigStore((s) => s.reset);

  async function exportConfig() {
    try {
      const path = await invoke<string>("export_config");
      console.log("config exportada em", path);
    } catch (e) {
      console.error("falha ao exportar config", e);
    }
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      {/* Brand Header */}
      <div className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-elevated/30 p-5">
        <Logo size="lg" showTagline={true} />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-full bg-accent/15 px-2.5 py-0.5 font-semibold text-accent">
            {t.about.version} 0.1.0 (Produção)
          </span>
          <span className="font-mono text-faint">com.jcbarros.falabaixo</span>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-surface p-4">
        <ShieldCheck size={20} className="shrink-0 text-ok mt-0.5" />
        <p className="text-xs leading-relaxed text-muted">{t.about.privacyNote}</p>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={exportConfig}
          className="btn-ghost flex items-center gap-1.5"
        >
          <Download size={14} />
          {t.about.exportConfig}
        </button>
        <button
          type="button"
          onClick={() => reset()}
          className="btn-danger flex items-center gap-1.5"
        >
          <RotateCcw size={14} />
          {t.about.resetConfig}
        </button>
      </div>
    </div>
  );
}
