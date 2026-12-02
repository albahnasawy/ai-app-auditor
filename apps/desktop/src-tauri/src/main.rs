#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use regex::Regex;
use serde::Serialize;
use std::collections::HashMap;
use std::fs;
use std::path::Path;
use std::time::Instant;
use tauri::Manager;
use walkdir::WalkDir;

#[derive(Serialize)]
struct ProbeResult {
    url: String,
    status: u16,
    elapsed_ms: u128,
    body_len: usize,
    headers: HashMap<String, String>,
    body_snippet: String,
    body_html: String,
}

#[derive(Serialize)]
struct ApiProbeResult {
    url: String,
    method: String,
    status: u16,
    elapsed_ms: u128,
    body: String,
}

#[derive(Serialize)]
struct CodeFinding {
    file: String,
    line: usize,
    rule_id: String,
    rule: String,
    severity: String,
    snippet: String,
}

#[derive(Serialize)]
struct FolderScan {
    root: String,
    files_count: usize,
    files: Vec<String>,
    findings: Vec<CodeFinding>,
    storage_signals: Vec<String>,
}

fn header_map(headers: &reqwest::header::HeaderMap) -> HashMap<String, String> {
    let mut out = HashMap::new();
    for key in [
        "content-security-policy",
        "strict-transport-security",
        "x-frame-options",
        "x-content-type-options",
        "cache-control",
        "server",
    ] {
        if let Some(v) = headers.get(key) {
            if let Ok(s) = v.to_str() {
                out.insert(key.to_string(), s.to_string());
            }
        }
    }
    out
}

#[tauri::command]
async fn probe_url(url: String) -> Result<ProbeResult, String> {
    let start = Instant::now();
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .user_agent("VeriVibe-Desktop/1.0")
        .build()
        .map_err(|e| e.to_string())?;
    let res = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Request failed: {e}"))?;
    let status = res.status().as_u16();
    let headers = header_map(res.headers());
    let body = res.text().await.unwrap_or_default();
    let body_len = body.len();
    let snippet: String = body.chars().take(400).collect();
    let body_html: String = body.chars().take(500_000).collect();
    Ok(ProbeResult {
        url,
        status,
        elapsed_ms: start.elapsed().as_millis(),
        body_len,
        headers,
        body_snippet: snippet,
        body_html,
    })
}

#[tauri::command]
async fn probe_api(url: String, method: String, body: String) -> Result<ApiProbeResult, String> {
    let start = Instant::now();
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .user_agent("VeriVibe-Desktop/1.0")
        .build()
        .map_err(|e| e.to_string())?;
    let req = match method.to_uppercase().as_str() {
        "POST" => client.post(&url).body(body).header("Content-Type", "application/json"),
        "PUT" => client.put(&url).body(body).header("Content-Type", "application/json"),
        "PATCH" => client.patch(&url).body(body).header("Content-Type", "application/json"),
        "DELETE" => client.delete(&url),
        "HEAD" => client.head(&url),
        _ => client.get(&url),
    };
    let res = req.send().await.map_err(|e| format!("Request failed: {e}"))?;
    let status = res.status().as_u16();
    let text = res.text().await.unwrap_or_default();
    let short: String = text.chars().take(600).collect();
    Ok(ApiProbeResult {
        url,
        method: method.to_uppercase(),
        status,
        elapsed_ms: start.elapsed().as_millis(),
        body: short,
    })
}

fn redact_snippet(line: &str, is_secret: bool) -> String {
    let trimmed: String = line.trim().chars().take(120).collect();
    if !is_secret {
        return trimmed;
    }
    let quoted = Regex::new(r#"(["'])[^"']{6,}["']"#).unwrap();
    let masked = quoted.replace_all(&trimmed, r#""[REDACTED]""#);
    let prefixed = Regex::new(r"\b(AKIA[0-9A-Z]{4}|(?:sk|rk)_live_|ghp_|github_pat_|sk-)[0-9A-Za-z_-]+").unwrap();
    prefixed.replace_all(&masked, "[REDACTED_KEY]").to_string()
}

fn secret_rules() -> Vec<(Regex, &'static str, &'static str, &'static str, bool)> {
    vec![
        (
            Regex::new(r"\bAKIA[0-9A-Z]{16}\b").unwrap(),
            "aws",
            "OWASP A02: Exposed AWS Access Key",
            "critical",
            true,
        ),
        (
            Regex::new(r"\b(?:sk|rk)_live_[0-9A-Za-z]{16,}\b").unwrap(),
            "stripe_live",
            "OWASP A02 / Payment: Exposed Stripe Live Key",
            "critical",
            true,
        ),
        (
            Regex::new(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----").unwrap(),
            "private_key",
            "OWASP A02: Embedded Private Key",
            "critical",
            true,
        ),
        (
            Regex::new(r"\b(?:NEXT_PUBLIC_|VITE_|REACT_APP_)[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE_KEY|JWT_SECRET)\b").unwrap(),
            "public_secret_env",
            "OWASP A02 / A05: Client-Exposed Secret Env Var",
            "critical",
            false,
        ),
        (
            Regex::new(r"\bghp_[A-Za-z0-9]{20,}\b").unwrap(),
            "ghp",
            "OWASP A02: Exposed GitHub Token",
            "critical",
            true,
        ),
        (
            Regex::new(r"\bgithub_pat_[A-Za-z0-9_]{20,}\b").unwrap(),
            "gh_pat",
            "OWASP A02: Exposed GitHub Fine-Grained Token",
            "critical",
            true,
        ),
        (
            Regex::new(r"\bsk-[A-Za-z0-9]{16,}\b").unwrap(),
            "openai",
            "OWASP A02: Exposed AI Model Secret Key",
            "critical",
            true,
        ),
        (
            Regex::new(r#"(?i)(api[_-]?key|secret|password)\s*[:=]\s*["'][^"'\n]{8,}["']"#).unwrap(),
            "hardcoded_secret",
            "OWASP A02: Hardcoded Secret in Source",
            "high",
            true,
        ),
        (
            Regex::new(r"\b(?:dangerouslySetInnerHTML|v-html)\b|\.innerHTML\s*=").unwrap(),
            "xss_sink",
            "OWASP A03: Potential XSS HTML Injection Sink",
            "high",
            false,
        ),
        (
            Regex::new(r"\b(?:eval|new\s+Function)\s*\(").unwrap(),
            "code_eval",
            "OWASP A03: Dynamic Code Execution (eval)",
            "high",
            false,
        ),
        (
            Regex::new(r"(?i)rejectUnauthorized\s*:\s*false|verify\s*=\s*False").unwrap(),
            "tls_disabled",
            "OWASP A05: TLS Certificate Verification Disabled",
            "high",
            false,
        ),
        (
            Regex::new(r"(?i)\b(?:USING|WITH\s+CHECK)\s*\(\s*true\s*\)").unwrap(),
            "permissive_rls",
            "OWASP A01: Permissive SQL RLS Policy (true)",
            "high",
            false,
        ),
    ]
}

#[tauri::command]
fn scan_project_folder(root: String) -> Result<FolderScan, String> {
    let root_path = Path::new(&root);
    if !root_path.is_dir() {
        return Err("Path is not an existing directory".to_string());
    }
    let rules = secret_rules();
    let storage_local = Regex::new(r"localStorage|sessionStorage|indexedDB").unwrap();
    let fetch_call = Regex::new(r"fetch\s*\(|axios|XMLHttpRequest").unwrap();
    let supabase_call = Regex::new(r"supabase|createClient").unwrap();

    let mut files: Vec<String> = Vec::new();
    let mut findings: Vec<CodeFinding> = Vec::new();
    let mut storage_signals: Vec<String> = Vec::new();
    let mut saw_local = false;
    let mut saw_fetch = false;
    let mut saw_supabase = false;

    for entry in WalkDir::new(root_path)
        .max_depth(5)
        .into_iter()
        .filter_entry(|e| {
            let name = e.file_name().to_string_lossy();
            !matches!(name.as_ref(), "node_modules" | ".git" | "dist" | "target" | ".next")
        })
        .filter_map(|e| e.ok())
    {
        if !entry.file_type().is_file() {
            continue;
        }
        let path = entry.path();
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
        if !matches!(
            ext,
            "js" | "jsx" | "ts" | "tsx" | "json" | "html" | "css" | "env" | "md" | "py" | "rs" | "sql"
        ) {
            continue;
        }
        let rel = path
            .strip_prefix(root_path)
            .unwrap_or(path)
            .to_string_lossy()
            .to_string();
        files.push(rel.clone());
        if files.len() > 2000 {
            break;
        }
        let text = match fs::read_to_string(path) {
            Ok(t) => t,
            Err(_) => continue,
        };
        if text.len() > 500_000 {
            continue;
        }
        if storage_local.is_match(&text) {
            saw_local = true;
        }
        if fetch_call.is_match(&text) {
            saw_fetch = true;
        }
        if supabase_call.is_match(&text) {
            saw_supabase = true;
        }

        for (re, rule_id, rule, severity, is_secret) in &rules {
            for (i, line) in text.lines().enumerate() {
                if re.is_match(line) {
                    findings.push(CodeFinding {
                        file: rel.clone(),
                        line: i + 1,
                        rule_id: rule_id.to_string(),
                        rule: rule.to_string(),
                        severity: severity.to_string(),
                        snippet: redact_snippet(line, *is_secret),
                    });
                    if findings.len() > 200 {
                        break;
                    }
                }
            }
        }
    }

    if saw_local {
        storage_signals.push("browser_storage".to_string());
    }
    if saw_fetch {
        storage_signals.push("network_fetch".to_string());
    }
    if saw_supabase {
        storage_signals.push("cloud_db".to_string());
    }
    if !saw_fetch && !saw_supabase {
        storage_signals.push("no_server_calls".to_string());
    }

    let count = files.len();
    Ok(FolderScan {
        root,
        files_count: count,
        files,
        findings,
        storage_signals,
    })
}

#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| format!("Failed to read file: {e}"))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            #[cfg(target_os = "windows")]
            if let Some(window) = app.get_webview_window("main") {
                let _ = window_vibrancy::apply_mica(&window, Some(true))
                    .or_else(|_| window_vibrancy::apply_acrylic(&window, Some((10, 15, 30, 210))));
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            probe_url,
            probe_api,
            scan_project_folder,
            read_text_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running VeriVibe desktop");
}
