import { useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Volume2,
  VolumeX,
  Upload,
  Play,
  Trash2,
  FileAudio,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Plus,
  Music,
  Check,
  X,
} from "lucide-react";
import type { CustomSoundEntry, SoundModel } from "@/core/types/config";
import { getDictionary } from "@/core/i18n";
import { useConfigStore } from "@/core/store/configStore";

interface Props {
  value: SoundModel;
  volume: number;
  customPath?: string | null;
  onChange: (model: SoundModel) => void;
  onVolumeChange: (volume: number) => void;
  onCustomPathChange: (path: string | null) => void;
}

export function SoundModelPicker({
  value,
  volume,
  customPath = null,
  onChange,
  onVolumeChange,
  onCustomPathChange,
}: Props) {
  const t = getDictionary("pt-BR");
  const config = useConfigStore((s) => s.config);
  const patch = useConfigStore((s) => s.patch);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [lastVolume, setLastVolume] = useState<number>(volume > 0 ? volume : 50);

  const customSoundsList: CustomSoundEntry[] = config?.audio?.customSounds || [];

  async function playSound(model: SoundModel, path: string | null = customPath, targetVolume: number = volume) {
    try {
      await invoke("test_sound_alert", {
        model,
        volume: targetVolume,
        customPath: model === "custom" ? path : null,
      });
    } catch (e) {
      console.error("falha ao testar som", e);
    }
  }

  function toggleMute() {
    if (volume === 0) {
      const restored = lastVolume > 0 ? lastVolume : 50;
      onVolumeChange(restored);
    } else {
      setLastVolume(volume);
      onVolumeChange(0);
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    // Limpa o nome do arquivo para usar como sugestão de título
    const cleanName = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[_-]/g, " ")
      .trim();
    setCustomTitle(cleanName || "Som Personalizado");
    setShowAddForm(true);
    setUploadError(null);
    setUploadSuccess(null);
  }

  async function handleSaveNewSound() {
    if (!selectedFile) {
      setUploadError("Nenhum arquivo de áudio selecionado.");
      return;
    }

    const titleToSave = customTitle.trim() || selectedFile.name.replace(/\.[^/.]+$/, "");

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const bytes = Array.from(new Uint8Array(arrayBuffer));

      const savedPath = await invoke<string>("save_custom_sound", {
        filename: selectedFile.name,
        bytes,
      });

      const newEntry: CustomSoundEntry = {
        id: `sound_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: titleToSave,
        filename: selectedFile.name,
        path: savedPath,
        createdAt: new Date().toISOString(),
      };

      const updatedList = [...customSoundsList.filter((s) => s.path !== savedPath), newEntry];

      patch({
        audio: {
          customSounds: updatedList,
        },
      });

      // Ativa imediatamente o novo som para o perfil ativo
      onCustomPathChange(savedPath);
      onChange("custom");

      setUploadSuccess(`Som "${titleToSave}" salvo e ativado com sucesso!`);
      setSelectedFile(null);
      setCustomTitle("");
      setShowAddForm(false);

      // Toca um pequeno teste imediato do som salvo
      await invoke("test_sound_alert", {
        model: "custom",
        volume: volume > 0 ? volume : 50,
        customPath: savedPath,
      });
    } catch (err) {
      setUploadError(String(err));
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleDeleteCustomSound(entry: CustomSoundEntry) {
    try {
      await invoke("delete_custom_sound", { path: entry.path });
    } catch (e) {
      console.error("erro ao deletar arquivo", e);
    }

    const updatedList = customSoundsList.filter((s) => s.id !== entry.id && s.path !== entry.path);

    patch({
      audio: {
        customSounds: updatedList,
      },
    });

    // Se o som deletado era o ativo no perfil
    if (customPath === entry.path) {
      if (updatedList.length > 0) {
        onCustomPathChange(updatedList[0].path);
        onChange("custom");
      } else {
        onCustomPathChange(null);
        onChange("double_beep");
      }
    }

    setUploadSuccess(`"${entry.name}" removido.`);
  }

  function handleSelectCustomSound(entry: CustomSoundEntry) {
    onCustomPathChange(entry.path);
    onChange("custom");
  }

  // Modelos procedurais sem a opção genérica 'custom' (que agora tem sua seção rica)
  const proceduralModels = (Object.keys(t.soundModels) as SoundModel[]).filter(
    (m) => m !== "custom",
  );

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Controle de Volume */}
      <div className="rounded-xl border border-border bg-elevated/40 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-text"
              title={volume === 0 ? "Desmutar som" : "Mutar som"}
            >
              {volume === 0 ? <VolumeX size={18} className="text-danger" /> : <Volume2 size={18} />}
            </button>
            <div>
              <span className="text-sm font-semibold text-text">Volume do Alerta</span>
              <p className="text-xs text-muted">Ajuste o nível sonoro do aviso</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="tabular-nums text-sm font-bold text-text">{volume}%</span>
            <button
              type="button"
              onClick={() => playSound(value, customPath)}
              className="btn-ghost px-2.5 py-1 text-xs"
              title="Testar volume atual"
            >
              Testar volume
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-accent"
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-faint">
          <span>0% (Mudo)</span>
          <span>50%</span>
          <span>100% (Teto de segurança -6 dBFS)</span>
        </div>
      </div>

      {/* 2. Biblioteca de Sons Personalizados (Múltiplos com Título) */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileAudio size={18} className="text-accent" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-text">Sons Personalizados Salvos</h3>
                {customSoundsList.length > 0 && (
                  <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent">
                    {customSoundsList.length} {customSoundsList.length === 1 ? "som" : "sons"}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted">
                Adicione múltiplos arquivos com títulos próprios e escolha qual usar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <Plus size={14} />
            Adicionar Novo Som
          </button>
        </div>

        {/* Input file invisível */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac"
          onChange={handleFileSelected}
          className="hidden"
        />

        {/* Formulário de Adicionar / Nomear Som */}
        {showAddForm && selectedFile && (
          <div className="mt-2 flex flex-col gap-3 rounded-xl border border-accent/40 bg-accent/5 p-4 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-accent">
                Novo Som Personalizado
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setSelectedFile(null);
                  setCustomTitle("");
                }}
                className="text-muted hover:text-text"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text">
                Título / Nome do Som:
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Ex: Alerta de Susto do Discord"
                className="input text-sm"
                autoFocus
              />
              <span className="text-[11px] text-faint">
                Arquivo selecionado: <strong className="text-muted">{selectedFile.name}</strong> ({(selectedFile.size / 1024).toFixed(1)} KB)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveNewSound}
                disabled={uploading || !customTitle.trim()}
                className="btn-primary text-xs"
              >
                {uploading ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Salvando áudio...
                  </>
                ) : (
                  <>
                    <Check size={13} />
                    Salvar e Ativar Som
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setSelectedFile(null);
                  setCustomTitle("");
                }}
                className="btn-ghost text-xs"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {uploadError && (
          <div className="flex items-center gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
            <AlertCircle size={14} className="shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="flex items-center gap-2 rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-xs text-ok">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
        )}

        {/* Lista de Sons Salvos */}
        {customSoundsList.length > 0 ? (
          <div className="mt-1 flex flex-col gap-1.5">
            {customSoundsList.map((item) => {
              const isSelected = value === "custom" && customPath === item.path;

              return (
                <div
                  key={item.id || item.path}
                  onClick={() => handleSelectCustomSound(item)}
                  className={`group flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-all ${
                    isSelected
                      ? "border-accent/60 bg-accent/10 ring-1 ring-accent/40 shadow-sm"
                      : "border-border/60 bg-elevated/20 hover:border-border hover:bg-elevated/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="sound-selection"
                      checked={isSelected}
                      onChange={() => handleSelectCustomSound(item)}
                      className="accent-accent"
                    />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-text">{item.name}</span>
                        {isSelected && (
                          <span className="rounded bg-accent px-1.5 py-0.2 text-[10px] font-bold text-[#0F1113]">
                            Ativo
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-faint">
                        Arquivo: {item.filename || item.path.split(/[/\\]/).pop()}
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => playSound("custom", item.path)}
                      className="btn-ghost flex h-8 w-8 items-center justify-center p-0 text-xs transition-transform active:scale-95"
                      title={`Ouvir ${item.name}`}
                    >
                      <Play size={13} aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomSound(item)}
                      className="btn-danger flex h-8 w-8 items-center justify-center p-0 text-xs transition-transform active:scale-95"
                      title={`Excluir ${item.name}`}
                    >
                      <Trash2 size={13} aria-hidden />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          !showAddForm && (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 p-6 text-center">
              <Music size={24} className="text-faint" />
              <p className="text-xs font-medium text-muted">
                Nenhum som personalizado salvo ainda.
              </p>
              <p className="text-[11px] text-faint">
                Envie seus próprios áudios (MP3, WAV, OGG, FLAC) com títulos personalizados.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-ghost mt-1 flex items-center gap-1.5 text-xs border-border"
              >
                <Upload size={13} />
                Escolher Arquivo de Áudio
              </button>
            </div>
          )
        )}
      </div>

      {/* 3. Seleção de Modelos Procedurais Padrão */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-faint">
          Sons Padrão do Sistema
        </span>

        <div className="flex flex-col gap-1.5">
          {proceduralModels.map((model) => {
            const isSelected = value === model;

            return (
              <div
                key={model}
                onClick={() => onChange(model)}
                className={`group flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-all ${
                  isSelected
                    ? "border-accent/40 bg-elevated text-text shadow-sm"
                    : "border-border/60 bg-surface hover:border-border hover:bg-elevated/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="sound-selection"
                    checked={isSelected}
                    onChange={() => onChange(model)}
                    className="accent-accent"
                  />
                  <span className="text-sm font-medium text-text">
                    {t.soundModels[model]}
                  </span>
                </div>

                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => playSound(model)}
                    className="btn-ghost flex h-7 w-7 items-center justify-center p-0 text-xs transition-transform active:scale-95"
                    title={`Ouvir ${t.soundModels[model]}`}
                  >
                    <Play size={12} aria-hidden />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
