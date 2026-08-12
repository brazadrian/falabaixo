//! GOAL §6.1: eleva o nível da janela de overlay para aparecer sobre apps em
//! fullscreen (kCGScreenSaverWindowLevel) e a torna visível em todos os Spaces.

use objc2::msg_send;
use objc2::runtime::AnyObject;
use tauri::WebviewWindow;

const NS_SCREEN_SAVER_WINDOW_LEVEL: i64 = 1000;
const CAN_JOIN_ALL_SPACES: u64 = 1 << 0;
const FULL_SCREEN_AUXILIARY: u64 = 1 << 8;
const STATIONARY: u64 = 1 << 4;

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
        let behavior = CAN_JOIN_ALL_SPACES | FULL_SCREEN_AUXILIARY | STATIONARY;
        let _: () = msg_send![ns_window, setCollectionBehavior: behavior];
        let _: () = msg_send![ns_window, setIgnoresMouseEvents: true];
    }
}
