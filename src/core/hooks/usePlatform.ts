import { useEffect, useState } from "react";
import { platform } from "@tauri-apps/plugin-os";

export type OS = "macos" | "windows" | "linux";

function guessFromBrowser(): OS {
  const ua = navigator.userAgent;
  if (/Win/i.test(ua)) return "windows";
  if (/Mac/i.test(ua)) return "macos";
  return "linux";
}

/** Sistema operacional atual. Usa o plugin-os do Tauri e cai no user agent
 * quando roda fora do runtime nativo (ex.: `vite dev` no navegador). */
export function usePlatform(): OS {
  const [os, setOs] = useState<OS>(guessFromBrowser);

  useEffect(() => {
    try {
      const p = platform();
      if (p === "macos" || p === "windows" || p === "linux") setOs(p);
    } catch {
      // fora do Tauri: mantém o palpite do user agent
    }
  }, []);

  return os;
}

export const OS_LABEL: Record<OS, string> = {
  macos: "macOS",
  windows: "Windows",
  linux: "Linux",
};
