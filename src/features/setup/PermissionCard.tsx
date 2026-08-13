import { Mic, ExternalLink, RefreshCw, Check, X, AlertTriangle, HelpCircle } from "lucide-react";
import { usePermissions } from "@/core/hooks/usePermissions";
import { OS_LABEL, usePlatform } from "@/core/hooks/usePlatform";
import { getDictionary } from "@/core/i18n";

const STATE_LABEL: Record<string, string> = {
  granted: "Concedido",
  denied: "Negado",
  not_determined: "Aguardando",
  restricted: "Restrito",
  unknown: "Verificando…",
  no_device: "Sem microfone",
};

const STATE_STYLE: Record<string, string> = {
  granted: "border-ok/40 bg-ok/10 text-ok",
  denied: "border-danger/40 bg-danger/10 text-danger",
  not_determined: "border-warn/40 bg-warn/10 text-warn",
  restricted: "border-border bg-elevated text-muted",
  unknown: "border-border bg-elevated text-muted",
  no_device: "border-danger/40 bg-danger/10 text-danger",
};

const STATE_ICON: Record<string, typeof Check> = {
  granted: Check,
  denied: X,
  not_determined: AlertTriangle,
  restricted: HelpCircle,
  unknown: HelpCircle,
  no_device: X,
};

interface Props {
  permissions?: ReturnType<typeof usePermissions>;
}

/** GOAL §11.3: card de permissão com os 4 estados visuais + passos e
 * particularidades específicos do sistema operacional detectado. */
export function PermissionCard({ permissions }: Props) {
  const owned = usePermissions(permissions ? false : true);
  const { status, loading, request, openSettings, refresh } = permissions ?? owned;
  const os = usePlatform();
  const t = getDictionary("pt-BR");
  const p = t.permissions;
  const StateIcon = STATE_ICON[status] ?? HelpCircle;
  const needsManualGrant = status === "denied" || status === "restricted";

  return (
    <div className="rounded-xl2 border border-border bg-elevated/40 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-elevated text-muted">
            <Mic size={16} aria-hidden />
          </span>
          <div>
            <h3 className="font-medium">{p.micTitle}</h3>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted">{p.micWhy}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
            STATE_STYLE[status] ?? STATE_STYLE.unknown
          }`}
        >
          <StateIcon size={12} strokeWidth={3} aria-hidden />
          {STATE_LABEL[status] ?? status}
        </span>
      </div>

      {status === "not_determined" && (
        <button onClick={request} disabled={loading} className="btn-primary mt-4">
          {p.grant}
        </button>
      )}

      {needsManualGrant && (
        <div className="mt-4 rounded-xl2 border border-border bg-elevated p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">
            {OS_LABEL[os]}
          </p>
          <ol className="mt-2 space-y-1.5 text-sm text-muted">
            {p.steps[os].map((step, i) => (
              <li key={step} className="flex gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-border text-[10px] font-semibold text-text">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={openSettings} className="btn-ghost">
              <ExternalLink size={14} aria-hidden />
              {p.openSettings}
            </button>
            <button onClick={refresh} className="btn-ghost">
              <RefreshCw size={14} aria-hidden />
              {p.recheck}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">
            {p.osNotesTitle} · {OS_LABEL[os]}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted">
            {p.notes[os].map((note) => (
              <li key={note} className="flex gap-2">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
                {note}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">
            {p.notNeededTitle}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {p.notNeeded.map((item) => (
              <span key={item} className="chip">
                <X size={11} strokeWidth={3} aria-hidden className="text-faint" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
