use serde::Serialize;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, WebviewWindow};

use crate::platform::configure_overlay_window;

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct OverlayRenderPayload {
    pub intensity: u32,
    pub escalation: u32,
    pub level: u8,
    pub model: String,
}

/// Aplica os ajustes de plataforma (click-through, nível acima de fullscreen) e
/// redimensiona o overlay para cobrir o monitor primário (GOAL §6.1).
pub fn setup_overlay_window(app: &AppHandle) {
    let Some(window) = app.get_webview_window("overlay") else {
        return;
    };
    configure_overlay_window(&window);
    fit_to_primary_monitor(&window);
}

fn fit_to_primary_monitor(window: &WebviewWindow) {
    if let Ok(Some(monitor)) = window.primary_monitor() {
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
    if let Some(window) = app.get_webview_window("overlay") {
        // Reaplica nível de janela + click-through + collection behavior a cada
        // exibição. A elevação inicial roda em `setup()`, mas a NSWindow nativa
        // pode não estar totalmente pronta naquele instante (criação do
        // WKWebView é assíncrona) — reforçar aqui garante que o overlay fique
        // de fato acima de outros apps mesmo se aquela primeira tentativa não
        // tiver pego (GOAL §6.1).
        configure_overlay_window(&window);
        fit_to_primary_monitor(&window);
        let _ = window.set_always_on_top(true);
        let _ = window.show();
        let _ = app.emit(
            "overlay://render",
            OverlayRenderPayload {
                intensity,
                escalation,
                level,
                model: model.to_string(),
            },
        );
    }
}

pub fn hide_alert(app: &AppHandle) {
    let _ = app.emit("overlay://hide", serde_json::json!({}));
    if let Some(window) = app.get_webview_window("overlay") {
        let _ = window.hide();
    }
}
