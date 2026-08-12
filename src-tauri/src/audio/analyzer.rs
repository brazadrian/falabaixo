//! Bloco a bloco: RMS -> dBFS -> envelope follower assimétrico (GOAL §4.2).

const FLOOR_DB: f32 = -60.0;
const CEIL_DB: f32 = -6.0;
const DC_ALPHA: f32 = 0.0005;
const ATTACK_MS: f32 = 25.0;
const RELEASE_MS: f32 = 300.0;
const BLOCK_MS: f32 = 10.0;
const PEAK_HOLD_MS: f32 = 1500.0;

/// Cascata biquad de 2ª ordem que aproxima a curva de ponderação A (44.1/48kHz).
struct AWeightingFilter {
    stages: [Biquad; 3],
}

#[derive(Clone, Copy, Default)]
struct Biquad {
    b0: f32,
    b1: f32,
    b2: f32,
    a1: f32,
    a2: f32,
    x1: f32,
    x2: f32,
    y1: f32,
    y2: f32,
}

impl Biquad {
    fn process(&mut self, x: f32) -> f32 {
        let y = self.b0 * x + self.b1 * self.x1 + self.b2 * self.x2
            - self.a1 * self.y1
            - self.a2 * self.y2;
        self.x2 = self.x1;
        self.x1 = x;
        self.y2 = self.y1;
        self.y1 = y;
        y
    }
}

impl AWeightingFilter {
    /// Coeficientes pré-calculados para 48kHz (high-pass em cascata aproximando A-weighting).
    fn new_48k() -> Self {
        Self {
            stages: [
                Biquad {
                    b0: 0.255_243,
                    b1: -0.510_486,
                    b2: 0.255_243,
                    a1: -1.988_91,
                    a2: 0.988_954,
                    ..Default::default()
                },
                Biquad {
                    b0: 1.0,
                    b1: -2.0,
                    b2: 1.0,
                    a1: -1.977_856,
                    a2: 0.978_030,
                    ..Default::default()
                },
                Biquad {
                    b0: 1.0,
                    b1: -2.0,
                    b2: 1.0,
                    a1: -1.798_142,
                    a2: 0.808_351,
                    ..Default::default()
                },
            ],
        }
    }

    fn process(&mut self, x: f32) -> f32 {
        let mut y = x;
        for stage in &mut self.stages {
            y = stage.process(y);
        }
        y
    }
}

pub struct AnalyzerConfig {
    pub sample_rate: f32,
    pub a_weighting: bool,
    pub input_gain: f32,
}

impl Default for AnalyzerConfig {
    fn default() -> Self {
        Self {
            sample_rate: 48_000.0,
            a_weighting: true,
            input_gain: 1.0,
        }
    }
}

pub struct AnalyzerOutput {
    pub level: u8,
    pub peak: u8,
    pub db: f32,
    pub db_smooth: f32,
}

pub struct Analyzer {
    cfg: AnalyzerConfig,
    dc_mean: f32,
    a_weight: AWeightingFilter,
    smooth_db: f32,
    peak_hold_db: f32,
    peak_hold_blocks_remaining: u32,
    attack_alpha: f32,
    release_alpha: f32,
}

impl Analyzer {
    pub fn new(cfg: AnalyzerConfig) -> Self {
        let attack_alpha = 1.0 - (-BLOCK_MS / ATTACK_MS).exp();
        let release_alpha = 1.0 - (-BLOCK_MS / RELEASE_MS).exp();
        Self {
            cfg,
            dc_mean: 0.0,
            a_weight: AWeightingFilter::new_48k(),
            smooth_db: FLOOR_DB,
            peak_hold_db: FLOOR_DB,
            peak_hold_blocks_remaining: 0,
            attack_alpha,
            release_alpha,
        }
    }

    /// Processa um bloco (~10ms) de samples mono `f32` normalizados em [-1, 1].
    pub fn process_block(&mut self, samples: &mut [f32]) -> AnalyzerOutput {
        for x in samples.iter_mut() {
            self.dc_mean += DC_ALPHA * (*x - self.dc_mean);
            let mut v = (*x - self.dc_mean) * self.cfg.input_gain;
            if self.cfg.a_weighting {
                v = self.a_weight.process(v);
            }
            *x = v;
        }

        let sum_sq: f32 = samples.iter().map(|s| s * s).sum();
        let rms = (sum_sq / samples.len().max(1) as f32).sqrt();
        let db = 20.0 * rms.max(1e-7).log10();

        let alpha = if db > self.smooth_db {
            self.attack_alpha
        } else {
            self.release_alpha
        };
        self.smooth_db += alpha * (db - self.smooth_db);

        let peak_hold_blocks = (PEAK_HOLD_MS / BLOCK_MS) as u32;
        if self.smooth_db >= self.peak_hold_db {
            self.peak_hold_db = self.smooth_db;
            self.peak_hold_blocks_remaining = peak_hold_blocks;
        } else if self.peak_hold_blocks_remaining > 0 {
            self.peak_hold_blocks_remaining -= 1;
        } else {
            self.peak_hold_db = self.smooth_db;
        }

        AnalyzerOutput {
            level: db_to_level(self.smooth_db),
            peak: db_to_level(self.peak_hold_db),
            db,
            db_smooth: self.smooth_db,
        }
    }
}

/// Converte dBFS suavizado para a escala 0-100 "Nível de Voz" (GOAL §4.4).
pub fn db_to_level(db: f32) -> u8 {
    let level = ((db - FLOOR_DB) / (CEIL_DB - FLOOR_DB) * 100.0).round();
    level.clamp(0.0, 100.0) as u8
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::f32::consts::PI;

    fn sine_block(freq: f32, sample_rate: f32, amplitude: f32, len: usize) -> Vec<f32> {
        (0..len)
            .map(|i| amplitude * (2.0 * PI * freq * i as f32 / sample_rate).sin())
            .collect()
    }

    #[test]
    fn rms_of_known_sine_matches_expected_dbfs() {
        let sample_rate = 48_000.0;
        let mut analyzer = Analyzer::new(AnalyzerConfig {
            sample_rate,
            a_weighting: false,
            input_gain: 1.0,
        });
        // amplitude 1.0 => RMS = 1/sqrt(2) => dBFS ≈ -3.0103
        let mut block = sine_block(1000.0, sample_rate, 1.0, 480);
        let mut out = analyzer.process_block(&mut block);
        for _ in 0..50 {
            let mut b = sine_block(1000.0, sample_rate, 1.0, 480);
            out = analyzer.process_block(&mut b);
        }
        assert!((out.db - (-3.0103)).abs() < 0.2, "db was {}", out.db);
    }

    #[test]
    fn db_to_level_clamps_to_0_100() {
        assert_eq!(db_to_level(-120.0), 0);
        assert_eq!(db_to_level(10.0), 100);
        assert_eq!(db_to_level(-60.0), 0);
        assert_eq!(db_to_level(-6.0), 100);
        assert_eq!(db_to_level(-33.0), 50);
    }
}
