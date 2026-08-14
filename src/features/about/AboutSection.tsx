import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useConfigStore } from "@/core/store/configStore";
import { getDictionary } from "@/core/i18n";
import { Logo } from "@/core/brand/Logo";
import { Download, RotateCcw, ShieldCheck, RefreshCw, CheckCircle2, ExternalLink } from "lucide-react";
import { openReleasePage } from "@/features/updates/UpdateBanner";
import type { useUpdater } from "@/features/updates/useUpdater";

interface Props {
  updater: ReturnType<typeof useUpdater>;
}

export function AboutSection({ updater }: Props) {
  const t = getDictionary("pt-BR");
  const reset = useConfigStore((s) => s.reset);
  // A versão vinha escrita à mão no JSX e já estava defasada do Cargo.toml;
  // agora vem do binário, que é a única fonte que não pode mentir.
  const [version, setVersion] = useState<string | null>(null);
  const [checkedNow, setCheckedNow] = useState(false);

  useEffect(() => {
    invoke<string>("get_app_version")
      .then(setVersion)
      .catch(() => setVersion(null));
  }, []);

  async function exportConfig() {
    try {
      const path = await invoke<string>("export_config");
      console.log("config exportada em", path);
    } catch (e) {
      console.error("falha ao exportar config", e);
    }
  }

  async function checkNow() {
    setCheckedNow(false);
    await updater.check(true);
    setCheckedNow(true);
  }

  const checking = updater.phase === "checking";
  const upToDate = checkedNow && updater.info && !updater.info.hasUpdate;

  return (
    <div className="flex flex-col gap-5 text-sm">
      {/* Brand Header */}
      <div className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-elevated/30 p-5">
        <Logo size="lg" showTagline={true} />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-full bg-accent/15 px-2.5 py-0.5 font-semibold text-accent">
            {t.about.version} {version ?? "—"}
          </span>
          <span className="font-mono text-faint">com.jcbarros.falabaixo</span>
        </div>
      </div>

      {/* Atualizações */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-border/60 bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-sm font-semibold text-text">Atualizações</span>
            <p className="text-xs text-muted">
              O FalaBaixo checa o GitHub uma vez por dia ao abrir e avisa aqui se houver
              versão nova.
            </p>
          </div>
          <button
            type="button"
            onClick={checkNow}
            disabled={checking}
            className="btn-ghost flex items-center gap-1.5 border border-border text-xs disabled:opacity-60"
          >
            <RefreshCw size={13} className={checking ? "animate-spin" : ""} />
            {checking ? "Verificando…" : "Verificar atualizações"}
          </button>
        </div>

        {upToDate && (
          <p className="flex items-center gap-1.5 text-xs text-ok">
            <CheckCircle2 size={13} />
            Você já está na versão mais recente ({updater.info?.latestVersion}).
          </p>
        )}
        {updater.info?.hasUpdate && (
          <button
            type="button"
            onClick={() => openReleasePage(updater.info!.releaseUrl)}
            className="flex items-center gap-1.5 self-start text-xs font-medium text-accent hover:underline"
          >
            <ExternalLink size={12} />
            Ver as novidades da {updater.info.latestVersion}
          </button>
        )}
        {updater.phase === "error" && updater.error && (
          <p className="text-xs text-danger">{updater.error}</p>
        )}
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
