use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::fs;
use chrono::{DateTime, Utc};
use url::Url;
use regex::Regex;

#[derive(Debug, Serialize, Deserialize)]
pub struct AppConfig {
    pub theme: String,
    pub language: String,
    pub default_search_engine: String,
    pub privacy_mode: bool,
    pub auto_updates: bool,
    pub telemetry_enabled: bool,
    pub ai_provider: String,
    pub custom_settings: HashMap<String, serde_json::Value>,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            theme: "system".to_string(),
            language: "en".to_string(),
            default_search_engine: "duckduckgo".to_string(),
            privacy_mode: true,
            auto_updates: true,
            telemetry_enabled: false,
            ai_provider: "local".to_string(),
            custom_settings: HashMap::new(),
        }
    }
}

pub struct ConfigManager {
    config_path: PathBuf,
    config: AppConfig,
}

impl ConfigManager {
    pub fn new() -> Result<Self> {
        let config_dir = tauri::api::path::config_dir()
            .ok_or_else(|| anyhow::anyhow!("Could not find config directory"))?
            .join("astra-browser");

        fs::create_dir_all(&config_dir)?;
        let config_path = config_dir.join("config.json");

        let config = if config_path.exists() {
            let config_str = fs::read_to_string(&config_path)?;
            serde_json::from_str(&config_str).unwrap_or_default()
        } else {
            AppConfig::default()
        };

        Ok(Self { config_path, config })
    }

    pub fn get_config(&self) -> &AppConfig {
        &self.config
    }

    pub fn update_config(&mut self, updates: HashMap<String, serde_json::Value>) -> Result<()> {
        for (key, value) in updates {
            match key.as_str() {
                "theme" => {
                    if let Some(theme) = value.as_str() {
                        self.config.theme = theme.to_string();
                    }
                }
                "language" => {
                    if let Some(lang) = value.as_str() {
                        self.config.language = lang.to_string();
                    }
                }
                "default_search_engine" => {
                    if let Some(engine) = value.as_str() {
                        self.config.default_search_engine = engine.to_string();
                    }
                }
                "privacy_mode" => {
                    if let Some(privacy) = value.as_bool() {
                        self.config.privacy_mode = privacy;
                    }
                }
                "auto_updates" => {
                    if let Some(updates) = value.as_bool() {
                        self.config.auto_updates = updates;
                    }
                }
                "telemetry_enabled" => {
                    if let Some(telemetry) = value.as_bool() {
                        self.config.telemetry_enabled = telemetry;
                    }
                }
                "ai_provider" => {
                    if let Some(provider) = value.as_str() {
                        self.config.ai_provider = provider.to_string();
                    }
                }
                _ => {
                    self.config.custom_settings.insert(key, value);
                }
            }
        }

        self.save_config()
    }

    pub fn save_config(&self) -> Result<()> {
        let config_str = serde_json::to_string_pretty(&self.config)?;
        fs::write(&self.config_path, config_str)?;
        Ok(())
    }

    pub fn reset_config(&mut self) -> Result<()> {
        self.config = AppConfig::default();
        self.save_config()
    }
}

pub struct UrlUtils;

impl UrlUtils {
    pub fn is_valid_url(input: &str) -> bool {
        Url::parse(input).is_ok()
    }

    pub fn is_search_query(input: &str) -> bool {
        // Check if input looks like a search query rather than a URL
        !input.contains('.') || 
        input.contains(' ') || 
        (!input.starts_with("http://") && !input.starts_with("https://") && !input.contains("://"))
    }

    pub fn normalize_url(input: &str) -> String {
        let trimmed = input.trim();
        
        if Self::is_search_query(trimmed) {
            return format!("https://duckduckgo.com/?q={}", urlencoding::encode(trimmed));
        }

        if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
            return trimmed.to_string();
        }

        if trimmed.starts_with("localhost") || trimmed.starts_with("127.0.0.1") {
            return format!("http://{}", trimmed);
        }

        format!("https://{}", trimmed)
    }

    pub fn extract_domain(url: &str) -> Option<String> {
        Url::parse(url)
            .ok()?
            .host_str()
            .map(|host| host.to_string())
    }

    pub fn is_secure_url(url: &str) -> bool {
        url.starts_with("https://") || url.starts_with("wss://")
    }

    pub fn sanitize_filename(filename: &str) -> String {
        let invalid_chars = Regex::new(r#"[<>:"/\\|?*]"#).unwrap();
        invalid_chars.replace_all(filename, "_").to_string()
    }
}

pub struct FileUtils;

impl FileUtils {
    pub fn get_app_data_dir() -> Result<PathBuf> {
        tauri::api::path::app_data_dir(&tauri::Config::default())
            .ok_or_else(|| anyhow::anyhow!("Could not find app data directory"))
    }

    pub fn get_downloads_dir() -> Result<PathBuf> {
        tauri::api::path::download_dir()
            .ok_or_else(|| anyhow::anyhow!("Could not find downloads directory"))
    }

    pub fn ensure_dir_exists(path: &PathBuf) -> Result<()> {
        if !path.exists() {
            fs::create_dir_all(path)?;
        }
        Ok(())
    }

    pub fn get_file_size(path: &PathBuf) -> Result<u64> {
        let metadata = fs::metadata(path)?;
        Ok(metadata.len())
    }

    pub fn format_file_size(bytes: u64) -> String {
        const UNITS: &[&str] = &["B", "KB", "MB", "GB", "TB"];
        let mut size = bytes as f64;
        let mut unit_index = 0;

        while size >= 1024.0 && unit_index < UNITS.len() - 1 {
            size /= 1024.0;
            unit_index += 1;
        }

        if unit_index == 0 {
            format!("{} {}", bytes, UNITS[unit_index])
        } else {
            format!("{:.1} {}", size, UNITS[unit_index])
        }
    }
}

pub struct TimeUtils;

impl TimeUtils {
    pub fn format_timestamp(timestamp: DateTime<Utc>) -> String {
        timestamp.format("%Y-%m-%d %H:%M:%S UTC").to_string()
    }

    pub fn format_relative_time(timestamp: DateTime<Utc>) -> String {
        let now = Utc::now();
        let duration = now.signed_duration_since(timestamp);

        if duration.num_seconds() < 60 {
            "Just now".to_string()
        } else if duration.num_minutes() < 60 {
            format!("{} minutes ago", duration.num_minutes())
        } else if duration.num_hours() < 24 {
            format!("{} hours ago", duration.num_hours())
        } else if duration.num_days() < 7 {
            format!("{} days ago", duration.num_days())
        } else if duration.num_weeks() < 4 {
            format!("{} weeks ago", duration.num_weeks())
        } else {
            timestamp.format("%Y-%m-%d").to_string()
        }
    }

    pub fn get_current_timestamp() -> DateTime<Utc> {
        Utc::now()
    }
}

pub struct ValidationUtils;

impl ValidationUtils {
    pub fn is_valid_email(email: &str) -> bool {
        let email_regex = Regex::new(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$").unwrap();
        email_regex.is_match(email)
    }

    pub fn is_valid_port(port: u16) -> bool {
        port > 0 && port <= 65535
    }

    pub fn sanitize_input(input: &str) -> String {
        // Remove potentially dangerous characters
        let dangerous_chars = Regex::new(r#"[<>&"']"#).unwrap();
        dangerous_chars.replace_all(input, "").to_string()
    }

    pub fn validate_json(json_str: &str) -> Result<serde_json::Value> {
        serde_json::from_str(json_str)
            .map_err(|e| anyhow::anyhow!("Invalid JSON: {}", e))
    }
}

pub struct CryptoUtils;

impl CryptoUtils {
    pub fn generate_session_id() -> String {
        uuid::Uuid::new_v4().to_string()
    }

    pub fn hash_string(input: &str) -> String {
        use sha2::{Sha256, Digest};
        let mut hasher = Sha256::new();
        hasher.update(input.as_bytes());
        format!("{:x}", hasher.finalize())
    }

    pub fn generate_random_string(length: usize) -> String {
        use rand::{thread_rng, Rng};
        const CHARSET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZ\
                                abcdefghijklmnopqrstuvwxyz\
                                0123456789";
        let mut rng = thread_rng();
        
        (0..length)
            .map(|_| {
                let idx = rng.gen_range(0..CHARSET.len());
                CHARSET[idx] as char
            })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_url_validation() {
        assert!(UrlUtils::is_valid_url("https://example.com"));
        assert!(UrlUtils::is_valid_url("http://localhost:3000"));
        assert!(!UrlUtils::is_valid_url("not a url"));
    }

    #[test]
    fn test_search_query_detection() {
        assert!(UrlUtils::is_search_query("hello world"));
        assert!(UrlUtils::is_search_query("rust programming"));
        assert!(!UrlUtils::is_search_query("example.com"));
        assert!(!UrlUtils::is_search_query("https://example.com"));
    }

    #[test]
    fn test_url_normalization() {
        assert_eq!(UrlUtils::normalize_url("example.com"), "https://example.com");
        assert_eq!(UrlUtils::normalize_url("localhost:3000"), "http://localhost:3000");
        assert_eq!(UrlUtils::normalize_url("hello world"), "https://duckduckgo.com/?q=hello%20world");
    }

    #[test]
    fn test_file_size_formatting() {
        assert_eq!(FileUtils::format_file_size(1024), "1.0 KB");
        assert_eq!(FileUtils::format_file_size(1048576), "1.0 MB");
        assert_eq!(FileUtils::format_file_size(500), "500 B");
    }

    #[test]
    fn test_email_validation() {
        assert!(ValidationUtils::is_valid_email("test@example.com"));
        assert!(ValidationUtils::is_valid_email("user.name+tag@domain.co.uk"));
        assert!(!ValidationUtils::is_valid_email("invalid.email"));
        assert!(!ValidationUtils::is_valid_email("@domain.com"));
    }

    #[test]
    fn test_input_sanitization() {
        assert_eq!(ValidationUtils::sanitize_input("Hello <script>"), "Hello script");
        assert_eq!(ValidationUtils::sanitize_input("Safe input"), "Safe input");
    }
}