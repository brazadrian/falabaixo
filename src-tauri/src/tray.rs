//! Ícone de bandeja + menu (GOAL §13.4). O ícone muda de cor conforme o
//! estado do detector; fechar a janela principal minimiza para a bandeja.

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Manager};

use crate::audio::AudioEngine;
use crate::config::store as config_store;

pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let toggle = MenuItem::with_id(app, "toggle_pause", "Pausar/Retomar", true, None::<&str>)?;
    let snooze10 = MenuItem::with_id(app, "snooze_10", "Soneca 10 min", true, None::<&str>)?;
    let snooze30 = MenuItem::with_id(app, "snooze_30", "Soneca 30 min", true, None::<&str>)?;
    let open = MenuItem::with_id(app, "open", "Abrir FalaBaixo", true, None::<&str>)?;
    let test_alert = MenuItem::with_id(app, "test_alert", "Testar alerta", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Sair", true, None::<&str>)?;

    let config = config_store::load_or_init(app);
    let mut profile_items = Vec::new();
    for profile in &config.profiles {
        let item = MenuItem::with_id(
            app,
            format!("profile:{}", profile.id),
            &profile.name,
            true,
            None::<&str>,
        )?;
        profile_items.push(item);
    }
    let profile_refs: Vec<&dyn tauri::menu::IsMenuItem<_>> = profile_items
        .iter()
        .map(|i| i as &dyn tauri::menu::IsMenuItem<_>)
        .collect();
    let profiles_submenu = Submenu::with_items(app, "Perfil", true, &profile_refs)?;

    let menu = Menu::with_items(
        app,
        &[
            &toggle,
            &snooze10,
            &snooze30,
            &PredefinedMenuItem::separator(app)?,
            &profiles_submenu,
            &PredefinedMenuItem::separator(app)?,
            &open,
            &test_alert,
            &PredefinedMenuItem::separator(app)?,
            &quit,
        ],
    )?;

    let _tray = TrayIconBuilder::with_id("main-tray")
        .menu(&menu)
        .icon(app.default_window_icon().cloned().unwrap())
        .on_menu_event(move |app, event| handle_menu_event(app, event.id().as_ref()))
        .build(app)?;

    Ok(())
}

fn handle_menu_event(app: &AppHandle, id: &str) {
    match id {
        "toggle_pause" => {
            let engine = app.state::<AudioEngine>();
            if engine.is_running() {
                engine.stop();
            } else {
                let _ = engine.start(app, None);
            }
        }
        "snooze_10" | "snooze_30" => {
            let engine = app.state::<AudioEngine>();
            engine.stop();
            let minutes = if id == "snooze_10" { 10 } else { 30 };
            let app2 = app.clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_secs(minutes * 60));
                let engine = app2.state::<AudioEngine>();
                let _ = engine.start(&app2, None);
            });
        }
        "open" => {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }
        "test_alert" => {
            let app2 = app.clone();
            crate::commands::test_full_alert(app2.clone(), app2.state(), 3000).ok();
        }
        "quit" => {
            app.exit(0);
        }
        other => {
            if let Some(profile_id) = other.strip_prefix("profile:") {
                let _ = config_store::apply_patch(
                    app,
                    serde_json::json!({ "activeProfileId": profile_id }),
                );
            }
        }
    }
}
