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

/// Polos da curva A analógica (IEC 61672): f1 e f4 são duplos, f2 e f3 simples,
/// com 4 zeros em s=0.
const AW_F1: f64 = 20.598997;
const AW_F2: f64 = 107.65265;
const AW_F3: f64 = 737.86223;
const AW_F4: f64 = 12194.217;

impl AWeightingFilter {
    /// Projeta a cascata por transformada bilinear para a taxa de amostragem real
    /// do dispositivo (o mic pode rodar a 44.1kHz) e normaliza para 0 dB em 1 kHz,
    /// que é como a curva A é definida.
    fn new(sample_rate: f32) -> Self {
        let fs = (sample_rate as f64).max(8_000.0);
        let k = 2.0 * fs;
        // Cada polo analógico -2πf vira um polo digital pela bilinear; os zeros
        // em s=0 viram zeros em z=1, ou seja (1 - 2z⁻¹ + z⁻²) por estágio.
        let pole = |f: f64| {
            let p = -2.0 * std::f64::consts::PI * f;
            (k + p) / (k - p)
        };
        let (z1, z2, z3, z4) = (pole(AW_F1), pole(AW_F2), pole(AW_F3), pole(AW_F4));

        let mut coeffs = [
            [1.0, -2.0, 1.0, -(z1 + z1), z1 * z1],
            [1.0, -2.0, 1.0, -(z4 + z4), z4 * z4],
            [1.0, 0.0, 0.0, -(z2 + z3), z2 * z3],
        ];

        let gain = cascade_gain_at(&coeffs, 1_000.0, fs);
        if gain > 0.0 {
            for b in coeffs[0].iter_mut().take(3) {
                *b /= gain;
            }
        }

        Self {
            stages: coeffs.map(|c| Biquad {
                b0: c[0] as f32,
                b1: c[1] as f32,
                b2: c[2] as f32,
                a1: c[3] as f32,
                a2: c[4] as f32,
                ..Default::default()
            }),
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

/// |H(e^{jω})| da cascata. Roda só no projeto do filtro, nunca no caminho de áudio.
fn cascade_gain_at(coeffs: &[[f64; 5]; 3], freq: f64, fs: f64) -> f64 {
    let w = 2.0 * std::f64::consts::PI * freq / fs;
    let (sin_w, cos_w) = w.sin_cos();
    let (zr, zi) = (cos_w, -sin_w); // z⁻¹
    let (z2r, z2i) = (zr * zr - zi * zi, 2.0 * zr * zi); // z⁻²

    let mut gain = 1.0;
    for c in coeffs {
        let nr = c[0] + c[1] * zr + c[2] * z2r;
        let ni = c[1] * zi + c[2] * z2i;
        let dr = 1.0 + c[3] * zr + c[4] * z2r;
        let di = c[3] * zi + c[4] * z2i;
        let den = (dr * dr + di * di).sqrt();
        if den > 0.0 {
            gain *= (nr * nr + ni * ni).sqrt() / den;
        }
    }
    gain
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
        let a_weight = AWeightingFilter::new(cfg.sample_rate);
        Self {
            cfg,
            dc_mean: 0.0,
            a_weight,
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

    /// Ganho real do filtro medido por RMS entrada/saída, descartando o transiente.
    fn a_weight_gain_db(freq: f32, fs: f32) -> f32 {
        let mut filter = AWeightingFilter::new(fs);
        let total = fs as usize / 2;
        let settle = fs as usize / 10;
        let (mut sum_in, mut sum_out) = (0.0f64, 0.0f64);
        for i in 0..total {
            let x = (2.0 * PI * freq * i as f32 / fs).sin();
            let y = filter.process(x);
            if i >= settle {
                sum_in += (x as f64) * (x as f64);
                sum_out += (y as f64) * (y as f64);
            }
        }
        let n = (total - settle) as f64;
        (20.0 * ((sum_out / n).sqrt() / (sum_in / n).sqrt()).log10()) as f32
    }

    /// A curva A é 0 dB em 1 kHz por definição — o bug original atenuava 15 dB
    /// aí, empurrando a fala inteira para baixo do limiar de detecção.
    #[test]
    fn a_weighting_matches_standard_curve() {
        for fs in [44_100.0f32, 48_000.0] {
            for (freq, expected) in [(125.0, -16.1), (500.0, -3.2), (1000.0, 0.0), (2000.0, 1.2)] {
                let got = a_weight_gain_db(freq, fs);
                assert!(
                    (got - expected).abs() < 1.0,
                    "fs={fs}: {freq}Hz deveria ser ~{expected}dB, foi {got}dB"
                );
            }
        }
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
