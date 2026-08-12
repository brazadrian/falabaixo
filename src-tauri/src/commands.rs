use tauri::{AppHandle, Manager, State};

use crate::alerts::{overlay as alert_overlay, AlertAudio, SoundModel};
use crate::audio::devices::{self, AudioDevice};
use crate::audio::AudioEngine;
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
    engine.start(&app, None).map_err(|e| e.to_string())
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
        let _ = engine.start(&app2, None);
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
) -> Result<(), String> {
    audio
        .play(model, volume, 0, None)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn test_full_alert(
    app: AppHandle,
    audio: State<AlertAudio>,
    duration_ms: u64,
) -> Result<(), String> {
    alert_overlay::show_alert(&app, "border_pulse", 3, 3, 90);
    audio
        .play(SoundModel::DoubleBeep, 50, 3, None)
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

/// Mostra o overlay com um contador por 3s para o usuário alt-tabbar e checar
/// se ele aparece sobre o jogo (GOAL §6.2, item 2).
#[tauri::command]
pub fn probe_overlay_visibility(app: AppHandle) {
    alert_overlay::show_alert(&app, "corner_banner", 3, 0, 50);
    let app2 = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_secs(3));
        alert_overlay::hide_alert(&app2);
    });
}

#[tauri::command]
pub fn get_config(app: AppHandle) -> AppConfig {
    config_store::load_or_init(&app)
}

#[tauri::command]
pub fn set_config(app: AppHandle, patch: serde_json::Value) -> Result<AppConfig, String> {
    config_store::apply_patch(&app, patch).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn reset_config(app: AppHandle) -> Result<AppConfig, String> {
    config_store::reset(&app).map_err(|e| e.to_string())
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

#[tauri::command]
pub fn finish_calibration(session: State<CalibrationSession>) -> Result<CalibrationResult, String> {
    session.finish().map_err(|e| e.to_string())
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
