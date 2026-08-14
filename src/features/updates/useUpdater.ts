import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  notes: string;
  releaseUrl: string;
  assetUrl: string | null;
  assetName: string | null;
  assetSize: number;
  canAutoInstall: boolean;
}

interface DownloadProgress {
  downloaded: number;
  total: number;
  percent: number;
}

export type UpdatePhase = "idle" | "checking" | "downloading" | "installing" | "error";

const LAST_CHECK_KEY = "falabaixo:lastUpdateCheck";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** Checagem de atualização no GitHub Releases.
 *
 * Automática uma vez por dia ao abrir (o carimbo fica no `localStorage`, não na
 * config, para não sujar o arquivo que o usuário exporta) e manual pelo botão
 * em Sobre. */
export function useUpdater() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [phase, setPhase] = useState<UpdatePhase>("idle");
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const autoChecked = useRef(false);

  useEffect(() => {
    const unlisten = listen<DownloadProgress>("update://progress", (e) => setProgress(e.payload));
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  const check = useCallback(async (manual: boolean) => {
    setPhase("checking");
    setError(null);
    try {
      const result = await invoke<UpdateInfo>("check_for_update");
      setInfo(result);
      if (result.hasUpdate) setDismissed(false);
      localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
      setPhase("idle");
      return result;
    } catch (e) {
      // Sem internet é o caso comum e não merece alarde: só a checagem manual
      // mostra o erro, a automática falha em silêncio.
      setPhase(manual ? "error" : "idle");
      if (manual) setError(String(e));
      return null;
    }
  }, []);

  useEffect(() => {
    if (autoChecked.current) return;
    autoChecked.current = true;
    const last = Number(localStorage.getItem(LAST_CHECK_KEY) ?? 0);
    if (Date.now() - last > ONE_DAY_MS) void check(false);
  }, [check]);

  const install = useCallback(async () => {
    if (!info?.assetUrl || !info.assetName) return;
    setError(null);
    setProgress({ downloaded: 0, total: info.assetSize, percent: 0 });
    setPhase("downloading");
    try {
      const path = await invoke<string>("download_update", {
        url: info.assetUrl,
        fileName: info.assetName,
      });
      setPhase("installing");
      await invoke("install_update", { path });
    } catch (e) {
      setPhase("error");
      setError(String(e));
    }
  }, [info]);

  return {
    info,
    phase,
    progress,
    error,
    dismissed,
    dismiss: () => setDismissed(true),
    check,
    install,
  };
}
