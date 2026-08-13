use serde::Serialize;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, WebviewWindow};

use crate::platform::{configure_overlay_window, order_front_overlay_window};

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct OverlayRenderPayload {
    pub intensity: u32,
    pub escalation: u32,
    pub level: u8,
    pub model: String,
}

/// Aplica os ajustes de plataforma (click-through, nível acima de fullscreen) e
/// redimensiona o overlay para cobrir o monitor ativo (GOAL §6.1).
pub fn setup_overlay_window(app: &AppHandle) {
    let Some(window) = app.get_webview_window("overlay") else {
        return;
    };
    configure_overlay_window(&window);
    fit_to_active_monitor(&window);
}

fn find_active_monitor(window: &WebviewWindow) -> Option<tauri::Monitor> {
    if let Ok(cursor_pos) = window.cursor_position() {
        if let Ok(monitors) = window.available_monitors() {
            let cx = cursor_pos.x as i32;
            let cy = cursor_pos.y as i32;
            for mon in monitors {
                let pos = mon.position();
                let size = mon.size();
                let min_x = pos.x;
                let min_y = pos.y;
                let max_x = min_x + size.width as i32;
                let max_y = min_y + size.height as i32;
                if cx >= min_x && cx < max_x && cy >= min_y && cy < max_y {
                    return Some(mon);
                }
            }
        }
    }
    window
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| window.primary_monitor().ok().flatten())
}

fn fit_to_active_monitor(window: &WebviewWindow) {
    if let Some(monitor) = find_active_monitor(window) {
        let size = monitor.size();
        let scale = monitor.scale_factor();
        let _ = window.set_size(LogicalSize::new(
            size.width as f64 / scale,
            size.height as f64 / scale,
        ));
        let _ = window.set_position(monitor.position().to_logical::<f64>(scale));
    }
}

pub fn show_alert(app: &AppHandle, model: &str, intensity: u32, escalation: u32, level: u8) {
    let payload = OverlayRenderPayload {
        intensity,
        escalation,
        level,
        model: model.to_string(),
    };

    // `show_alert` também é chamado da thread de áudio, e mexer na NSWindow
    // (nível, collection behavior, geometria) só é seguro na main thread.
    let app = app.clone();
    let _ = app.clone().run_on_main_thread(move || {
        let Some(window) = app.get_webview_window("overlay") else {
            return;
        };

        // Aplica geometria e configuração de plataforma (CanJoinAllSpaces / TopMost)
        // antes de abrir a janela.
        fit_to_active_monitor(&window);
        configure_overlay_window(&window);

        let _ = window.show();

        // Reaplica o nível e traz para a frente *depois* do `show` caso o backend
        // da janela tenha sobrescrito o nível para NSFloatingWindowLevel.
        configure_overlay_window(&window);
        order_front_overlay_window(&window);

        // O evento de render sai só *depois* da janela visível
        let _ = app.emit("overlay://render", payload);
    });
}

pub fn hide_alert(app: &AppHandle) {
    let _ = app.emit("overlay://hide", serde_json::json!({}));
    let app = app.clone();
    let _ = app.clone().run_on_main_thread(move || {
        if let Some(window) = app.get_webview_window("overlay") {
            let _ = window.hide();
        }
    });
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ToastPayload {
    pub title: String,
    pub subtitle: Option<String>,
    pub icon: String,
    pub duration_ms: u64,
}

/// Exibe uma notificação flutuante discreta sobre jogos e apps em tela cheia.
pub fn show_toast(
    app: &AppHandle,
    title: &str,
    subtitle: Option<&str>,
    icon: &str,
    duration_ms: u64,
) {
    let payload = ToastPayload {
        title: title.to_string(),
        subtitle: subtitle.map(|s| s.to_string()),
        icon: icon.to_string(),
        duration_ms,
    };

    let app_clone = app.clone();
    let _ = app.clone().run_on_main_thread(move || {
        let Some(window) = app_clone.get_webview_window("overlay") else {
            return;
        };

        fit_to_active_monitor(&window);
        configure_overlay_window(&window);

        let _ = window.show();

        configure_overlay_window(&window);
        order_front_overlay_window(&window);

        let _ = app_clone.emit("overlay://toast", payload);
    });

    let app_hide = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(duration_ms + 400));
        let _ = app_hide.clone().run_on_main_thread(move || {
            if let Some(window) = app_hide.get_webview_window("overlay") {
                let _ = window.hide();
            }
        });
    });
}
