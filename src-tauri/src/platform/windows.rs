//! GOAL §6.1: flags de janela para o overlay não roubar foco nem cliques.

use tauri::WebviewWindow;
use windows::Win32::Foundation::HWND;
use windows::Win32::UI::WindowsAndMessaging::{
    GetWindowLongPtrW, SetWindowLongPtrW, SetWindowPos, GWL_EXSTYLE, HWND_TOPMOST, SWP_NOACTIVATE,
    SWP_NOMOVE, SWP_NOSIZE, WS_EX_LAYERED, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, WS_EX_TRANSPARENT,
};

pub fn apply_overlay_window_styles(window: &WebviewWindow) {
    let Ok(hwnd) = window.hwnd() else {
        return;
    };
    apply_styles(HWND(hwnd.0 as _));
}

fn apply_styles(hwnd: HWND) {
    unsafe {
        let current = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        let extra = WS_EX_TRANSPARENT.0 as isize
            | WS_EX_NOACTIVATE.0 as isize
            | WS_EX_TOOLWINDOW.0 as isize
            | WS_EX_LAYERED.0 as isize;
        SetWindowLongPtrW(hwnd, GWL_EXSTYLE, current | extra);
        let _ = SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE,
        );
    }
}

/// Windows não tem uma API de prompt como o macOS (GOAL §11.2). A estratégia
/// é tentar abrir o stream e classificar o erro do WASAPI.
pub fn check_microphone_permission() -> &'static str {
    use cpal::traits::{DeviceTrait, HostTrait};
    let host = cpal::default_host();
    let Some(device) = host.default_input_device() else {
        return "no_device";
    };
    match device.default_input_config() {
        Ok(_) => "granted",
        Err(e) => {
            let msg = e.to_string().to_lowercase();
            if msg.contains("access") || msg.contains("denied") || msg.contains("permission") {
                "denied"
            } else {
                "unknown"
            }
        }
    }
}

/// Sem API de prompt: o "pedido" é o mesmo que checar (GOAL §11.2).
pub fn request_microphone_permission() -> &'static str {
    check_microphone_permission()
}

pub fn open_microphone_settings() {
    let _ = std::process::Command::new("cmd")
        .args(["/C", "start", "ms-settings:privacy-microphone"])
        .spawn();
}
