pub mod audio;
pub mod commands;
pub mod detector;

use audio::AudioEngine;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_log::Builder::new().build())
        .manage(AudioEngine::default())
        .invoke_handler(tauri::generate_handler![
            commands::start_monitoring,
            commands::stop_monitoring,
            commands::get_monitoring_state,
            commands::list_input_devices,
            commands::list_output_devices,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
