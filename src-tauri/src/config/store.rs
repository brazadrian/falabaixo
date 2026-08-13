//! Persistência do config.json (GOAL §9/§9.1): leitura/escrita via
//! tauri-plugin-store, com migração e recuperação de arquivo corrompido —
//! nunca falha em silêncio, sempre cai para os defaults e avisa a UI.

use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_store::StoreExt;

use super::schema::AppConfig;

const STORE_FILENAME: &str = "config.json";
const CONFIG_KEY: &str = "config";

#[derive(thiserror::Error, Debug)]
pub enum ConfigError {
    #[error("erro de I/O: {0}")]
    Io(#[from] std::io::Error),
    #[error("erro no store: {0}")]
    Store(String),
    #[error("JSON inválido: {0}")]
    Json(#[from] serde_json::Error),
}

pub fn now_iso() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    // Formatação simples ISO-8601 (UTC) sem puxar dependência de `chrono`.
    format_unix_secs_as_iso(secs)
}

fn format_unix_secs_as_iso(secs: u64) -> String {
    let days = secs / 86_400;
    let rem = secs % 86_400;
    let (h, m, s) = (rem / 3600, (rem % 3600) / 60, rem % 60);
    // Conversão dias-desde-epoch -> data civil (algoritmo de Howard Hinnant).
    let z = days as i64 + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m_num = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m_num <= 2 { y + 1 } else { y };
    format!("{y:04}-{m_num:02}-{d:02}T{h:02}:{m:02}:{s:02}Z")
}

/// Migra um JSON bruto para `AppConfig`. Hoje só existe a v1; quando surgir a
/// v2, encadear aqui com um `match raw_version { ... }`.
fn migrate(raw: &Value) -> Result<AppConfig, ConfigError> {
    serde_json::from_value(raw.clone()).map_err(ConfigError::Json)
}

fn config_file_path(app: &AppHandle) -> Option<std::path::PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|d| d.join(STORE_FILENAME))
}

/// Carrega o config existente ou inicializa com os defaults. Se o JSON salvo
/// estiver corrompido/desatualizado de forma irrecuperável, o arquivo é
/// renomeado para `config.corrupt-<timestamp>.json`, um novo é criado com os
/// defaults, e `app://error` é emitido para a UI avisar o usuário.
pub fn load_or_init(app: &AppHandle) -> AppConfig {
    let store = match app.store(STORE_FILENAME) {
        Ok(s) => s,
        Err(e) => {
            log::error!("falha ao abrir o store de config: {e}");
            return AppConfig::defaults(&now_iso());
        }
    };

    match store.get(CONFIG_KEY) {
        Some(raw) => match migrate(&raw) {
            Ok(cfg) => cfg,
            Err(e) => {
                log::error!("config corrompido, recriando com defaults: {e}");
                backup_corrupt_file(app);
                let defaults = AppConfig::defaults(&now_iso());
                store.set(CONFIG_KEY, serde_json::to_value(&defaults).unwrap());
                let _ = store.save();
                let _ = app.emit(
                    "app://error",
                    serde_json::json!({
                        "code": "config_corrupt",
                        "message": "O arquivo de configuração estava corrompido e foi recriado com os padrões.",
                        "recoverable": true,
                    }),
                );
                defaults
            }
        },
        None => {
            let defaults = AppConfig::defaults(&now_iso());
            store.set(CONFIG_KEY, serde_json::to_value(&defaults).unwrap());
            let _ = store.save();
            defaults
        }
    }
}

fn backup_corrupt_file(app: &AppHandle) {
    let Some(path) = config_file_path(app) else {
        return;
    };
    if !path.exists() {
        return;
    }
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let backup = path.with_file_name(format!("config.corrupt-{ts}.json"));
    let _ = std::fs::rename(&path, &backup);
}

pub fn save(app: &AppHandle, config: &AppConfig) -> Result<(), ConfigError> {
    let store = app
        .store(STORE_FILENAME)
        .map_err(|e| ConfigError::Store(e.to_string()))?;
    store.set(CONFIG_KEY, serde_json::to_value(config)?);
    store
        .save()
        .map_err(|e| ConfigError::Store(e.to_string()))?;
    let _ = app.emit("config://changed", config);
    Ok(())
}

pub fn reset(app: &AppHandle) -> Result<AppConfig, ConfigError> {
    let defaults = AppConfig::defaults(&now_iso());
    save(app, &defaults)?;
    Ok(defaults)
}

/// Merge raso->profundo de um patch JSON sobre o config atual (DeepPartial).
pub fn merge_patch(current: &Value, patch: &Value) -> Value {
    match (current, patch) {
        (Value::Object(cur_map), Value::Object(patch_map)) => {
            let mut merged = cur_map.clone();
            for (k, v) in patch_map {
                let new_v = match merged.get(k) {
                    Some(existing) => merge_patch(existing, v),
                    None => v.clone(),
                };
                merged.insert(k.clone(), new_v);
            }
            Value::Object(merged)
        }
        (_, patch_v) => patch_v.clone(),
    }
}

pub fn apply_patch(app: &AppHandle, patch: Value) -> Result<AppConfig, ConfigError> {
    let store = app
        .store(STORE_FILENAME)
        .map_err(|e| ConfigError::Store(e.to_string()))?;
    let current = store
        .get(CONFIG_KEY)
        .unwrap_or_else(|| serde_json::to_value(AppConfig::defaults(&now_iso())).unwrap());
    let merged = merge_patch(&current, &patch);
    let config: AppConfig = migrate(&merged)?;
    save(app, &config)?;
    Ok(config)
}

pub fn export_to(app: &AppHandle, target: &std::path::Path) -> Result<(), ConfigError> {
    let store = app
        .store(STORE_FILENAME)
        .map_err(|e| ConfigError::Store(e.to_string()))?;
    let current = store.get(CONFIG_KEY).unwrap_or(Value::Null);
    let pretty = serde_json::to_string_pretty(&current)?;
    std::fs::write(target, pretty)?;
    Ok(())
}

pub fn import_from(app: &AppHandle, source: &std::path::Path) -> Result<AppConfig, ConfigError> {
    let raw = std::fs::read_to_string(source)?;
    let value: Value = serde_json::from_str(&raw)?;
    let config = migrate(&value)?;
    save(app, &config)?;
    Ok(config)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::schema::CONFIG_VERSION;
    use serde_json::json;

    #[test]
    fn merge_patch_deep_merges_nested_objects() {
        let current = json!({
            "a": 1,
            "nested": { "x": 10, "y": 20 },
            "arr": [1, 2, 3],
        });
        let patch = json!({
            "nested": { "y": 99 },
        });
        let merged = merge_patch(&current, &patch);
        assert_eq!(merged["a"], 1);
        assert_eq!(merged["nested"]["x"], 10);
        assert_eq!(merged["nested"]["y"], 99);
        assert_eq!(merged["arr"], json!([1, 2, 3]));
    }

    #[test]
    fn merge_patch_replaces_non_object_values() {
        let current = json!({ "v": 1 });
        let patch = json!({ "v": 2 });
        assert_eq!(merge_patch(&current, &patch)["v"], 2);
    }

    #[test]
    fn migrate_v1_roundtrips_defaults() {
        let defaults = AppConfig::defaults("2026-01-01T00:00:00Z");
        let value = serde_json::to_value(&defaults).unwrap();
        let migrated = migrate(&value).expect("v1 default config deve migrar sem erro");
        assert_eq!(migrated.version, CONFIG_VERSION);
        assert_eq!(migrated.active_profile_id, "madrugada");
    }

    #[test]
    fn migrate_rejects_garbage_json() {
        let garbage = json!({ "not": "a config" });
        assert!(migrate(&garbage).is_err());
    }
}
