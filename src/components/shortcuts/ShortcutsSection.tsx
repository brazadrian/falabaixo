import { useConfigStore } from "../../store/configStore";
import { getDictionary } from "../../i18n";

export function ShortcutsSection() {
  const config = useConfigStore((s) => s.config);
  const patch = useConfigStore((s) => s.patch);
  const t = getDictionary("pt-BR");
  if (!config) return null;
  const { shortcuts } = config;

  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex items-center justify-between gap-3">
        <span>{t.shortcuts.togglePause}</span>
        <input
          value={shortcuts.togglePause ?? ""}
          onChange={(e) => patch({ shortcuts: { togglePause: e.target.value } })}
          className="w-48 rounded border border-border bg-bg px-2 py-1 text-right"
        />
      </label>
      <label className="flex items-center justify-between gap-3">
        <span>{t.shortcuts.snooze10min}</span>
        <input
          value={shortcuts.snooze10min ?? ""}
          onChange={(e) => patch({ shortcuts: { snooze10min: e.target.value } })}
          className="w-48 rounded border border-border bg-bg px-2 py-1 text-right"
        />
      </label>
      <label className="flex items-center justify-between gap-3">
        <span>{t.shortcuts.panicStop}</span>
        <input
          value={shortcuts.panicStop ?? ""}
          onChange={(e) => patch({ shortcuts: { panicStop: e.target.value } })}
          className="w-48 rounded border border-border bg-bg px-2 py-1 text-right"
        />
      </label>
    </div>
  );
}
