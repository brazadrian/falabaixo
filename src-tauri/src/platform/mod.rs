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
