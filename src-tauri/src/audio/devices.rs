use std::time::{Duration, Instant};

use cpal::traits::{DeviceTrait, HostTrait};
use ringbuf::traits::Consumer;
use serde::Serialize;

use super::capture::build_and_play;

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AudioDevice {
    pub id: String,
    pub name: String,
    pub is_default: bool,
}

/// Nome do dispositivo de entrada padrão — a calibração guarda isso para saber
/// que os limiares medidos pertencem a este microfone.
pub fn default_input_device_name() -> Option<String> {
    cpal::default_host()
        .default_input_device()
        .and_then(|d| d.name().ok())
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

/// Resultado do teste de microfone (GOAL §15: "falha visível, não silenciosa").
///
/// Existe porque "não captura nada" tem três causas indistinguíveis pela UI:
/// o stream nem abre, abre mas nenhum callback dispara, ou abre e entrega
/// silêncio digital. Cada uma pede uma orientação diferente ao usuário.
#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct InputProbe {
    pub ok: bool,
    pub device_name: Option<String>,
    pub sample_rate: u32,
    pub channels: u16,
    pub sample_format: String,
    /// Pico e RMS em dBFS na janela medida; `-140` equivale a zero binário.
    pub peak_db: f32,
    pub rms_db: f32,
    pub samples_seen: usize,
    pub error: Option<String>,
    pub diagnosis: String,
}

impl InputProbe {
    fn failed(error: String) -> Self {
        Self {
            ok: false,
            device_name: None,
            sample_rate: 0,
            channels: 0,
            sample_format: String::new(),
            peak_db: -140.0,
            rms_db: -140.0,
            samples_seen: 0,
            error: Some(error),
            diagnosis: "stream_error".into(),
        }
    }
}

fn to_db(amplitude: f32) -> f32 {
    20.0 * amplitude.max(1e-7).log10()
}

/// Abre o dispositivo por `duration_ms`, mede o que realmente chegou e devolve
/// um laudo. Roda numa thread própria porque `cpal::Stream` não é `Send`.
pub fn probe_input(device_id: Option<String>, duration_ms: u64) -> InputProbe {
    let window = Duration::from_millis(duration_ms.clamp(300, 10_000));

    std::thread::spawn(move || {
        let mut input = match build_and_play(device_id) {
            Ok(input) => input,
            Err(e) => return InputProbe::failed(e.to_string()),
        };

        let mut peak = 0.0f32;
        let mut sum_sq = 0.0f64;
        let mut samples_seen = 0usize;
        let start = Instant::now();
        let mut chunk = vec![0.0f32; 1024];

        while start.elapsed() < window {
            let read = input.consumer.pop_slice(&mut chunk);
            if read == 0 {
                std::thread::sleep(Duration::from_millis(5));
                continue;
            }
            for s in &chunk[..read] {
                peak = peak.max(s.abs());
                sum_sq += (*s as f64) * (*s as f64);
            }
            samples_seen += read;
        }

        let rms = if samples_seen > 0 {
            (sum_sq / samples_seen as f64).sqrt() as f32
        } else {
            0.0
        };

        let diagnosis = if samples_seen == 0 {
            // O driver aceitou o stream mas nunca chamou o callback.
            "no_callback"
        } else if peak <= 1e-6 {
            // Chegam amostras, todas zeradas: privacidade do SO ou mic mudo.
            "silent"
        } else {
            "ok"
        };

        InputProbe {
            ok: diagnosis == "ok",
            device_name: Some(input.device_name.clone()),
            sample_rate: input.sample_rate as u32,
            channels: input.channels,
            sample_format: input.sample_format.clone(),
            peak_db: to_db(peak),
            rms_db: to_db(rms),
            samples_seen,
            error: None,
            diagnosis: diagnosis.into(),
        }
    })
    .join()
    .unwrap_or_else(|_| InputProbe::failed("o teste de microfone travou".into()))
}

/// Heurístico usado no aviso de eco (GOAL §4.3): dispositivo de saída provavelmente
/// não é um fone, então o áudio do jogo pode vazar de volta pro microfone.
pub fn looks_like_loudspeaker(output_name: &str) -> bool {
    let n = output_name.to_lowercase();
    ["speaker", "alto-falante", "built-in output", "alto falante"]
        .iter()
        .any(|needle| n.contains(needle))
}
