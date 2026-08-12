pub mod alerts;
pub mod audio;
pub mod commands;
pub mod constants;
pub mod detector;
pub mod platform;

use alerts::AlertAudio;
use audio::AudioEngine;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_log::Builder::new().build())
        .manage(AudioEngine::default())
        .manage(AlertAudio::new())
        .setup(|app| {
            alerts::overlay::setup_overlay_window(app.handle());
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
