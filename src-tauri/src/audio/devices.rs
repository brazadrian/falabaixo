use cpal::traits::{DeviceTrait, HostTrait};
use serde::Serialize;

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AudioDevice {
    pub id: String,
    pub name: String,
    pub is_default: bool,
}

pub fn list_input_devices() -> Vec<AudioDevice> {
    let host = cpal::default_host();
    let default_name = host.default_input_device().and_then(|d| d.name().ok());
    host.input_devices()
        .map(|devices| {
            devices
                .filter_map(|d| d.name().ok())
                .map(|name| AudioDevice {
                    is_default: Some(&name) == default_name.as_ref(),
                    id: name.clone(),
                    name,
                })
                .collect()
        })
        .unwrap_or_default()
}

pub fn list_output_devices() -> Vec<AudioDevice> {
    let host = cpal::default_host();
    let default_name = host.default_output_device().and_then(|d| d.name().ok());
    host.output_devices()
        .map(|devices| {
            devices
                .filter_map(|d| d.name().ok())
                .map(|name| AudioDevice {
                    is_default: Some(&name) == default_name.as_ref(),
                    id: name.clone(),
                    name,
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Heurístico usado no aviso de eco (GOAL §4.3): dispositivo de saída provavelmente
/// não é um fone, então o áudio do jogo pode vazar de volta pro microfone.
pub fn looks_like_loudspeaker(output_name: &str) -> bool {
    let n = output_name.to_lowercase();
    ["speaker", "alto-falante", "built-in output", "alto falante"]
        .iter()
        .any(|needle| n.contains(needle))
}
