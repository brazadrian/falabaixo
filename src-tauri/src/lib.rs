pub mod alerts;
pub mod audio;
pub mod commands;
pub mod config;
pub mod constants;
pub mod detector;
pub mod platform;
pub mod stats;
pub mod tray;
pub mod updater;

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
            let config = config::store::load_or_init(app.handle());
            app.state::<stats::StatsStore>().load(app.handle());
            tray::setup_tray(app.handle())?;
            alerts::overlay::setup_overlay_window(app.handle());
            shortcuts::register_shortcuts_from_config(app.handle());

            // `startup.startMonitoring` era config morta: ninguém ligava o
            // motor na inicialização, então o app abria sempre pausado e só
            // capturava depois de o usuário clicar em "Retomar".
            if config.onboarding_completed && config.startup.start_monitoring {
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    let device = audio::configured_input_device(&handle);
                    if let Err(e) = handle.state::<AudioEngine>().start(&handle, device) {
                        log::error!("falha ao iniciar o monitoramento na inicialização: {e}");
                    } else {
                        let _ = tauri::Emitter::emit(
                            &handle,
                            "monitoring-changed",
                            serde_json::json!({ "monitoring": true }),
                        );
                    }
                });
            }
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
            commands::set_input_device,
            commands::test_input_device,
            commands::get_app_version,
            updater::check_for_update,
            updater::download_update,
            updater::install_update,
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
            commands::save_custom_sound,
            commands::delete_custom_sound,
            commands::sync_shortcuts,
            commands::test_floating_toast,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

pub mod shortcuts {
    use tauri::{AppHandle, Emitter, Manager};
    use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

    use crate::alerts::overlay as alert_overlay;
    use crate::audio::AudioEngine;
    use crate::config::store as config_store;

    pub fn register_shortcuts_from_config(app: &AppHandle) {
        let global_shortcut = app.global_shortcut();
        let _ = global_shortcut.unregister_all();

        let config = config_store::load_or_init(app);

        if let Some(ref accel) = config.shortcuts.toggle_pause {
            if !accel.trim().is_empty() {
                if let Ok(shortcut) = accel.parse::<Shortcut>() {
                    let app_h = app.clone();
                    let _ = global_shortcut.on_shortcut(shortcut, move |_app, _shortcut, event| {
                        if event.state() == ShortcutState::Pressed {
                            on_toggle_pause(&app_h);
                        }
                    });
                }
            }
        }

        if let Some(ref accel) = config.shortcuts.snooze_10min {
            if !accel.trim().is_empty() {
                if let Ok(shortcut) = accel.parse::<Shortcut>() {
                    let app_h = app.clone();
                    let _ = global_shortcut.on_shortcut(shortcut, move |_app, _shortcut, event| {
                        if event.state() == ShortcutState::Pressed {
                            on_snooze_10(&app_h);
                        }
                    });
                }
            }
        }

        if let Some(ref accel) = config.shortcuts.panic_stop {
            if !accel.trim().is_empty() {
                if let Ok(shortcut) = accel.parse::<Shortcut>() {
                    let app_h = app.clone();
                    let _ = global_shortcut.on_shortcut(shortcut, move |_app, _shortcut, event| {
                        if event.state() == ShortcutState::Pressed {
                            on_panic_stop(&app_h);
                        }
                    });
                }
            }
        }
    }

    fn should_show_toast(app: &AppHandle) -> bool {
        let config = config_store::load_or_init(app);
        config.shortcuts.show_floating_toast
    }

    pub fn on_toggle_pause(app: &AppHandle) {
        let engine = app.state::<AudioEngine>();
        let now_monitoring;
        if engine.is_running() {
            engine.stop();
            now_monitoring = false;
        } else {
            let device = crate::audio::configured_input_device(app);
            let _ = engine.start(app, device);
            now_monitoring = true;
        }

        let _ = app.emit(
            "monitoring-changed",
            serde_json::json!({ "monitoring": now_monitoring }),
        );

        if should_show_toast(app) {
            if now_monitoring {
                alert_overlay::show_toast(
                    app,
                    "Monitoramento Ativado",
                    Some("FalaBaixo está escutando seu microfone"),
                    "mic",
                    2200,
                );
            } else {
                alert_overlay::show_toast(
                    app,
                    "Monitoramento Pausado",
                    Some("Detecção temporariamente pausada"),
                    "pause",
                    2200,
                );
            }
        }
    }

    pub fn on_snooze_10(app: &AppHandle) {
        let engine = app.state::<AudioEngine>();
        engine.stop();

        let _ = app.emit(
            "monitoring-changed",
            serde_json::json!({ "monitoring": false }),
        );

        if should_show_toast(app) {
            alert_overlay::show_toast(
                app,
                "Soneca de 10 Minutos",
                Some("Monitoramento pausado por 10 min"),
                "snooze",
                2500,
            );
        }

        let app2 = app.clone();
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_secs(600));
            let engine = app2.state::<AudioEngine>();
            let device = crate::audio::configured_input_device(&app2);
            let _ = engine.start(&app2, device);
            let _ = app2.emit(
                "monitoring-changed",
                serde_json::json!({ "monitoring": true }),
            );
            if should_show_toast(&app2) {
                alert_overlay::show_toast(
                    &app2,
                    "Soneca Finalizada",
                    Some("Monitoramento retomado automaticamente"),
                    "mic",
                    2200,
                );
            }
        });
    }

    pub fn on_panic_stop(app: &AppHandle) {
        use crate::alerts::AlertAudio;
        app.state::<AudioEngine>().stop();
        alert_overlay::hide_alert(app);
        app.state::<AlertAudio>().stop();

        let _ = app.emit(
            "monitoring-changed",
            serde_json::json!({ "monitoring": false }),
        );

        if should_show_toast(app) {
            alert_overlay::show_toast(
                app,
                "Parada de Emergência",
                Some("Alertas e áudio interrompidos imediatamente"),
                "stop",
                2200,
            );
        }
    }
}
