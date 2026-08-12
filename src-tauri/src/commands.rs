use tauri::{AppHandle, State};

use crate::alerts::{overlay as alert_overlay, AlertAudio, SoundModel};
use crate::audio::devices::{self, AudioDevice};
use crate::audio::AudioEngine;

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
pub fn stop_monitoring(engine: State<AudioEngine>) {
    engine.stop();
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
pub fn get_system_info() -> serde_json::Value {
    serde_json::json!({
        "os": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
    })
}
