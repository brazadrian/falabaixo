import { useConfigStore } from "../../store/configStore";
import { getDictionary } from "../../i18n";

export function ProfileManager() {
  const config = useConfigStore((s) => s.config);
  const patch = useConfigStore((s) => s.patch);
  const t = getDictionary("pt-BR");
  if (!config) return null;

  return (
    <div className="flex flex-col gap-2">
      {config.profiles.map((profile) => {
        const isActive = profile.id === config.activeProfileId;
        return (
          <div
            key={profile.id}
            className="flex items-center justify-between rounded-md border border-border px-3 py-2"
          >
            <div>
              <div className="text-sm font-medium">{profile.name}</div>
              <div className="text-xs text-muted">Intensidade {profile.intensity}</div>
            </div>
            {isActive ? (
              <span className="rounded bg-ok/10 px-2 py-1 text-xs text-ok">{t.profiles.active}</span>
            ) : (
              <button
                onClick={() => patch({ activeProfileId: profile.id })}
                className="rounded-md border border-border px-2 py-1 text-xs hover:border-muted"
              >
                {t.profiles.activate}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
