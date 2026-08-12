import { invoke } from "@tauri-apps/api/core";
import { useConfigStore } from "../../store/configStore";
import { getDictionary } from "../../i18n";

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
    <div className="flex flex-col gap-3 text-sm">
      <p className="text-muted">
        {t.about.version} 0.1.0 · com.jcbarros.falabaixo
      </p>
      <p className="text-muted">{t.about.privacyNote}</p>
      <div className="flex gap-2">
        <button
          onClick={exportConfig}
          className="rounded-md border border-border px-3 py-1.5 hover:border-muted"
        >
          {t.about.exportConfig}
        </button>
        <button
          onClick={() => reset()}
          className="rounded-md border border-danger px-3 py-1.5 text-danger hover:bg-danger/10"
        >
          {t.about.resetConfig}
        </button>
      </div>
    </div>
  );
}
