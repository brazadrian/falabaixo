#[cfg(target_os = "macos")]
pub mod macos;

#[cfg(target_os = "windows")]
pub mod windows;

use tauri::WebviewWindow;

/// Aplica os ajustes de plataforma que fazem o overlay ficar acima de apps em
/// fullscreen e não roubar cliques do jogo (GOAL §6.1).
pub fn configure_overlay_window(window: &WebviewWindow) {
    let _ = window.set_ignore_cursor_events(true);

    #[cfg(target_os = "macos")]
    macos::elevate_overlay_window(window);

    #[cfg(target_os = "windows")]
    windows::apply_overlay_window_styles(window);
}

pub fn order_front_overlay_window(window: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    macos::order_front_overlay(window);
    #[cfg(not(target_os = "macos"))]
    let _ = window;
}

/// GOAL §11: not_determined | restricted | denied | granted | no_device | unknown.
pub fn check_microphone_permission() -> &'static str {
    #[cfg(target_os = "macos")]
    return macos::check_microphone_permission();
    #[cfg(target_os = "windows")]
    return windows::check_microphone_permission();
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    return "unknown";
}

pub fn request_microphone_permission() -> &'static str {
    #[cfg(target_os = "macos")]
    return macos::request_microphone_permission();
    #[cfg(target_os = "windows")]
    return windows::request_microphone_permission();
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    return "unknown";
}

pub fn open_microphone_settings() {
    #[cfg(target_os = "macos")]
    macos::open_microphone_settings();
    #[cfg(target_os = "windows")]
    windows::open_microphone_settings();
}
