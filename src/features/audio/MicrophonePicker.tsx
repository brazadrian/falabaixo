import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Mic, RefreshCw, Activity, CheckCircle2, AlertTriangle, ShieldAlert } from "lucide-react";
import { useConfigStore } from "@/core/store/configStore";
import { useLiveStore } from "@/core/store/liveStore";
import type { AppConfig } from "@/core/types/config";

interface AudioDevice {
  id: string;
  name: string;
  isDefault: boolean;
}

/** Laudo do teste de captura — espelha `audio::devices::InputProbe` no Rust. */
interface InputProbe {
  ok: boolean;
  deviceName: string | null;
  sampleRate: number;
  channels: number;
  sampleFormat: string;
  peakDb: number;
  rmsDb: number;
  samplesSeen: number;
  error: string | null;
  diagnosis: "ok" | "silent" | "no_callback" | "stream_error";
}

const FOLLOW_DEFAULT = "";

/** Escolha do microfone de captura, com teste que diz por que não há som.
 *
 * O backend já listava dispositivos, mas nada na interface chamava
 * `list_input_devices`: quem tivesse mais de um microfone (ou o padrão errado
 * no Windows) não tinha como trocar. */
export function MicrophonePicker() {
  const config = useConfigStore((s) => s.config);
  const monitoring = useLiveStore((s) => s.monitoring);

  const [devices, setDevices] = useState<AudioDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [probe, setProbe] = useState<InputProbe | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const followDefault = config?.audio.autoFollowDefaultDevice ?? true;
  const selected = followDefault ? FOLLOW_DEFAULT : config?.audio.inputDeviceId ?? FOLLOW_DEFAULT;

  const refresh = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      setDevices(await invoke<AudioDevice[]>("list_input_devices"));
    } catch (e) {
      setListError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function selectDevice(deviceId: string) {
    setSaveError(null);
    setProbe(null);
    try {
      // `set_input_device` grava e reabre o stream; a config volta do backend
      // já normalizada, então a store recebe a verdade em vez de um palpite.
      const saved = await invoke<AppConfig>("set_input_device", {
        deviceId: deviceId === FOLLOW_DEFAULT ? null : deviceId,
      });
      useConfigStore.setState({ config: saved });
    } catch (e) {
      setSaveError(String(e));
    }
  }

  async function runTest() {
    setTesting(true);
    setProbe(null);
    try {
      setProbe(
        await invoke<InputProbe>("test_input_device", {
          deviceId: selected === FOLLOW_DEFAULT ? null : selected,
          durationMs: 2500,
        }),
      );
    } catch (e) {
      setProbe({
        ok: false,
        deviceName: null,
        sampleRate: 0,
        channels: 0,
        sampleFormat: "",
        peakDb: -140,
        rmsDb: -140,
        samplesSeen: 0,
        error: String(e),
        diagnosis: "stream_error",
      });
    } finally {
      setTesting(false);
    }
  }

  const missingSaved =
    !followDefault &&
    !!config?.audio.inputDeviceId &&
    !loading &&
    devices.length > 0 &&
    !devices.some((d) => d.id === config.audio.inputDeviceId);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-elevated/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mic size={15} className="text-accent" />
          <div>
            <span className="text-sm font-semibold text-text">Microfone de entrada</span>
            <p className="text-xs text-muted">
              De qual dispositivo o FalaBaixo escuta o seu volume
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="btn-ghost flex items-center gap-1.5 border border-border text-xs"
          disabled={loading}
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Atualizar lista
        </button>
      </div>

      <select
        value={selected}
        onChange={(e) => selectDevice(e.target.value)}
        aria-label="Microfone de entrada"
        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text"
      >
        <option value={FOLLOW_DEFAULT}>
          Seguir o microfone padrão do sistema (recomendado)
        </option>
        {devices.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
            {d.isDefault ? " — padrão do sistema" : ""}
          </option>
        ))}
      </select>

      {missingSaved && (
        <p className="flex items-start gap-1.5 text-xs text-warn">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          O microfone salvo (<strong>{config?.audio.inputDeviceId}</strong>) não está conectado.
          Enquanto isso o app captura pelo padrão do sistema.
        </p>
      )}
      {listError && <p className="text-xs text-danger">Falha ao listar microfones: {listError}</p>}
      {saveError && <p className="text-xs text-danger">Falha ao trocar de microfone: {saveError}</p>}
      {!loading && devices.length === 0 && !listError && (
        <p className="text-xs text-warn">
          Nenhum microfone encontrado. Conecte um dispositivo de entrada e clique em Atualizar lista.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={runTest}
          disabled={testing}
          className="btn-ghost flex items-center gap-1.5 border border-border text-xs disabled:opacity-60"
        >
          <Activity size={13} className={testing ? "animate-pulse" : ""} />
          {testing ? "Ouvindo por 2,5s… fale agora" : "Testar captura do microfone"}
        </button>
        {monitoring && (
          <span className="text-[11px] text-faint">
            Trocar o microfone reinicia o monitoramento na hora.
          </span>
        )}
      </div>

      {probe && <ProbeReport probe={probe} />}
    </div>
  );
}

/** Traduz o laudo técnico em uma causa provável e no próximo passo. */
function ProbeReport({ probe }: { probe: InputProbe }) {
  const isWindows = navigator.userAgent.includes("Windows");

  if (probe.diagnosis === "ok") {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-ok/40 bg-ok/10 p-3 text-xs text-ok">
        <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold">Captura funcionando.</p>
          <p className="mt-0.5 text-muted">
            {probe.deviceName} · {probe.sampleRate} Hz · {probe.channels} canal(is) ·{" "}
            {probe.sampleFormat} · pico {probe.peakDb.toFixed(1)} dBFS
          </p>
        </div>
      </div>
    );
  }

  const detail =
    probe.diagnosis === "silent" ? (
      <>
        O dispositivo <strong>{probe.deviceName}</strong> abriu e entregou{" "}
        {probe.samplesSeen.toLocaleString("pt-BR")} amostras, mas todas em silêncio absoluto.
        Isso quase sempre é o microfone mudo no sistema, o dispositivo errado selecionado acima
        {isWindows
          ? ", ou o Windows bloqueando o acesso em Configurações › Privacidade › Microfone (a opção “Permitir que os aplicativos da área de trabalho acessem o microfone”)."
          : "."}
      </>
    ) : probe.diagnosis === "no_callback" ? (
      <>
        O dispositivo <strong>{probe.deviceName}</strong> aceitou abrir o stream, mas não enviou
        nenhuma amostra em 2,5s. Costuma ser driver travado — desconecte e reconecte o microfone,
        ou escolha outro dispositivo acima.
      </>
    ) : (
      <>Não foi possível abrir o microfone: {probe.error ?? "erro desconhecido"}</>
    );

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3 text-xs text-warn">
      <div className="flex items-start gap-2">
        <ShieldAlert size={14} className="mt-0.5 shrink-0" />
        <p>{detail}</p>
      </div>
      <button
        type="button"
        onClick={() => invoke("open_permission_settings", { kind: "microphone" })}
        className="self-start rounded-md border border-warn/50 px-2 py-1 font-medium hover:bg-warn/15"
      >
        Abrir as configurações de microfone do sistema
      </button>
    </div>
  );
}
