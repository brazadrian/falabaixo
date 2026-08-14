//! Rotinas de calibração guiada (GOAL §12): 3 passos medindo estatísticas de
//! nível (dB) para derivar floor/warn/critical por dispositivo.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CalibrationStep {
    Silence,
    Normal,
    Loud,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationResult {
    pub floor_db: f32,
    pub ceil_db: f32,
    pub warn_threshold: u8,
    pub critical_threshold: u8,
    pub warning: Option<String>,
}

#[derive(thiserror::Error, Debug)]
pub enum CalibrationError {
    #[error("a diferença entre suas duas vozes ficou muito pequena para medir com confiança")]
    LoudTooCloseToNormal,
    #[error("o piso de ruído medido ficou muito próximo da sua voz normal")]
    FloorTooCloseToNormal,
    #[error("nenhuma amostra coletada nesta etapa")]
    NoSamples,
}

/// Coleta simples de amostras de dB para uma etapa da calibração.
#[derive(Default)]
pub struct StepSamples {
    values: Vec<f32>,
}

impl StepSamples {
    pub fn push(&mut self, db: f32) {
        self.values.push(db);
    }

    fn percentile(&self, p: f32) -> Option<f32> {
        if self.values.is_empty() {
            return None;
        }
        let mut sorted = self.values.clone();
        sorted.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let idx = ((sorted.len() - 1) as f32 * p).round() as usize;
        Some(sorted[idx])
    }

    pub fn median(&self) -> Option<f32> {
        self.percentile(0.5)
    }

    pub fn percentile_10(&self) -> Option<f32> {
        self.percentile(0.10)
    }
}

const FLOOR_DB: f32 = -60.0;
const CEIL_DB: f32 = -6.0;

fn db_to_level(db: f32) -> u8 {
    (((db - FLOOR_DB) / (CEIL_DB - FLOOR_DB) * 100.0).round()).clamp(0.0, 100.0) as u8
}

/// Calcula o resultado final a partir das três etapas (GOAL §12, "Cálculo").
pub fn compute_result(
    silence: &StepSamples,
    normal: &StepSamples,
    loud: &StepSamples,
) -> Result<CalibrationResult, CalibrationError> {
    let floor_db = silence.percentile_10().ok_or(CalibrationError::NoSamples)?;
    let normal_db = normal.median().ok_or(CalibrationError::NoSamples)?;
    let loud_db = loud.median().ok_or(CalibrationError::NoSamples)?;

    if loud_db - normal_db < 6.0 {
        return Err(CalibrationError::LoudTooCloseToNormal);
    }
    if normal_db - floor_db < 10.0 {
        return Err(CalibrationError::FloorTooCloseToNormal);
    }

    let ceil_db = loud_db + 6.0;
    let warn_db = normal_db + (loud_db - normal_db) * 0.55;
    let warn_threshold = db_to_level(warn_db);
    let critical_threshold = (warn_threshold as i32 + 18).min(95) as u8;

    let warning = if floor_db > -40.0 {
        Some(
            "Seu ambiente ou microfone tem bastante ruído — os avisos podem ficar imprecisos. \
             Tente reduzir ganho ou aproximar o mic."
                .to_string(),
        )
    } else {
        None
    };

    Ok(CalibrationResult {
        floor_db,
        ceil_db,
        warn_threshold,
        critical_threshold,
        warning,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn samples(values: &[f32]) -> StepSamples {
        let mut s = StepSamples::default();
        for v in values {
            s.push(*v);
        }
        s
    }

    #[test]
    fn computes_thresholds_from_typical_samples() {
        let silence = samples(&[-55.0; 50]);
        let normal = samples(&[-30.0; 80]);
        let loud = samples(&[-14.0; 50]);

        let result = compute_result(&silence, &normal, &loud).unwrap();
        assert!(result.warn_threshold > 0 && result.warn_threshold < 100);
        assert!(result.critical_threshold > result.warn_threshold);
        assert!(result.critical_threshold <= 95);
    }

    #[test]
    fn rejects_when_loud_too_close_to_normal() {
        let silence = samples(&[-55.0; 50]);
        let normal = samples(&[-30.0; 50]);
        let loud = samples(&[-27.0; 50]); // diferença de 3dB < 6dB exigido
        assert!(matches!(
            compute_result(&silence, &normal, &loud),
            Err(CalibrationError::LoudTooCloseToNormal)
        ));
    }

    #[test]
    fn rejects_when_floor_too_close_to_normal() {
        let silence = samples(&[-35.0; 50]);
        let normal = samples(&[-30.0; 50]); // só 5dB acima do piso, exige >=10
        let loud = samples(&[-14.0; 50]);
        assert!(matches!(
            compute_result(&silence, &normal, &loud),
            Err(CalibrationError::FloorTooCloseToNormal)
        ));
    }
}

// --- Sessão runtime de calibração (coleta ao vivo do microfone) ---

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

use parking_lot::Mutex;
use tauri::{AppHandle, Emitter};

use crate::audio::analyzer::{Analyzer, AnalyzerConfig};
use crate::audio::capture::build_and_play;

fn step_duration_ms(step: CalibrationStep) -> u64 {
    match step {
        CalibrationStep::Silence => 5_000,
        CalibrationStep::Normal => 8_000,
        CalibrationStep::Loud => 5_000,
    }
}

#[derive(Default)]
pub struct CalibrationSession {
    running: Arc<AtomicBool>,
    pub silence: Arc<Mutex<StepSamples>>,
    pub normal: Arc<Mutex<StepSamples>>,
    pub loud: Arc<Mutex<StepSamples>>,
}

impl CalibrationSession {
    pub fn start_step(&self, app: &AppHandle, step: CalibrationStep) {
        self.cancel();
        self.running.store(true, Ordering::Relaxed);

        let running = self.running.clone();
        let target = match step {
            CalibrationStep::Silence => self.silence.clone(),
            CalibrationStep::Normal => self.normal.clone(),
            CalibrationStep::Loud => self.loud.clone(),
        };
        target.lock().values.clear();

        let app = app.clone();
        let duration_ms = step_duration_ms(step);
        // Calibrar por um microfone e monitorar por outro produziria limiares
        // que não valem para nada — use o mesmo dispositivo da captura.
        let device_id = crate::audio::configured_input_device(&app);

        std::thread::spawn(move || {
            let Ok(input) = build_and_play(device_id) else {
                return;
            };
            let (stream, sample_rate, mut consumer) =
                (input.stream, input.sample_rate, input.consumer);
            let mut analyzer = Analyzer::new(AnalyzerConfig {
                sample_rate,
                a_weighting: true,
                input_gain: 1.0,
            });
            let block_size = ((sample_rate / 100.0).round() as usize).max(1);
            let mut block = vec![0.0f32; block_size];
            let start = std::time::Instant::now();

            while running.load(Ordering::Relaxed)
                && start.elapsed().as_millis() < duration_ms as u128
            {
                use ringbuf::traits::{Consumer, Observer};
                if consumer.occupied_len() < block.len() {
                    std::thread::sleep(Duration::from_millis(3));
                    continue;
                }
                if consumer.pop_slice(&mut block) < block.len() {
                    continue;
                }
                let out = analyzer.process_block(&mut block);
                target.lock().push(out.db_smooth);

                let _ = app.emit(
                    "calibration://progress",
                    serde_json::json!({
                        "step": format!("{step:?}"),
                        "elapsedMs": start.elapsed().as_millis() as u64,
                        "totalMs": duration_ms,
                        "measuredDb": out.db_smooth,
                    }),
                );
            }
            drop(stream);
        });
    }

    pub fn cancel(&self) {
        self.running.store(false, Ordering::Relaxed);
    }

    pub fn reset(&self) {
        self.cancel();
        self.silence.lock().values.clear();
        self.normal.lock().values.clear();
        self.loud.lock().values.clear();
    }

    pub fn finish(&self) -> Result<CalibrationResult, CalibrationError> {
        self.cancel();
        compute_result(&self.silence.lock(), &self.normal.lock(), &self.loud.lock())
    }
}
