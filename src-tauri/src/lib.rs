pub mod alerts;
pub mod audio;
pub mod commands;
pub mod config;
pub mod constants;
pub mod detector;
pub mod platform;
pub mod stats;
pub mod tray;

use alerts::AlertAudio;
use audio::AudioEngine;
use detector::CalibrationSession;
use tauri::{Manager, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_log::Builder::new().build())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .manage(AudioEngine::default())
        .manage(AlertAudio::new())
        .manage(CalibrationSession::default())
        .manage(stats::StatsStore::default())
        .setup(|app| {
            alerts::overlay::setup_overlay_window(app.handle());
            config::store::load_or_init(app.handle());
            app.state::<stats::StatsStore>().load(app.handle());
            tray::setup_tray(app.handle())?;
            shortcuts::register_default_shortcuts(app.handle());
            Ok(())
        })
        .on_window_event(|window, event| {
            // Fechar a janela principal minimiza para a bandeja em vez de encerrar
            // o app (GOAL §13.4) — monitorar precisa continuar sem a janela aberta.
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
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
            commands::get_stats,
            commands::clear_stats,
            commands::snooze,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

mod shortcuts {
    use tauri::{AppHandle, Manager};
    use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

    type ShortcutHandler = fn(&AppHandle);

    /// Atalhos globais padrão (GOAL Anexo A): togglePause, snooze10min, panicStop.
    pub fn register_default_shortcuts(app: &AppHandle) {
        let bindings: [(&str, ShortcutHandler); 3] = [
            ("CommandOrControl+Shift+M", on_toggle_pause),
            ("CommandOrControl+Shift+S", on_snooze_10),
            ("CommandOrControl+Shift+Escape", on_panic_stop),
        ];

        for (accel, handler) in bindings {
            let Ok(shortcut) = accel.parse::<Shortcut>() else {
                continue;
            };
            let app_handle = app.clone();
            let _ = app
                .global_shortcut()
                .on_shortcut(shortcut, move |_app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        handler(&app_handle);
                    }
                });
        }
    }

    fn on_toggle_pause(app: &AppHandle) {
        use crate::audio::AudioEngine;
        let engine = app.state::<AudioEngine>();
        if engine.is_running() {
            engine.stop();
        } else {
            let _ = engine.start(app, None);
        }
    }

    fn on_snooze_10(app: &AppHandle) {
        use crate::audio::AudioEngine;
        let engine = app.state::<AudioEngine>();
        engine.stop();
        let app2 = app.clone();
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_secs(600));
            let engine = app2.state::<AudioEngine>();
            let _ = engine.start(&app2, None);
        });
    }

    fn on_panic_stop(app: &AppHandle) {
        use crate::alerts::{overlay as alert_overlay, AlertAudio};
        use crate::audio::AudioEngine;
        app.state::<AudioEngine>().stop();
        alert_overlay::hide_alert(app);
        app.state::<AlertAudio>().stop();
    }
}
