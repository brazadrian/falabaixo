//! Estatísticas locais agregadas em buckets de 5 minutos (GOAL §14). Nunca
//! guarda áudio nem nada que permita reconstruir o que foi dito.

use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

const BUCKET_MS: i64 = 5 * 60 * 1000;
const STATS_FILENAME: &str = "stats.json";

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct StatsBucket {
    pub ts_ms: i64,
    pub alerts: u32,
    pub peak_level: u8,
    pub avg_level_sum: f64,
    pub avg_level_count: u32,
    pub minutes_monitored: f32,
}

impl StatsBucket {
    pub fn avg_level(&self) -> f32 {
        if self.avg_level_count == 0 {
            0.0
        } else {
            (self.avg_level_sum / self.avg_level_count as f64) as f32
        }
    }
}

#[derive(Default)]
pub struct StatsStore {
    buckets: Mutex<Vec<StatsBucket>>,
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn bucket_start(ts_ms: i64) -> i64 {
    ts_ms - (ts_ms % BUCKET_MS)
}

impl StatsStore {
    pub fn record_level(&self, level: u8) {
        let mut buckets = self.buckets.lock();
        let start = bucket_start(now_ms());
        match buckets.last_mut().filter(|b| b.ts_ms == start) {
            Some(bucket) => {
                bucket.peak_level = bucket.peak_level.max(level);
                bucket.avg_level_sum += level as f64;
                bucket.avg_level_count += 1;
                bucket.minutes_monitored += 0.05 / 60.0 * 20.0; // ~1 amostra a 20Hz
            }
            None => {
                buckets.push(StatsBucket {
                    ts_ms: start,
                    alerts: 0,
                    peak_level: level,
                    avg_level_sum: level as f64,
                    avg_level_count: 1,
                    minutes_monitored: 0.0,
                });
            }
        }
    }

    pub fn record_alert(&self) {
        let mut buckets = self.buckets.lock();
        let start = bucket_start(now_ms());
        match buckets.last_mut().filter(|b| b.ts_ms == start) {
            Some(bucket) => bucket.alerts += 1,
            None => buckets.push(StatsBucket {
                ts_ms: start,
                alerts: 1,
                ..Default::default()
            }),
        }
    }

    pub fn buckets_since(&self, range_days: u32) -> Vec<StatsBucket> {
        let cutoff = now_ms() - (range_days as i64 * 86_400_000);
        self.buckets
            .lock()
            .iter()
            .filter(|b| b.ts_ms >= cutoff)
            .cloned()
            .collect()
    }

    pub fn clear(&self) {
        self.buckets.lock().clear();
    }

    pub fn save(&self, app: &AppHandle) {
        let Ok(dir) = app.path().app_config_dir() else {
            return;
        };
        let _ = std::fs::create_dir_all(&dir);
        let buckets = self.buckets.lock().clone();
        if let Ok(json) = serde_json::to_string(&buckets) {
            let _ = std::fs::write(dir.join(STATS_FILENAME), json);
        }
    }

    pub fn load(&self, app: &AppHandle) {
        let Ok(dir) = app.path().app_config_dir() else {
            return;
        };
        let path = dir.join(STATS_FILENAME);
        if let Ok(raw) = std::fs::read_to_string(path) {
            if let Ok(buckets) = serde_json::from_str::<Vec<StatsBucket>>(&raw) {
                *self.buckets.lock() = buckets;
            }
        }
    }
}
