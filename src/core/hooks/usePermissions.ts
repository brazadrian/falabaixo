import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export type MicPermission = "not_determined" | "restricted" | "denied" | "granted" | "unknown" | "no_device";

interface PermissionStatus {
  microphone: MicPermission;
}

/** Consulta e observa a permissão de microfone (GOAL §11), com polling de 5s
 * enquanto a tela de permissões estiver visível, como pedido na spec. */
export function usePermissions(poll = false) {
  const [status, setStatus] = useState<MicPermission>("unknown");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const res = await invoke<PermissionStatus>("check_permissions");
    setStatus(res.microphone);
    return res.microphone;
  }, []);

  const request = useCallback(async () => {
    setLoading(true);
    try {
      const res = await invoke<PermissionStatus>("request_microphone_permission");
      setStatus(res.microphone);
      return res.microphone;
    } finally {
      setLoading(false);
    }
  }, []);

  const openSettings = useCallback(async () => {
    await invoke("open_permission_settings", { kind: "microphone" });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!poll) return;
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [poll, refresh]);

  return { status, loading, refresh, request, openSettings };
}
