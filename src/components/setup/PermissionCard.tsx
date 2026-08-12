import { usePermissions } from "../../hooks/usePermissions";

const STATE_LABEL: Record<string, string> = {
  granted: "CONCEDIDO ✓",
  denied: "NEGADO",
  not_determined: "AGUARDANDO",
  restricted: "RESTRITO",
  unknown: "VERIFICANDO…",
  no_device: "SEM MICROFONE",
};

const STATE_COLOR: Record<string, string> = {
  granted: "text-ok",
  denied: "text-danger",
  not_determined: "text-warn",
  restricted: "text-muted",
  unknown: "text-muted",
  no_device: "text-danger",
};

/** GOAL §11.3: card de permissão com os 4 estados visuais + tutorial passo a passo. */
export function PermissionCard() {
  const { status, loading, request, openSettings, refresh } = usePermissions(true);

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="font-medium">🎤 Acesso ao microfone</span>
        <span className={`text-sm font-semibold ${STATE_COLOR[status] ?? "text-muted"}`}>
          {STATE_LABEL[status] ?? status}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Necessário para medir o volume da sua voz. O áudio nunca é gravado nem enviado para
        nenhum lugar.
      </p>

      {status === "not_determined" && (
        <button
          onClick={request}
          disabled={loading}
          className="mt-3 rounded-md border border-ok px-3 py-1.5 text-sm text-ok hover:bg-ok/10"
        >
          Permitir microfone
        </button>
      )}

      {(status === "denied" || status === "restricted") && (
        <div className="mt-3 space-y-2 text-sm">
          <p>
            1. Nos Ajustes que abrirem, vá em <b>Privacidade e Segurança → Microfone</b>
            <br />
            2. Ative a chave ao lado de <b>FalaBaixo</b>
            <br />
            3. Volte aqui — a permissão será detectada automaticamente
          </p>
          <div className="flex gap-2">
            <button
              onClick={openSettings}
              className="rounded-md border border-border px-3 py-1.5 hover:border-muted"
            >
              Abrir Ajustes ⧉
            </button>
            <button
              onClick={refresh}
              className="rounded-md border border-border px-3 py-1.5 hover:border-muted"
            >
              Verificar novamente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
