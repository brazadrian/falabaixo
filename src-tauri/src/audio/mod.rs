pub mod analyzer;
pub mod capture;
pub mod devices;

pub use capture::AudioEngine;

/// Microfone escolhido pelo usuário, ou `None` para seguir o padrão do sistema.
///
/// Todo caminho que liga o monitoramento passa por aqui: antes cada chamador
/// passava `None` fixo, o que fazia `audio.inputDeviceId` ser config morta —
/// escolher o microfone na UI não mudava nada na captura.
pub fn configured_input_device(app: &tauri::AppHandle) -> Option<String> {
    let config = crate::config::store::load_or_init(app);
    if config.audio.auto_follow_default_device {
        return None;
    }
    config
        .audio
        .input_device_id
        .filter(|id| !id.trim().is_empty())
}
