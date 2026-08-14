use tauri::{AppHandle, Manager, State};

use crate::alerts::{overlay as alert_overlay, AlertAudio, SoundModel};
use crate::audio::devices::{self, AudioDevice, InputProbe};
use crate::audio::{configured_input_device, AudioEngine};
use crate::config::{store as config_store, AppConfig};
use crate::detector::{CalibrationResult, CalibrationSession, CalibrationStep};
use crate::platform;
use crate::stats::{StatsBucket, StatsStore};

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectorSnapshot {
    pub monitoring: bool,
}

#[tauri::command]
pub fn start_monitoring(app: AppHandle, engine: State<AudioEngine>) -> Result<(), String> {
    let device = configured_input_device(&app);
    engine.start(&app, device).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn stop_monitoring(app: AppHandle, engine: State<AudioEngine>, stats: State<StatsStore>) {
    engine.stop();
    stats.save(&app);
}

#[tauri::command]
pub fn snooze(app: AppHandle, engine: State<'_, AudioEngine>, minutes: u64) {
    engine.stop();
    let app2 = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_secs(minutes * 60));
        let engine = app2.state::<AudioEngine>();
        let device = configured_input_device(&app2);
        let _ = engine.start(&app2, device);
    });
}

#[tauri::command]
pub fn get_stats(stats: State<StatsStore>, range_days: u32) -> Vec<StatsBucket> {
    stats.buckets_since(range_days)
}

#[tauri::command]
pub fn clear_stats(app: AppHandle, stats: State<StatsStore>) {
    stats.clear();
    stats.save(&app);
}

#[tauri::command]
pub fn get_monitoring_state(engine: State<AudioEngine>) -> DetectorSnapshot {
    DetectorSnapshot {
        monitoring: engine.is_running(),
    }
}

#[tauri::command]
pub fn list_input_devices() -> Vec<AudioDevice> {
    devices::list_input_devices()
}

#[tauri::command]
pub fn list_output_devices() -> Vec<AudioDevice> {
    devices::list_output_devices()
}

/// Troca o microfone e **reabre o stream na hora** se já estiver monitorando.
/// Só gravar na config não bastaria: o `AudioEngine` resolve o dispositivo uma
/// única vez, no `start`, então a escolha só valeria no próximo religamento.
#[tauri::command]
pub fn set_input_device(
    app: AppHandle,
    engine: State<AudioEngine>,
    device_id: Option<String>,
) -> Result<AppConfig, String> {
    let follow_default = device_id
        .as_ref()
        .map(|d| d.trim().is_empty())
        .unwrap_or(true);
    let config = config_store::apply_patch(
        &app,
        serde_json::json!({
            "audio": {
                "inputDeviceId": if follow_default { serde_json::Value::Null } else { serde_json::json!(device_id) },
                "autoFollowDefaultDevice": follow_default,
            }
        }),
    )
    .map_err(|e| e.to_string())?;

    if engine.is_running() {
        engine.stop();
        engine
            .start(&app, crate::audio::configured_input_device(&app))
            .map_err(|e| e.to_string())?;
    }

    Ok(config)
}

/// Abre o microfone por alguns segundos e devolve o que realmente chegou.
/// É o comando que separa "não tenho permissão" de "escolhi o mic errado".
#[tauri::command]
pub fn test_input_device(device_id: Option<String>, duration_ms: Option<u64>) -> InputProbe {
    devices::probe_input(device_id, duration_ms.unwrap_or(2500))
}

#[tauri::command]
pub fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
pub fn test_visual_alert(app: AppHandle, model: String, intensity: u32, duration_ms: u64) {
    alert_overlay::show_alert(&app, &model, intensity, intensity, 90);
    let app2 = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(duration_ms));
        alert_overlay::hide_alert(&app2);
    });
}

#[tauri::command]
pub fn test_sound_alert(
    audio: State<AlertAudio>,
    model: SoundModel,
    volume: u8,
    custom_path: Option<String>,
) -> Result<(), String> {
    audio
        .play(
            model,
            volume,
            0,
            custom_path.map(std::path::PathBuf::from),
        )
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn test_full_alert(
    app: AppHandle,
    audio: State<AlertAudio>,
    duration_ms: u64,
) -> Result<(), String> {
    let config = config_store::load_or_init(&app);
    let active_profile = config.active_profile();
    let visual_model = active_profile
        .map(|p| match p.visual.model {
            crate::config::schema::VisualModel::BorderPulse => "border_pulse",
            crate::config::schema::VisualModel::ScreenFlash => "screen_flash",
            crate::config::schema::VisualModel::CornerBanner => "corner_banner",
            crate::config::schema::VisualModel::Vignette => "vignette",
            crate::config::schema::VisualModel::ScreenDim => "screen_dim",
            crate::config::schema::VisualModel::ShakeFrame => "shake_frame",
            crate::config::schema::VisualModel::GiantText => "giant_text",
            crate::config::schema::VisualModel::AngryPet => "angry_pet",
        })
        .unwrap_or("border_pulse");
    let sound_model = active_profile
        .map(|p| p.sound.model)
        .unwrap_or(SoundModel::DoubleBeep);
    let sound_volume = active_profile.map(|p| p.sound.volume).unwrap_or(50);
    let custom_sound_path = active_profile
        .and_then(|p| p.sound.custom_path.clone())
        .map(std::path::PathBuf::from);

    alert_overlay::show_alert(&app, visual_model, 3, 3, 90);
    audio
        .play(sound_model, sound_volume, 3, custom_sound_path)
        .map_err(|e| e.to_string())?;
    let app2 = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(duration_ms));
        alert_overlay::hide_alert(&app2);
    });
    Ok(())
}

#[tauri::command]
pub fn stop_test_alert(app: AppHandle, audio: State<AlertAudio>) {
    alert_overlay::hide_alert(&app);
    audio.stop();
}

#[tauri::command]
pub fn save_custom_sound(
    app: AppHandle,
    filename: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    if bytes.is_empty() {
        return Err("O arquivo de áudio enviado está vazio".into());
    }

    // Valida se o arquivo de áudio é legível e suportado
    let cursor = std::io::Cursor::new(bytes.clone());
    let _ = rodio::Decoder::new(cursor).map_err(|e| {
        format!("Formato de áudio não suportado ou arquivo corrompido (use MP3, WAV, OGG, FLAC): {e}")
    })?;

    let sounds_dir = app
        .path()
        .app_data_dir()
        .or_else(|_| app.path().app_config_dir())
        .map_err(|e| e.to_string())?
        .join("custom_sounds");

    std::fs::create_dir_all(&sounds_dir).map_err(|e| e.to_string())?;

    let clean_name = std::path::Path::new(&filename)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("custom_alert.wav");

    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let target_filename = format!("{ts}_{clean_name}");
    let target_path = sounds_dir.join(target_filename);

    std::fs::write(&target_path, &bytes).map_err(|e| format!("Falha ao salvar áudio: {e}"))?;

    Ok(target_path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn delete_custom_sound(path: String) -> Result<(), String> {
    let p = std::path::Path::new(&path);
    if p.exists() {
        let _ = std::fs::remove_file(p);
    }
    Ok(())
}

/// Aguarda 3s para o usuário alternar para o jogo/Space em tela cheia e então
/// exibe o overlay por 4s para validar a visibilidade (GOAL §6.2, item 2).
#[tauri::command]
pub fn probe_overlay_visibility(app: AppHandle) {
    let app2 = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_secs(3));
        alert_overlay::show_alert(&app2, "corner_banner", 3, 0, 50);
        std::thread::sleep(std::time::Duration::from_secs(4));
        alert_overlay::hide_alert(&app2);
    });
}

#[tauri::command]
pub fn get_config(app: AppHandle) -> AppConfig {
    config_store::load_or_init(&app)
}

#[tauri::command]
pub fn set_config(app: AppHandle, patch: serde_json::Value) -> Result<AppConfig, String> {
    let cfg = config_store::apply_patch(&app, patch).map_err(|e| e.to_string())?;
    crate::shortcuts::register_shortcuts_from_config(&app);
    Ok(cfg)
}

#[tauri::command]
pub fn reset_config(app: AppHandle) -> Result<AppConfig, String> {
    let cfg = config_store::reset(&app).map_err(|e| e.to_string())?;
    crate::shortcuts::register_shortcuts_from_config(&app);
    Ok(cfg)
}

#[tauri::command]
pub fn sync_shortcuts(app: AppHandle) {
    crate::shortcuts::register_shortcuts_from_config(&app);
}

#[tauri::command]
pub fn test_floating_toast(app: AppHandle) {
    alert_overlay::show_toast(
        &app,
        "Notificação Flutuante Ativa",
        Some("Avisos aparecem discretamente sobre qualquer jogo/app"),
        "info",
        2500,
    );
}

#[tauri::command]
pub fn export_config(app: AppHandle) -> Result<String, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| e.to_string())?
        .join("exports");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let target = dir.join(format!("falabaixo-export-{ts}.json"));
    config_store::export_to(&app, &target).map_err(|e| e.to_string())?;
    Ok(target.to_string_lossy().to_string())
}

#[tauri::command]
pub fn import_config(app: AppHandle, path: String) -> Result<AppConfig, String> {
    config_store::import_from(&app, std::path::Path::new(&path)).map_err(|e| e.to_string())
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PermissionStatus {
    pub microphone: String,
}

#[tauri::command]
pub fn check_permissions() -> PermissionStatus {
    PermissionStatus {
        microphone: platform::check_microphone_permission().to_string(),
    }
}

#[tauri::command]
pub fn request_microphone_permission() -> PermissionStatus {
    PermissionStatus {
        microphone: platform::request_microphone_permission().to_string(),
    }
}

#[tauri::command]
pub fn open_permission_settings(kind: String) {
    if kind == "microphone" {
        platform::open_microphone_settings();
    }
}

#[tauri::command]
pub fn start_calibration(
    app: AppHandle,
    session: State<CalibrationSession>,
    step: CalibrationStep,
) {
    session.start_step(&app, step);
}

/// Conclui a calibração **e persiste o resultado**. Antes o cálculo era apenas
/// devolvido para a tela: o wizard mostrava os limiares e os descartava, porque
/// o único ponto de gravação era um callback opcional que nenhum chamador
/// passava — então calibrar não mudava nada de fato (GOAL §12).
#[tauri::command]
pub fn finish_calibration(
    app: AppHandle,
    session: State<CalibrationSession>,
) -> Result<CalibrationResult, String> {
    let result = session.finish().map_err(|e| e.to_string())?;

    // Mutação tipada em vez de `apply_patch`: o merge de JSON substitui arrays
    // inteiros, então um patch parcial de `profiles` apagaria nome, visual e som.
    let mut config = config_store::load_or_init(&app);
    let active_id = config.active_profile_id.clone();
    if let Some(profile) = config.profiles.iter_mut().find(|p| p.id == active_id) {
        profile.detection.warn_threshold = result.warn_threshold;
        profile.detection.critical_threshold = result.critical_threshold;
    }
    config.audio.calibration.floor_db = result.floor_db;
    config.audio.calibration.ceil_db = result.ceil_db;
    config.audio.calibration.calibrated_at = Some(config_store::now_iso());
    config.audio.calibration.device_name =
        configured_input_device(&app).or_else(devices::default_input_device_name);
    config_store::save(&app, &config).map_err(|e| e.to_string())?;

    Ok(result)
}

#[tauri::command]
pub fn cancel_calibration(session: State<CalibrationSession>) {
    session.cancel();
}

#[tauri::command]
pub fn reset_calibration(
    app: AppHandle,
    session: State<CalibrationSession>,
) -> Result<AppConfig, String> {
    session.reset();
    config_store::apply_patch(
        &app,
        serde_json::json!({
            "audio": {
                "calibration": {
                    "floorDb": -60.0,
                    "ceilDb": -6.0,
                    "calibratedAt": null,
                    "deviceName": null,
                }
            }
        }),
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_system_info() -> serde_json::Value {
    serde_json::json!({
        "os": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
    })
}
