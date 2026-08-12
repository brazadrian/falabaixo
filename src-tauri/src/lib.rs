pub mod alerts;
pub mod audio;
pub mod commands;
pub mod config;
pub mod constants;
pub mod detector;
pub mod platform;

use alerts::AlertAudio;
use audio::AudioEngine;
use detector::CalibrationSession;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_log::Builder::new().build())
        .plugin(tauri_plugin_store::Builder::default().build())
        .manage(AudioEngine::default())
        .manage(AlertAudio::new())
        .manage(CalibrationSession::default())
        .setup(|app| {
            alerts::overlay::setup_overlay_window(app.handle());
            config::store::load_or_init(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::start_monitoring,
            commands::stop_monitoring,
            commands::get_monitoring_state,
            commands::list_input_devices,
            commands::list_output_devices,
            commands::test_visual_alert,
            commands::test_sound_alert,
            commands::test_full_alert,
            commands::stop_test_alert,
            commands::probe_overlay_visibility,
            commands::get_system_info,
            commands::get_config,
            commands::set_config,
            commands::reset_config,
            commands::export_config,
            commands::import_config,
            commands::check_permissions,
            commands::request_microphone_permission,
            commands::open_permission_settings,
            commands::start_calibration,
            commands::finish_calibration,
            commands::cancel_calibration,
            commands::reset_calibration,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
