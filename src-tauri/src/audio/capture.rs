use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc;
use std::sync::Arc;
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{Sample, SampleFormat};
use parking_lot::Mutex;
use ringbuf::traits::{Consumer, Observer, Producer, Split};
use ringbuf::HeapRb;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use super::analyzer::{Analyzer, AnalyzerConfig};
use crate::alerts::{overlay as alert_overlay, AlertAudio, SoundModel};
use crate::detector::{DetectionConfig, DetectorEngine, DetectorState, EngineEvent};

const RING_CAPACITY_SAMPLES: usize = 48_000 * 2; // ~2s de margem
const EVENT_THROTTLE_HZ: u32 = 20;
/// GOAL §15: "Stream travado (sem callback por > 3 s)" -> watchdog recria o stream.
const WATCHDOG_STALL_TIMEOUT: Duration = Duration::from_secs(3);
const MAX_CONSECUTIVE_FAILURES: u32 = 3;
const RETRY_BACKOFF: Duration = Duration::from_secs(2);
/// Precisa cobrir todas as tentativas de `supervise` + margem, senão `start`
/// desiste antes de receber o erro real e reporta um genérico no lugar.
const START_READY_TIMEOUT: Duration = Duration::from_secs(
    (MAX_CONSECUTIVE_FAILURES as u64) * 2 + 4, // RETRY_BACKOFF é 2s
);
/// Abaixo disso o bloco é zero binário, não "ambiente quieto": um quarto em
/// silêncio com o mic aberto fica na casa dos -70 dBFS.
const DIGITAL_SILENCE_DB: f32 = -110.0;
const SILENCE_ALERT_AFTER: Duration = Duration::from_secs(10);
const SILENT_INPUT_MESSAGE: &str =
    "O microfone está aberto mas não chega nenhum som (silêncio absoluto). \
     Confira se o dispositivo selecionado em Detecção é o certo e, no Windows, \
     se 'Permitir que os aplicativos da área de trabalho acessem o microfone' \
     está ligado em Configurações › Privacidade › Microfone.";

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AudioLevelEvent {
    pub level: u8,
    pub peak: u8,
    pub db: f32,
    pub noise_floor: f32,
    pub is_voice: bool,
}

/// Guarda o estado runtime do monitoramento.
///
/// `cpal::Stream` não é `Send`/`Sync` em todas as plataformas, então ele nunca
/// atravessa uma fronteira de thread: é criado e mantido vivo dentro da própria
/// thread de áudio, que fica parqueada até receber o sinal de parada.
pub struct AudioEngine {
    inner: Mutex<Option<RunningEngine>>,
}

struct RunningEngine {
    running_flag: Arc<AtomicBool>,
    thread_handle: Option<JoinHandle<()>>,
}

impl Default for AudioEngine {
    fn default() -> Self {
        Self {
            inner: Mutex::new(None),
        }
    }
}

#[derive(thiserror::Error, Debug)]
pub enum CaptureError {
    #[error("nenhum dispositivo de entrada encontrado")]
    NoDevice,
    #[error("erro do dispositivo de áudio: {0}")]
    Device(#[from] cpal::DevicesError),
    #[error("configuração de áudio não suportada: {0}")]
    Config(#[from] cpal::DefaultStreamConfigError),
    #[error("falha ao construir stream: {0}")]
    BuildStream(#[from] cpal::BuildStreamError),
    #[error("falha ao iniciar stream: {0}")]
    PlayStream(#[from] cpal::PlayStreamError),
}

impl AudioEngine {
    pub fn is_running(&self) -> bool {
        self.inner.lock().is_some()
    }

    pub fn start(&self, app: &AppHandle, device_id: Option<String>) -> Result<(), CaptureError> {
        let mut guard = self.inner.lock();
        if guard.is_some() {
            return Ok(());
        }

        let running_flag = Arc::new(AtomicBool::new(true));
        let thread_flag = running_flag.clone();
        let thread_app = app.clone();
        let (ready_tx, ready_rx) = mpsc::channel::<Result<(), CaptureError>>();

        let thread_handle = std::thread::spawn(move || {
            supervise(&thread_app, &thread_flag, device_id, ready_tx);
        });

        // Espera a thread confirmar que o stream abriu antes de devolver ao caller.
        // A janela precisa cobrir todas as tentativas do supervisor: com 5s fixos
        // o `recv` estourava antes de `supervise` reportar a causa real, e o erro
        // que chegava na UI era sempre "nenhum dispositivo de entrada encontrado".
        match ready_rx.recv_timeout(START_READY_TIMEOUT) {
            Ok(Ok(())) => {
                *guard = Some(RunningEngine {
                    running_flag,
                    thread_handle: Some(thread_handle),
                });
                Ok(())
            }
            Ok(Err(e)) => {
                let _ = thread_handle.join();
                Err(e)
            }
            Err(_) => {
                running_flag.store(false, Ordering::Relaxed);
                let _ = thread_handle.join();
                Err(CaptureError::NoDevice)
            }
        }
    }

    pub fn stop(&self) {
        let mut guard = self.inner.lock();
        if let Some(mut running) = guard.take() {
            running.running_flag.store(false, Ordering::Relaxed);
            if let Some(handle) = running.thread_handle.take() {
                let _ = handle.join();
            }
        }
    }
}

pub type SampleConsumer = ringbuf::HeapCons<f32>;

/// Stream de entrada aberto e tocando, com os metadados que o dispositivo
/// realmente negociou. Sem isso não dá para diagnosticar "abriu mas não vem
/// som": o formato/rate/nome efetivos ficavam invisíveis para a UI e o log.
pub struct OpenInput {
    pub stream: cpal::Stream,
    pub sample_rate: f32,
    pub channels: u16,
    pub sample_format: String,
    pub device_name: String,
    pub consumer: SampleConsumer,
}

/// Exposto para `detector::calibrate`, que precisa de um stream de entrada
/// cru sem passar pelo `AudioEngine`/detector (a calibração roda antes ou
/// independentemente do monitoramento).
///
/// `device_id` é o nome do dispositivo salvo na config. Se ele não existir mais
/// (fone USB desconectado, driver renomeado), cai para o padrão do sistema em
/// vez de falhar: ficar sem monitoramento é pior que monitorar pelo mic errado.
pub fn build_and_play(device_id: Option<String>) -> Result<OpenInput, CaptureError> {
    let host = cpal::default_host();
    let device = match device_id.as_deref() {
        Some(id) => match host
            .input_devices()?
            .find(|d| d.name().map(|n| n == id).unwrap_or(false))
        {
            Some(d) => d,
            None => {
                log::warn!(
                    "dispositivo de entrada '{id}' não encontrado; usando o padrão do sistema"
                );
                host.default_input_device().ok_or(CaptureError::NoDevice)?
            }
        },
        None => host.default_input_device().ok_or(CaptureError::NoDevice)?,
    };

    let device_name = device.name().unwrap_or_else(|_| "desconhecido".into());
    let supported = device.default_input_config()?;
    let sample_format = supported.sample_format();
    let config: cpal::StreamConfig = supported.into();
    let channels = config.channels as usize;
    let sample_rate = config.sample_rate.0 as f32;

    log::info!(
        "abrindo entrada '{device_name}' — {sample_rate} Hz, {channels} canal(is), formato {sample_format:?}"
    );

    let ring = HeapRb::<f32>::new(RING_CAPACITY_SAMPLES);
    let (mut producer, consumer) = ring.split();

    let err_fn = move |err: cpal::StreamError| {
        log::error!("erro no stream de áudio: {err}");
    };

    macro_rules! build_stream {
        ($t:ty) => {
            device.build_input_stream(
                &config,
                move |data: &[$t], _| {
                    // Callback de thread de áudio: sem locks, sem alocação, sem log.
                    for frame in data.chunks(channels.max(1)) {
                        let mono: f32 = frame.iter().map(|s| s.to_sample::<f32>()).sum::<f32>()
                            / channels.max(1) as f32;
                        let _ = producer.try_push(mono);
                    }
                },
                err_fn.clone(),
                None,
            )?
        };
    }

    let stream = match sample_format {
        SampleFormat::F32 => build_stream!(f32),
        SampleFormat::I16 => build_stream!(i16),
        SampleFormat::U16 => build_stream!(u16),
        other => {
            log::warn!("formato de amostra não previsto ({other:?}), tentando f32");
            build_stream!(f32)
        }
    };
    stream.play()?;

    Ok(OpenInput {
        stream,
        sample_rate,
        channels: channels as u16,
        sample_format: format!("{sample_format:?}"),
        device_name,
        consumer,
    })
}

/// Por que um bloco de nível não disparou nesse ciclo do worker.
enum WorkerOutcome {
    /// `running_flag` foi para `false` — parada normal, pedida pelo usuário.
    Stopped,
    /// Algo recuperável aconteceu (stream travado, dispositivo sumiu); a
    /// thread supervisora deve tentar reabrir o stream.
    Recoverable(&'static str),
}

/// Loop de supervisão (GOAL §15): constrói o stream, roda o worker, e se ele
/// sair por um motivo recuperável, tenta de novo até `MAX_CONSECUTIVE_FAILURES`
/// vezes seguidas antes de desistir e ir para o estado `ERROR`.
fn supervise(
    app: &AppHandle,
    running_flag: &AtomicBool,
    device_id: Option<String>,
    ready_tx: mpsc::Sender<Result<(), CaptureError>>,
) {
    let mut ready_sent = false;
    let mut consecutive_failures = 0u32;

    while running_flag.load(Ordering::Relaxed) {
        match build_and_play(device_id.clone()) {
            Ok(mut input) => {
                consecutive_failures = 0;
                if !ready_sent {
                    let _ = ready_tx.send(Ok(()));
                    ready_sent = true;
                }
                let sample_rate = input.sample_rate;
                let outcome = run_worker_loop(app, running_flag, sample_rate, &mut input.consumer);
                drop(input.stream);

                match outcome {
                    WorkerOutcome::Stopped => return,
                    WorkerOutcome::Recoverable(reason) => {
                        emit_error(
                            app,
                            reason,
                            "O monitoramento foi interrompido momentaneamente e está sendo recuperado.",
                            true,
                        );
                        std::thread::sleep(RETRY_BACKOFF);
                    }
                }
            }
            Err(e) => {
                consecutive_failures += 1;
                log::error!(
                    "falha ao abrir dispositivo de áudio (tentativa {consecutive_failures}): {e}"
                );
                if consecutive_failures >= MAX_CONSECUTIVE_FAILURES {
                    let message = e.to_string();
                    if !ready_sent {
                        let _ = ready_tx.send(Err(e));
                    }
                    emit_error(app, "device_unavailable", &message, false);
                    emit_detector_error_state(app);
                    return;
                }
                std::thread::sleep(RETRY_BACKOFF);
            }
        }
    }
}

fn emit_error(app: &AppHandle, code: &str, message: &str, recoverable: bool) {
    let _ = app.emit(
        "app://error",
        serde_json::json!({ "code": code, "message": message, "recoverable": recoverable }),
    );
}

fn emit_detector_error_state(app: &AppHandle) {
    let _ = app.emit(
        "detector://state",
        serde_json::json!({ "state": DetectorState::Error, "escalation": 0, "since": 0 }),
    );
}

/// Roda até `running_flag` desligar ou até detectar algo recuperável (stream
/// travado por mais de `WATCHDOG_STALL_TIMEOUT`, ou o dispositivo padrão ter
/// mudado com `autoFollowDefaultDevice` ligado).
fn run_worker_loop(
    app: &AppHandle,
    running_flag: &AtomicBool,
    sample_rate: f32,
    consumer: &mut SampleConsumer,
) -> WorkerOutcome {
    let app_config = crate::config::store::load_or_init(app);
    let active_profile = app_config.active_profile().cloned();
    let (a_weighting, input_gain, detection_cfg) = match &active_profile {
        Some(p) => (
            p.detection.a_weighting,
            p.detection.input_gain,
            DetectionConfig::from(&p.detection),
        ),
        None => (true, 1.0, DetectionConfig::default()),
    };
    let alert_profile = AlertProfile::from_profile(active_profile.as_ref());
    let auto_follow_device = app_config.audio.auto_follow_default_device;
    let original_device_name = default_input_device_name();

    let mut analyzer = Analyzer::new(AnalyzerConfig {
        sample_rate,
        a_weighting,
        input_gain,
    });
    let block_size = ((sample_rate / 100.0).round() as usize).max(1); // 10ms
    let mut block = vec![0.0f32; block_size];
    let emit_every = (100 / EVENT_THROTTLE_HZ).max(1);
    let mut block_counter: u32 = 0;
    let mut engine = DetectorEngine::new(detection_cfg);

    let mut last_progress = Instant::now();
    let mut last_device_check = Instant::now();
    let mut last_config_check = Instant::now();
    let mut alert_profile = alert_profile;
    let dbg_levels = std::env::var("FALABAIXO_DBG_LEVEL").is_ok();
    let mut last_dbg = Instant::now();
    // Silêncio digital: o stream entrega blocos, mas todos zerados. É o sintoma
    // do Windows bloqueando o microfone pela privacidade (ele devolve silêncio em
    // vez de erro) e do dispositivo errado estar selecionado. Sem esse aviso a
    // falha é invisível: nenhum erro aparece e o medidor só fica parado no zero.
    let mut silent_since: Option<Instant> = None;
    let mut silence_reported = false;

    while running_flag.load(Ordering::Relaxed) {
        // Recarrega a config periodicamente: sem isso, mexer nos limiares (ou no
        // modelo de alerta) na UI só passava a valer depois de religar o
        // monitoramento, porque estes valores eram lidos uma única vez.
        if last_config_check.elapsed() > Duration::from_millis(750) {
            last_config_check = Instant::now();
            let cfg = crate::config::store::load_or_init(app);
            let profile = cfg.active_profile().cloned();
            let new_detection = match &profile {
                Some(p) => DetectionConfig::from(&p.detection),
                None => DetectionConfig::default(),
            };
            engine.set_config(new_detection);
            alert_profile = AlertProfile::from_profile(profile.as_ref());
        }

        if last_progress.elapsed() > WATCHDOG_STALL_TIMEOUT {
            log::warn!("watchdog: sem dados do stream de áudio há mais de 3s, recriando");
            return WorkerOutcome::Recoverable("stream_stuck");
        }

        if auto_follow_device && last_device_check.elapsed() > Duration::from_secs(2) {
            last_device_check = Instant::now();
            let current = default_input_device_name();
            if current != original_device_name {
                let _ = app.emit(
                    "device://changed",
                    serde_json::json!({
                        "kind": "input",
                        "deviceName": current.unwrap_or_default(),
                        "reason": "default_changed",
                    }),
                );
                return WorkerOutcome::Recoverable("device_changed");
            }
        }

        let available = consumer.occupied_len();
        if available < block.len() {
            std::thread::sleep(Duration::from_millis(3));
            continue;
        }
        let read = consumer.pop_slice(&mut block);
        if read < block.len() {
            continue;
        }
        last_progress = Instant::now();

        let out = analyzer.process_block(&mut block);
        block_counter += 1;

        if out.db <= DIGITAL_SILENCE_DB {
            let since = *silent_since.get_or_insert_with(Instant::now);
            if !silence_reported && since.elapsed() > SILENCE_ALERT_AFTER {
                silence_reported = true;
                log::warn!("entrada de áudio em silêncio digital há mais de 10s");
                emit_error(app, "silent_input", SILENT_INPUT_MESSAGE, false);
            }
        } else {
            silent_since = None;
            silence_reported = false;
        }

        if dbg_levels && last_dbg.elapsed() > Duration::from_millis(400) {
            last_dbg = Instant::now();
            let floor = engine.noise_floor_db();
            log::info!(
                "[nivel] level={:3} db={:7.2} piso={:7.2} voz={} estado={:?} warn={}",
                out.level,
                out.db_smooth,
                floor,
                out.db_smooth > floor + engine.config().voice_gate_offset_db,
                engine.state(),
                engine.config().warn_threshold
            );
        }

        let engine_events = engine.process_block(out.level, out.db_smooth);
        for ev in &engine_events {
            if matches!(ev, EngineEvent::AlertStart { .. }) {
                if let Some(stats) = app.try_state::<crate::stats::StatsStore>() {
                    stats.record_alert();
                }
            }
        }
        for ev in engine_events {
            dispatch_alert_side_effects(app, &alert_profile, &ev, out.level);
            emit_engine_event(app, ev);
        }

        if let Some(stats) = app.try_state::<crate::stats::StatsStore>() {
            stats.record_level(out.level);
            if block_counter.is_multiple_of(3000) {
                stats.save(app);
            }
        }

        if block_counter.is_multiple_of(emit_every) {
            let is_voice =
                out.db_smooth > engine.noise_floor_db() + engine.config().voice_gate_offset_db;
            let is_main_visible = app
                .get_webview_window("main")
                .map(|w| w.is_visible().unwrap_or(false))
                .unwrap_or(false);
            if is_main_visible {
                let _ = app.emit(
                    "audio://level",
                    AudioLevelEvent {
                        level: out.level,
                        peak: out.peak,
                        db: out.db_smooth,
                        noise_floor: engine.noise_floor_db(),
                        is_voice,
                    },
                );
            }
        }
    }

    WorkerOutcome::Stopped
}

fn default_input_device_name() -> Option<String> {
    cpal::default_host()
        .default_input_device()
        .and_then(|d| d.name().ok())
}

/// Modelos visuais/sonoros + volume do perfil ativo, resolvidos uma vez no
/// início do monitoramento (GOAL §5/§6/§7, config do perfil via M4).
struct AlertProfile {
    visual_model: String,
    sound_model: SoundModel,
    sound_volume: u8,
    custom_sound_path: Option<std::path::PathBuf>,
}

impl AlertProfile {
    fn from_profile(profile: Option<&crate::config::schema::Profile>) -> Self {
        match profile {
            Some(p) => Self {
                visual_model: visual_model_to_str(p.visual.model),
                sound_model: p.sound.model,
                sound_volume: p.sound.volume,
                custom_sound_path: p.sound.custom_path.as_ref().map(std::path::PathBuf::from),
            },
            None => Self {
                visual_model: "border_pulse".into(),
                sound_model: SoundModel::DoubleBeep,
                sound_volume: 50,
                custom_sound_path: None,
            },
        }
    }
}

fn visual_model_to_str(model: crate::config::schema::VisualModel) -> String {
    use crate::config::schema::VisualModel as V;
    match model {
        V::BorderPulse => "border_pulse",
        V::ScreenFlash => "screen_flash",
        V::CornerBanner => "corner_banner",
        V::Vignette => "vignette",
        V::ScreenDim => "screen_dim",
        V::ShakeFrame => "shake_frame",
        V::GiantText => "giant_text",
        V::AngryPet => "angry_pet",
    }
    .to_string()
}

/// Aciona o overlay e o som reais quando o detector abre/fecha um alerta,
/// usando os modelos e o volume configurados no perfil ativo (GOAL §5/§6/§7).
fn dispatch_alert_side_effects(
    app: &AppHandle,
    profile: &AlertProfile,
    event: &EngineEvent,
    level: u8,
) {
    match event {
        EngineEvent::AlertStart { intensity, .. } => {
            alert_overlay::show_alert(app, &profile.visual_model, *intensity, *intensity, level);
            if let Some(audio) = app.try_state::<AlertAudio>() {
                let _ = audio.play(
                    profile.sound_model,
                    profile.sound_volume,
                    *intensity,
                    profile.custom_sound_path.clone(),
                );
            }
        }
        EngineEvent::AlertEnd { .. } => {
            alert_overlay::hide_alert(app);
            if let Some(audio) = app.try_state::<AlertAudio>() {
                audio.stop();
            }
        }
        _ => {}
    }
}

fn emit_engine_event(app: &AppHandle, event: EngineEvent) {
    match event {
        EngineEvent::StateChanged {
            state,
            escalation,
            since,
        } => {
            let _ = app.emit(
                "detector://state",
                serde_json::json!({ "state": state, "escalation": escalation, "since": since }),
            );
        }
        EngineEvent::AlertStart {
            id,
            level,
            intensity,
        } => {
            let _ = app.emit(
                "detector://alert-start",
                serde_json::json!({ "id": id.to_string(), "level": level, "intensity": intensity }),
            );
        }
        EngineEvent::AlertEnd {
            id,
            duration_ms,
            peak_level,
        } => {
            let _ = app.emit(
                "detector://alert-end",
                serde_json::json!({
                    "id": id.to_string(),
                    "durationMs": duration_ms,
                    "peakLevel": peak_level,
                }),
            );
        }
        EngineEvent::FatigueWarning => {
            let _ = app.emit("detector://fatigue-warning", serde_json::json!({}));
        }
    }
}
