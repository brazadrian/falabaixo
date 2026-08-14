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
///
/// A checagem precisa **abrir o stream de verdade**. `default_input_config()`
/// só faz `GetMixFormat`, que responde mesmo com o microfone bloqueado nas
/// configurações de privacidade — o gate do Windows é o `IAudioClient::
/// Initialize`, que só acontece no `build_input_stream`. Por isso a versão
/// anterior devolvia "granted" em máquina bloqueada e o app dizia que estava
/// tudo certo enquanto não capturava nada.
pub fn check_microphone_permission() -> &'static str {
    // `cpal::Stream` não é `Send`: abre e fecha dentro de uma thread própria.
    // Reusa o mesmo caminho da captura para não divergir de formato/dispositivo.
    std::thread::spawn(|| match crate::audio::capture::build_and_play(None) {
        Ok(_) => "granted",
        Err(crate::audio::capture::CaptureError::NoDevice) => "no_device",
        Err(e) => {
            let msg = e.to_string().to_lowercase();
            if msg.contains("access")
                || msg.contains("denied")
                || msg.contains("permission")
                || msg.contains("0x80070005")
            {
                "denied"
            } else {
                "unknown"
            }
        }
    })
    .join()
    .unwrap_or("unknown")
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
