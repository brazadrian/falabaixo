import { useAppError } from "@/core/hooks/useAppError";

export function ErrorBanner() {
  const { error, dismiss } = useAppError();
  if (!error) return null;

  return (
    <div
      role="alert"
      className={`flex items-center justify-between gap-3 rounded-xl2 border px-4 py-2.5 text-sm ${
        error.recoverable
          ? "border-warn/40 bg-warn/10 text-warn"
          : "border-danger/40 bg-danger/10 text-danger"
      }`}
    >
      <span>{error.message}</span>
      <button onClick={dismiss} className="shrink-0 opacity-70 hover:opacity-100" aria-label="Fechar aviso">
        ✕
      </button>
    </div>
  );
}
