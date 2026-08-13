import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { AppConfig, DeepPartial, Profile } from "../types/config";

interface ConfigState {
  config: AppConfig | null;
  loaded: boolean;
  saveIndicator: "idle" | "saving" | "saved";
  load: () => Promise<void>;
  patch: (patch: DeepPartial<AppConfig>) => void;
  patchActiveProfile: (patch: DeepPartial<Profile>) => void;
  reset: () => Promise<void>;
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPatch: DeepPartial<AppConfig> = {};

/** Aplica mudanças na hora ao estado local, mas escreve em disco com
 * debounce de 250ms (GOAL §13.2: "Feedback imediato... debounce de 250ms"). */
function deepMerge<T>(base: T, patch: DeepPartial<T>): T {
  if (typeof base !== "object" || base === null || typeof patch !== "object" || patch === null) {
    return patch as T;
  }
  const result: any = Array.isArray(base) ? [...(base as any)] : { ...(base as any) };
  for (const key of Object.keys(patch)) {
    const patchValue = (patch as any)[key];
    result[key] =
      patchValue && typeof patchValue === "object" && !Array.isArray(patchValue) && key in result
        ? deepMerge(result[key], patchValue)
        : patchValue;
  }
  return result;
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  config: null,
  loaded: false,
  saveIndicator: "idle",

  load: async () => {
    const config = await invoke<AppConfig>("get_config");
    set({ config, loaded: true });

    listen<AppConfig>("config://changed", (event) => {
      set({ config: event.payload });
    });
  },

  patch: (patch) => {
    const current = get().config;
    if (!current) return;

    set({ config: deepMerge(current, patch), saveIndicator: "saving" });
    pendingPatch = deepMerge(pendingPatch, patch as any);

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      const toSend = pendingPatch;
      pendingPatch = {};
      try {
        const saved = await invoke<AppConfig>("set_config", { patch: toSend });
        set({ config: saved, saveIndicator: "saved" });
        setTimeout(() => set({ saveIndicator: "idle" }), 1500);
      } catch (e) {
        console.error("falha ao salvar config", e);
        set({ saveIndicator: "idle" });
      }
    }, 250);
  },

  patchActiveProfile: (profilePatch) => {
    const current = get().config;
    if (!current) return;
    const profiles = current.profiles.map((p) =>
      p.id === current.activeProfileId ? deepMerge(p, profilePatch) : p,
    );
    get().patch({ profiles } as DeepPartial<AppConfig>);
  },

  reset: async () => {
    const config = await invoke<AppConfig>("reset_config");
    set({ config });
  },
}));
