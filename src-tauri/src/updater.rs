//! Atualização pelo GitHub Releases, sem chaves nem manifesto.
//!
//! Consulta `releases/latest`, compara com a versão compilada e, quando há algo
//! novo, baixa o instalador oficial do próprio release emitindo progresso. É a
//! rota mais simples que funciona com o `tauri-action` que o repositório já usa:
//! o plugin oficial de update exigiria par de chaves `minisign`, segredo no CI e
//! um `latest.json` publicado a cada build.

use std::io::Write as _;
use std::path::PathBuf;

use serde::Serialize;
use tauri::{AppHandle, Emitter};

const REPO: &str = "jhonatacbarros/falabaixo";
const USER_AGENT: &str = concat!("FalaBaixo/", env!("CARGO_PKG_VERSION"));
const RELEASE_PAGE: &str = "https://github.com/jhonatacbarros/falabaixo/releases/latest";

#[derive(Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub notes: String,
    pub release_url: String,
    /// `None` quando o release não traz instalador para esta plataforma; nesse
    /// caso a UI só oferece abrir a página do release.
    pub asset_url: Option<String>,
    pub asset_name: Option<String>,
    pub asset_size: u64,
    /// Em macOS/Linux o download entrega um `.dmg`/`.AppImage` que o usuário
    /// instala manualmente; só no Windows o instalador roda sozinho.
    pub can_auto_install: bool,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct DownloadProgress {
    downloaded: u64,
    total: u64,
    percent: u8,
}

/// Compara `a.b.c` numericamente. Comparar como texto erraria em "0.10.0" vs
/// "0.9.0"; sufixos de pré-lançamento são ignorados de propósito.
fn is_newer(latest: &str, current: &str) -> bool {
    fn parts(v: &str) -> Vec<u32> {
        v.trim()
            .trim_start_matches(['v', 'V'])
            .split('-')
            .next()
            .unwrap_or("")
            .split('.')
            .map(|p| p.parse::<u32>().unwrap_or(0))
            .collect()
    }
    let (l, c) = (parts(latest), parts(current));
    for i in 0..l.len().max(c.len()) {
        let (lv, cv) = (
            l.get(i).copied().unwrap_or(0),
            c.get(i).copied().unwrap_or(0),
        );
        if lv != cv {
            return lv > cv;
        }
    }
    false
}

/// Extensão do instalador que interessa nesta plataforma, em ordem de
/// preferência (no Windows o NSIS `-setup.exe` instala sem elevação extra).
fn asset_extensions() -> &'static [&'static str] {
    if cfg!(target_os = "windows") {
        &[".exe", ".msi"]
    } else if cfg!(target_os = "macos") {
        &[".dmg"]
    } else {
        &[".AppImage", ".deb"]
    }
}

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .user_agent(USER_AGENT)
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .map_err(|e| format!("falha ao criar cliente HTTP: {e}"))
}

#[tauri::command]
pub async fn check_for_update() -> Result<UpdateInfo, String> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let url = format!("https://api.github.com/repos/{REPO}/releases/latest");

    let response = client()?
        .get(&url)
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| format!("não foi possível falar com o GitHub: {e}"))?;

    if !response.status().is_success() {
        return Err(format!(
            "o GitHub respondeu {} ao consultar a última versão",
            response.status()
        ));
    }

    let body: serde_json::Value = response
        .json()
        .await
        .map_err(|e| format!("resposta inesperada do GitHub: {e}"))?;

    let latest = body["tag_name"].as_str().unwrap_or_default().to_string();
    let notes = body["body"].as_str().unwrap_or_default().to_string();
    let release_url = body["html_url"]
        .as_str()
        .unwrap_or(RELEASE_PAGE)
        .to_string();

    let mut asset_url = None;
    let mut asset_name = None;
    let mut asset_size = 0u64;
    if let Some(assets) = body["assets"].as_array() {
        'outer: for ext in asset_extensions() {
            for asset in assets {
                let name = asset["name"].as_str().unwrap_or_default();
                if name.to_lowercase().ends_with(&ext.to_lowercase()) {
                    asset_url = asset["browser_download_url"].as_str().map(String::from);
                    asset_name = Some(name.to_string());
                    asset_size = asset["size"].as_u64().unwrap_or(0);
                    break 'outer;
                }
            }
        }
    }

    Ok(UpdateInfo {
        has_update: is_newer(&latest, &current),
        latest_version: latest.trim_start_matches(['v', 'V']).to_string(),
        current_version: current,
        notes,
        release_url,
        can_auto_install: cfg!(target_os = "windows") && asset_url.is_some(),
        asset_url,
        asset_name,
        asset_size,
    })
}

/// Baixa o instalador emitindo `update://progress` e devolve o caminho local.
#[tauri::command]
pub async fn download_update(
    app: AppHandle,
    url: String,
    file_name: String,
) -> Result<String, String> {
    if !url.starts_with("https://github.com/")
        && !url.starts_with("https://objects.githubusercontent.com/")
    {
        return Err("origem do download não confiável".into());
    }

    let mut response = client()?
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("falha ao baixar a atualização: {e}"))?;

    if !response.status().is_success() {
        return Err(format!("o download retornou {}", response.status()));
    }

    let total = response.content_length().unwrap_or(0);
    let safe_name = std::path::Path::new(&file_name)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("falabaixo-update")
        .to_string();
    let target: PathBuf = std::env::temp_dir().join(safe_name);

    let mut file = std::fs::File::create(&target)
        .map_err(|e| format!("não consegui criar o arquivo temporário: {e}"))?;
    let mut downloaded: u64 = 0;
    let mut last_percent = u8::MAX;

    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|e| format!("o download foi interrompido: {e}"))?
    {
        file.write_all(&chunk)
            .map_err(|e| format!("falha ao gravar o instalador: {e}"))?;
        downloaded += chunk.len() as u64;

        // Só emite quando o inteiro muda: a 20 Hz de chunks isso viraria
        // centenas de eventos por segundo para a mesma barra de progresso.
        let percent = if total > 0 {
            ((downloaded as f64 / total as f64) * 100.0).round() as u8
        } else {
            0
        };
        if percent != last_percent {
            last_percent = percent;
            let _ = app.emit(
                "update://progress",
                DownloadProgress {
                    downloaded,
                    total,
                    percent,
                },
            );
        }
    }

    file.flush()
        .map_err(|e| format!("falha ao finalizar o download: {e}"))?;

    Ok(target.to_string_lossy().to_string())
}

/// Executa o instalador baixado e encerra o app — no Windows o arquivo em uso
/// não pode ser substituído, então sair faz parte da instalação.
#[tauri::command]
pub fn install_update(app: AppHandle, path: String) -> Result<(), String> {
    let installer = PathBuf::from(&path);
    if !installer.exists() {
        return Err("o instalador baixado não foi encontrado".into());
    }

    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        let is_msi = installer
            .extension()
            .map(|e| e.eq_ignore_ascii_case("msi"))
            .unwrap_or(false);
        let spawned = if is_msi {
            Command::new("msiexec").args(["/i", &path]).spawn()
        } else {
            Command::new(&installer).spawn()
        };
        spawned.map_err(|e| format!("não consegui abrir o instalador: {e}"))?;

        let app2 = app.clone();
        std::thread::spawn(move || {
            // Dá tempo do instalador subir antes de liberar o executável atual.
            std::thread::sleep(std::time::Duration::from_secs(1));
            app2.exit(0);
        });
        return Ok(());
    }

    // macOS (.dmg) e Linux (.AppImage/.deb) não têm instalação silenciosa
    // confiável: abre o arquivo baixado e deixa o usuário concluir.
    #[cfg(not(target_os = "windows"))]
    {
        use tauri_plugin_opener::OpenerExt;
        app.opener()
            .open_path(path, None::<&str>)
            .map_err(|e| format!("não consegui abrir o instalador: {e}"))?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::is_newer;

    #[test]
    fn compara_versoes_numericamente() {
        assert!(is_newer("v0.1.2", "0.1.1"));
        assert!(is_newer("0.10.0", "0.9.0"), "0.10 é maior que 0.9");
        assert!(is_newer("1.0.0", "0.99.99"));
        assert!(!is_newer("v0.1.1", "0.1.1"));
        assert!(!is_newer("0.1.0", "0.1.1"));
        assert!(!is_newer("lixo", "0.1.1"));
    }

    #[test]
    fn ignora_sufixo_de_pre_lancamento() {
        assert!(is_newer("v0.2.0-beta.1", "0.1.9"));
        assert!(!is_newer("v0.1.1-rc1", "0.1.1"));
    }
}
