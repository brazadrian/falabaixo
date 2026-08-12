//! Limites de segurança imutáveis (GOAL Anexo B). Nunca expostos na UI,
//! nunca sobrescrevíveis por config.

pub const MAX_FLASH_HZ: f32 = 3.0;
pub const MAX_OPACITY: f32 = 0.70;
pub const MAX_ALERT_DBFS: f32 = -6.0;
pub const SOUND_FADE_IN_MS: u32 = 30;
pub const MIN_COOLDOWN_MS: u32 = 1000;
pub const MAX_CONTINUOUS_ALERT_MS: u32 = 30_000;
