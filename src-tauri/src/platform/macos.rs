//! GOAL §6.1: eleva o nível da janela de overlay para aparecer sobre apps em
//! fullscreen (kCGScreenSaverWindowLevel) e a torna visível em todos os Spaces.
//! GOAL §11.1: checagem de permissão de microfone via AVFoundation/TCC.

use std::time::Duration;

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use objc2::msg_send;
use objc2::runtime::{AnyClass, AnyObject};
use objc2_foundation::NSString;
use tauri::WebviewWindow;

#[link(name = "AVFoundation", kind = "framework")]
extern "C" {}



const CAN_JOIN_ALL_SPACES: u64 = 1 << 0;
const STATIONARY: u64 = 1 << 4;
const IGNORES_CYCLE: u64 = 1 << 6;
const FULL_SCREEN_AUXILIARY: u64 = 1 << 8;
const NS_SCREEN_SAVER_WINDOW_LEVEL: i64 = 1000;

pub fn elevate_overlay_window(window: &WebviewWindow) {
    let Ok(ns_window_ptr) = window.ns_window() else {
        return;
    };
    if ns_window_ptr.is_null() {
        return;
    }

    unsafe {
        let ns_window = ns_window_ptr.cast::<AnyObject>();
        let _: () = msg_send![ns_window, setLevel: NS_SCREEN_SAVER_WINDOW_LEVEL];

        // CAN_JOIN_ALL_SPACES + FULL_SCREEN_AUXILIARY + STATIONARY + IGNORES_CYCLE
        // permite que a janela flutue sobre aplicativos em tela cheia (Spaces dedicados)
        // sem roubar foco, sem participar de ciclos de janela e mesmo em segundo plano.
        let behavior = CAN_JOIN_ALL_SPACES | FULL_SCREEN_AUXILIARY | IGNORES_CYCLE | STATIONARY;
        let _: () = msg_send![ns_window, setCollectionBehavior: behavior];
        let _: () = msg_send![ns_window, setIgnoresMouseEvents: true];

        // Impede que o macOS esconda o overlay quando o FalaBaixo perde o foco ou é minimizado
        let _: () = msg_send![ns_window, setHidesOnDeactivate: false];
    }
}

pub fn order_front_overlay(window: &WebviewWindow) {
    let Ok(ns_window_ptr) = window.ns_window() else {
        return;
    };
    if ns_window_ptr.is_null() {
        return;
    }
    unsafe {
        let ns_window = ns_window_ptr.cast::<AnyObject>();
        let _: () = msg_send![ns_window, setLevel: NS_SCREEN_SAVER_WINDOW_LEVEL];
        let _: () = msg_send![ns_window, orderFrontRegardless];
    }
}

/// `AVCaptureDevice.authorizationStatus(for: .audio)` (GOAL §11.1, passo 1).
/// kAVMediaTypeAudio == "soun". Retorna o status já mapeado para as strings
/// usadas em todo o app: not_determined | restricted | denied | granted.
pub fn check_microphone_permission() -> &'static str {
    let Some(cls) = AnyClass::get("AVCaptureDevice") else {
        return "unknown";
    };
    let media_type = NSString::from_str("soun");
    unsafe {
        let status: i64 = msg_send![cls, authorizationStatusForMediaType: &*media_type];
        match status {
            0 => "not_determined",
            1 => "restricted",
            2 => "denied",
            3 => "granted",
            _ => "unknown",
        }
    }
}

/// Não existe uma API síncrona de "pedir e esperar resposta" sem lidar com
/// completion handlers do Objective-C. Em vez disso, abrir (e fechar rápido)
/// um `cpal` input stream já dispara o prompt nativo do TCC na primeira vez
/// — é exatamente o que o CoreAudio faz internamente ao pedir o device de
/// entrada. Depois disso, `check_microphone_permission` reflete a decisão do
/// usuário (GOAL §11.1, passo 2: "nunca tentar abrir o stream antes do clique",
/// que é justamente este comando).
pub fn request_microphone_permission() -> &'static str {
    let host = cpal::default_host();
    if let Some(device) = host.default_input_device() {
        if let Ok(config) = device.default_input_config() {
            let stream_config: cpal::StreamConfig = config.into();
            let built =
                device.build_input_stream(&stream_config, |_data: &[f32], _| {}, |_err| {}, None);
            if let Ok(stream) = built {
                let _ = stream.play();
                std::thread::sleep(Duration::from_millis(80));
                drop(stream);
            }
        }
    }
    check_microphone_permission()
}

pub fn open_microphone_settings() {
    let _ = std::process::Command::new("open")
        .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone")
        .spawn();
}
