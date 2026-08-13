//! Espelha src/types/config.ts (GOAL §9). Fonte de verdade para o que é
//! persistido em disco; o front usa `zod` para validar o que recebe daqui.

use serde::{Deserialize, Serialize};

use crate::alerts::SoundModel;
use crate::detector::DetectionConfig as EngineDetectionConfig;

pub const CONFIG_VERSION: u32 = 1;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum VisualModel {
    BorderPulse,
    ScreenFlash,
    CornerBanner,
    Vignette,
    ScreenDim,
    ShakeFrame,
    GiantText,
    AngryPet,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectionConfig {
    pub warn_threshold: u8,
    pub critical_threshold: u8,
    pub hysteresis: u8,
    pub sustain_window_ms: u64,
    pub occupancy_ratio: f32,
    pub release_ms: u64,
    pub cooldown_ms: u64,
    pub critical_hold_ms: u64,
    pub voice_gate_offset_db: f32,
    pub a_weighting: bool,
    pub input_gain: f32,
    pub anti_fatigue: bool,
    pub anti_fatigue_count: u32,
}

impl Default for DetectionConfig {
    fn default() -> Self {
        Self {
            warn_threshold: 62,
            critical_threshold: 80,
            hysteresis: 8,
            sustain_window_ms: 2000,
            occupancy_ratio: 0.35,
            release_ms: 1200,
            cooldown_ms: 4000,
            critical_hold_ms: 3000,
            voice_gate_offset_db: 12.0,
            a_weighting: true,
            input_gain: 1.0,
            anti_fatigue: true,
            anti_fatigue_count: 5,
        }
    }
}

impl From<&DetectionConfig> for EngineDetectionConfig {
    fn from(c: &DetectionConfig) -> Self {
        EngineDetectionConfig {
            warn_threshold: c.warn_threshold,
            critical_threshold: c.critical_threshold,
            hysteresis: c.hysteresis,
            sustain_window_ms: c.sustain_window_ms,
            occupancy_ratio: c.occupancy_ratio,
            release_ms: c.release_ms,
            cooldown_ms: c.cooldown_ms,
            critical_hold_ms: c.critical_hold_ms,
            voice_gate_offset_db: c.voice_gate_offset_db,
            anti_fatigue: c.anti_fatigue,
            anti_fatigue_count: c.anti_fatigue_count,
            escalation_step_ms: 2500,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VisualConfig {
    pub enabled: bool,
    pub model: VisualModel,
    pub color: String,
    pub opacity: f32,
    pub thickness_px: f32,
    pub flash_hz: f32,
    pub corner: String,
    pub custom_text: String,
    pub monitor: String,
    pub reduced_motion: bool,
    pub fallback_when_blocked: String,
}

impl Default for VisualConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            model: VisualModel::BorderPulse,
            color: "#F85149".into(),
            opacity: 0.55,
            thickness_px: 16.0,
            flash_hz: 2.0,
            corner: "tr".into(),
            custom_text: "FALA BAIXO".into(),
            monitor: "primary".into(),
            reduced_motion: false,
            fallback_when_blocked: "system_notification".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SoundConfig {
    pub enabled: bool,
    pub model: SoundModel,
    pub volume: u8,
    pub custom_path: Option<String>,
    pub output_device: Option<String>,
    pub loop_while_over_threshold: bool,
    pub loop_interval_ms: u64,
}

impl Default for SoundConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            model: SoundModel::DoubleBeep,
            volume: 50,
            custom_path: None,
            output_device: None,
            loop_while_over_threshold: false,
            loop_interval_ms: 2500,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub intensity: u8,
    pub detection: DetectionConfig,
    pub visual: VisualConfig,
    pub sound: SoundConfig,
}

impl Profile {
    pub fn default_madrugada() -> Self {
        Self {
            id: "madrugada".into(),
            name: "Madrugada".into(),
            intensity: 3,
            detection: DetectionConfig::default(),
            visual: VisualConfig::default(),
            sound: SoundConfig::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScheduleRule {
    pub id: String,
    pub enabled: bool,
    pub days: Vec<u8>,
    pub start_time: String,
    pub end_time: String,
    pub profile_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScheduleConfig {
    pub enabled: bool,
    pub rules: Vec<ScheduleRule>,
    pub outside_schedule: String,
}

impl Default for ScheduleConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            outside_schedule: "pause".into(),
            rules: vec![ScheduleRule {
                id: "r1".into(),
                enabled: true,
                days: vec![0, 1, 2, 3, 4, 5, 6],
                start_time: "00:00".into(),
                end_time: "07:00".into(),
                profile_id: "madrugada".into(),
            }],
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationData {
    pub floor_db: f32,
    pub ceil_db: f32,
    pub calibrated_at: Option<String>,
    pub device_name: Option<String>,
}

impl Default for CalibrationData {
    fn default() -> Self {
        Self {
            floor_db: -60.0,
            ceil_db: -6.0,
            calibrated_at: None,
            device_name: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CustomSoundEntry {
    pub id: String,
    pub name: String,
    pub filename: String,
    pub path: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioConfig {
    pub input_device_id: Option<String>,
    pub auto_follow_default_device: bool,
    pub calibration: CalibrationData,
    #[serde(default)]
    pub custom_sounds: Vec<CustomSoundEntry>,
}

impl Default for AudioConfig {
    fn default() -> Self {
        Self {
            input_device_id: None,
            auto_follow_default_device: true,
            calibration: CalibrationData::default(),
            custom_sounds: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartupConfig {
    pub launch_at_login: bool,
    pub start_minimized: bool,
    pub start_monitoring: bool,
}

impl Default for StartupConfig {
    fn default() -> Self {
        Self {
            launch_at_login: false,
            start_minimized: true,
            start_monitoring: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutsConfig {
    pub toggle_pause: Option<String>,
    pub snooze_10min: Option<String>,
    pub panic_stop: Option<String>,
    #[serde(default = "default_true_val")]
    pub show_floating_toast: bool,
}

fn default_true_val() -> bool {
    true
}

impl Default for ShortcutsConfig {
    fn default() -> Self {
        Self {
            toggle_pause: Some("CommandOrControl+Shift+M".into()),
            snooze_10min: Some("CommandOrControl+Shift+S".into()),
            panic_stop: Some("CommandOrControl+Shift+Escape".into()),
            show_floating_toast: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StatsConfig {
    pub enabled: bool,
    pub retention_days: u32,
}

impl Default for StatsConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            retention_days: 30,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub version: u32,
    pub locale: String,
    pub theme: String,
    pub monitoring_enabled: bool,
    pub active_profile_id: String,
    pub profiles: Vec<Profile>,
    pub schedule: ScheduleConfig,
    pub audio: AudioConfig,
    pub startup: StartupConfig,
    pub shortcuts: ShortcutsConfig,
    pub stats: StatsConfig,
    pub onboarding_completed: bool,
    pub first_run_at: String,
}

impl AppConfig {
    pub fn defaults(now_iso: &str) -> Self {
        Self {
            version: CONFIG_VERSION,
            locale: "pt-BR".into(),
            theme: "dark".into(),
            monitoring_enabled: true,
            active_profile_id: "madrugada".into(),
            profiles: vec![Profile::default_madrugada()],
            schedule: ScheduleConfig::default(),
            audio: AudioConfig::default(),
            startup: StartupConfig::default(),
            shortcuts: ShortcutsConfig::default(),
            stats: StatsConfig::default(),
            onboarding_completed: false,
            first_run_at: now_iso.to_string(),
        }
    }

    pub fn active_profile(&self) -> Option<&Profile> {
        self.profiles
            .iter()
            .find(|p| p.id == self.active_profile_id)
    }
}
