use tauri::{AppHandle, State};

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
