import { useEffect } from "react";
import { useConfigStore } from "../store/configStore";

export type ThemeId = "system" | "dark" | "light" | "oled" | "midnight";

/**
 * Aplica o tema salvo na config ao `<html>`.
 * Para "system", escuta `prefers-color-scheme` e reage em tempo real.
 */
export function useTheme() {
  const theme = useConfigStore((s) => s.config?.theme ?? "dark") as ThemeId;

  useEffect(() => {
    const html = document.documentElement;

    // Ativa classe de transição suave, remove depois de 400ms
    html.classList.add("theme-transition");
    const timer = setTimeout(() => html.classList.remove("theme-transition"), 400);

    html.setAttribute("data-theme", theme);

    return () => clearTimeout(timer);
  }, [theme]);

  // Para o tema "system", escuta mudanças de preferência do OS
  useEffect(() => {
    if (theme !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    function handleChange() {
      // Força re-render — o CSS cuida do resto via media query
      // mas precisamos atualizar o color-scheme para inputs nativos
      document.documentElement.setAttribute("data-theme", "system");
    }

    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [theme]);
}
