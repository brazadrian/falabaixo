import { Download, ExternalLink, RefreshCw, X } from "lucide-react";
import type { UpdatePhase, UpdateInfo } from "./useUpdater";

interface Props {
  info: UpdateInfo | null;
  phase: UpdatePhase;
  progress: { downloaded: number; total: number; percent: number } | null;
  error: string | null;
  dismissed: boolean;
  onDismiss: () => void;
  onInstall: () => void;
}

function mb(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Faixa discreta de "tem versão nova", com download e barra de progresso. */
export function UpdateBanner({
  info,
  phase,
  progress,
  error,
  dismissed,
  onDismiss,
  onInstall,
}: Props) {
  const busy = phase === "downloading" || phase === "installing";
  if (!info?.hasUpdate || (dismissed && !busy)) return null;

  return (
    <div className="flex flex-col gap-2 rounded-xl2 border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Download size={15} className="shrink-0 text-accent" />
          <span className="text-text">
            Versão <strong>{info.latestVersion}</strong> disponível — você está na{" "}
            {info.currentVersion}.
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Sem instalador para esta plataforma no release, resta a página. */}
          {info.assetUrl && (
            <button
              type="button"
              onClick={onInstall}
              disabled={busy}
              className="btn-primary flex items-center gap-1.5 text-xs disabled:opacity-70"
            >
              {busy ? (
                <RefreshCw size={13} className="animate-spin" />
              ) : (
                <Download size={13} />
              )}
              {phase === "downloading"
                ? `Baixando… ${progress?.percent ?? 0}%`
                : phase === "installing"
                  ? info.canAutoInstall
                    ? "Abrindo o instalador…"
                    : "Abrindo o arquivo…"
                  : info.canAutoInstall
                    ? "Atualizar agora"
                    : "Baixar atualização"}
            </button>
          )}

          <button
            type="button"
            onClick={() => openReleasePage(info.releaseUrl)}
            className="btn-ghost flex items-center gap-1.5 border border-border text-xs"
          >
            <ExternalLink size={13} />
            Ver novidades
          </button>

          {!busy && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dispensar aviso de atualização"
              className="shrink-0 opacity-60 hover:opacity-100"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {phase === "downloading" && (
        <div className="flex flex-col gap-1">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-elevated"
            role="progressbar"
            aria-valuenow={progress?.percent ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-accent transition-[width] duration-200"
              style={{ width: `${progress?.percent ?? 0}%` }}
            />
          </div>
          <span className="text-[11px] text-muted">
            {mb(progress?.downloaded ?? 0)} de {mb(progress?.total || info.assetSize)}
          </span>
        </div>
      )}

      {phase === "installing" && info.canAutoInstall && (
        <p className="text-[11px] text-muted">
          O FalaBaixo vai fechar sozinho para o instalador substituir os arquivos.
        </p>
      )}
      {phase === "installing" && !info.canAutoInstall && (
        <p className="text-[11px] text-muted">
          Arraste o FalaBaixo para a pasta de aplicativos para concluir a atualização.
        </p>
      )}
      {error && <p className="text-[11px] text-danger">{error}</p>}
    </div>
  );
}

export async function openReleasePage(url: string) {
  try {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } catch {
    window.open(url, "_blank");
  }
}
