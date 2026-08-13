import { useConfigStore } from "@/core/store/configStore";
import { getDictionary } from "@/core/i18n";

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
            className="flex items-center justify-between rounded-xl2 border border-border bg-elevated/40 px-3 py-2.5"
          >
            <div>
              <div className="text-sm font-medium">{profile.name}</div>
              <div className="text-xs text-faint">Intensidade {profile.intensity}</div>
            </div>
            {isActive ? (
              <span className="rounded-full border border-ok/40 bg-ok/10 px-2.5 py-1 text-xs font-semibold text-ok">
                {t.profiles.active}
              </span>
            ) : (
              <button
                onClick={() => patch({ activeProfileId: profile.id })}
                className="btn-ghost px-2 py-1 text-xs"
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
