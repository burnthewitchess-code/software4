// Velora - backend (Rust).
// IMPORTANTE: nesta versão nenhum comando é enviado ao mouse. A detecção apenas
// LISTA dispositivos HID já conectados (somente leitura).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
};
use tauri::{AppHandle, Manager};

// Wallpapers incluídos no próprio executável; são copiados na primeira execução.
const BUILTIN: [(&str, &[u8]); 4] = [
    ("Abismo.jpg", include_bytes!("../wallpapers/Abismo.jpg")),
    ("Violeta.jpg", include_bytes!("../wallpapers/Violeta.jpg")),
    ("Brasa.jpg", include_bytes!("../wallpapers/Brasa.jpg")),
    ("Grafite.jpg", include_bytes!("../wallpapers/Grafite.jpg")),
];
// Formatos que o Windows aceita como plano de fundo.
const EXTS: [&str; 4] = ["jpg", "jpeg", "png", "bmp"];
// ID de fabricante usado pela Attack Shark (informação de projetos da comunidade).
const VENDOR_ID: u16 = 0x1d57;

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let d = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    Ok(d)
}

fn wp_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let d = data_dir(app)?.join("wallpapers");
    fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    Ok(d)
}

fn is_image(p: &Path) -> bool {
    let ext = p.extension().and_then(|x| x.to_str()).unwrap_or("").to_lowercase();
    EXTS.contains(&ext.as_str())
}

/// Garante que o caminho recebido está dentro da pasta de wallpapers do app.
fn check_inside(app: &AppHandle, path: &str) -> Result<(), String> {
    let dir = wp_dir(app)?.canonicalize().map_err(|e| e.to_string())?;
    let p = PathBuf::from(path).canonicalize().map_err(|e| e.to_string())?;
    if p.starts_with(&dir) {
        Ok(())
    } else {
        Err("Arquivo fora da pasta de wallpapers.".into())
    }
}

// ---------- Mouse (somente leitura) ----------

#[derive(Serialize)]
struct MouseInfo {
    product: String,
    vendor_id: u16,
    product_id: u16,
    connection: String,
}

#[tauri::command]
fn detect_mouse() -> Result<Vec<MouseInfo>, String> {
    let api = hidapi::HidApi::new().map_err(|e| e.to_string())?;
    let mut out: Vec<MouseInfo> = Vec::new();
    for d in api.device_list() {
        if d.vendor_id() != VENDOR_ID || out.iter().any(|m| m.product_id == d.product_id()) {
            continue;
        }
        let connection = match d.product_id() {
            0xfa55 => "Cabo USB",
            0xfa60 => "Dongle 2.4 GHz",
            _ => "Não identificada",
        };
        out.push(MouseInfo {
            product: d.product_string().unwrap_or("Attack Shark").to_string(),
            vendor_id: d.vendor_id(),
            product_id: d.product_id(),
            connection: connection.to_string(),
        });
    }
    Ok(out)
}

// ---------- Wallpapers ----------

#[derive(Serialize)]
struct Wp {
    name: String,
    path: String,
    builtin: bool,
}

#[tauri::command]
fn list_wallpapers(app: AppHandle) -> Result<Vec<Wp>, String> {
    let dir = wp_dir(&app)?;
    for (name, bytes) in BUILTIN.iter() {
        let p = dir.join(name);
        if !p.exists() {
            fs::write(&p, bytes).map_err(|e| e.to_string())?;
        }
    }
    let mut list = Vec::new();
    for entry in fs::read_dir(&dir).map_err(|e| e.to_string())?.flatten() {
        let p = entry.path();
        if !is_image(&p) {
            continue;
        }
        let name = p.file_name().unwrap().to_string_lossy().to_string();
        let builtin = BUILTIN.iter().any(|(n, _)| *n == name);
        list.push(Wp { name, path: p.to_string_lossy().to_string(), builtin });
    }
    list.sort_by(|a, b| b.builtin.cmp(&a.builtin).then(a.name.cmp(&b.name)));
    Ok(list)
}

#[tauri::command]
fn add_wallpaper(app: AppHandle, name: String, data: String) -> Result<(), String> {
    use base64::{engine::general_purpose::STANDARD, Engine};
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    let safe = Path::new(&name)
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or("Nome de arquivo inválido.")?
        .to_string();
    if !is_image(Path::new(&safe)) {
        return Err("Formato não suportado. Use JPG, PNG ou BMP.".into());
    }
    fs::write(wp_dir(&app)?.join(safe), bytes).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_wallpaper(app: AppHandle, path: String) -> Result<(), String> {
    check_inside(&app, &path)?;
    let name = Path::new(&path).file_name().and_then(|n| n.to_str()).unwrap_or("");
    if BUILTIN.iter().any(|(n, _)| *n == name) {
        return Err("Wallpapers incluídos no app não podem ser excluídos.".into());
    }
    fs::remove_file(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn set_wallpaper(app: AppHandle, path: String) -> Result<(), String> {
    check_inside(&app, &path)?;
    wallpaper::set_from_path(&path).map_err(|e| e.to_string())
}

// ---------- Perfis e configurações (arquivos JSON na pasta de dados do app) ----------

fn json_path(app: &AppHandle, file: &str) -> Result<PathBuf, String> {
    if file != "profiles.json" && file != "settings.json" {
        return Err("Arquivo inválido.".into());
    }
    Ok(data_dir(app)?.join(file))
}

#[tauri::command]
fn read_json(app: AppHandle, file: String) -> Result<serde_json::Value, String> {
    let p = json_path(&app, &file)?;
    Ok(fs::read_to_string(p)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or(serde_json::Value::Null))
}

#[tauri::command]
fn write_json(app: AppHandle, file: String, value: serde_json::Value) -> Result<(), String> {
    let p = json_path(&app, &file)?;
    let text = serde_json::to_string_pretty(&value).map_err(|e| e.to_string())?;
    fs::write(p, text).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            detect_mouse,
            list_wallpapers,
            add_wallpaper,
            delete_wallpaper,
            set_wallpaper,
            read_json,
            write_json
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Velora");
}
