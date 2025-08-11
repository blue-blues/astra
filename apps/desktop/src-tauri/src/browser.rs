use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct BrowserTab {
    pub id: String,
    pub url: String,
    pub title: String,
    pub favicon: Option<String>,
    pub is_loading: bool,
    pub is_active: bool,
    pub can_go_back: bool,
    pub can_go_forward: bool,
    pub zoom_level: f64,
    pub user_agent: Option<String>,
}

pub struct BrowserEngine {
    tabs: HashMap<String, BrowserTab>,
    active_tab_id: Option<String>,
}

impl BrowserEngine {
    pub fn new() -> Self {
        Self {
            tabs: HashMap::new(),
            active_tab_id: None,
        }
    }

    pub fn create_tab(&mut self, url: Option<String>) -> String {
        let tab_id = Uuid::new_v4().to_string();
        let tab = BrowserTab {
            id: tab_id.clone(),
            url: url.unwrap_or_else(|| "astra://new-tab".to_string()),
            title: "New Tab".to_string(),
            favicon: None,
            is_loading: false,
            is_active: false,
            can_go_back: false,
            can_go_forward: false,
            zoom_level: 1.0,
            user_agent: None,
        };

        self.tabs.insert(tab_id.clone(), tab);
        self.set_active_tab(&tab_id);
        tab_id
    }

    pub fn close_tab(&mut self, tab_id: &str) -> Result<()> {
        if self.tabs.remove(tab_id).is_none() {
            return Err(anyhow::anyhow!("Tab not found"));
        }

        // If this was the active tab, activate another one
        if self.active_tab_id.as_ref() == Some(&tab_id.to_string()) {
            self.active_tab_id = self.tabs.keys().next().cloned();
            if let Some(new_active_id) = &self.active_tab_id {
                if let Some(tab) = self.tabs.get_mut(new_active_id) {
                    tab.is_active = true;
                }
            }
        }

        Ok(())
    }

    pub fn set_active_tab(&mut self, tab_id: &str) {
        // Deactivate all tabs
        for tab in self.tabs.values_mut() {
            tab.is_active = false;
        }

        // Activate the specified tab
        if let Some(tab) = self.tabs.get_mut(tab_id) {
            tab.is_active = true;
            self.active_tab_id = Some(tab_id.to_string());
        }
    }

    pub fn navigate_tab(&mut self, tab_id: &str, url: &str) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        tab.url = url.to_string();
        tab.title = "Loading...".to_string();
        tab.is_loading = true;
        tab.can_go_back = true; // Simplified - in real implementation, this would be managed properly

        Ok(())
    }

    pub fn update_tab_title(&mut self, tab_id: &str, title: &str) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        tab.title = title.to_string();
        Ok(())
    }

    pub fn set_tab_loading(&mut self, tab_id: &str, loading: bool) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        tab.is_loading = loading;
        Ok(())
    }

    pub fn set_tab_favicon(&mut self, tab_id: &str, favicon: Option<String>) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        tab.favicon = favicon;
        Ok(())
    }

    pub fn set_tab_zoom(&mut self, tab_id: &str, zoom_level: f64) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        tab.zoom_level = zoom_level.clamp(0.25, 5.0);
        Ok(())
    }

    pub fn go_back(&mut self, tab_id: &str) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        if !tab.can_go_back {
            return Err(anyhow::anyhow!("Cannot go back"));
        }

        // In a real implementation, this would interact with the browser engine
        tab.is_loading = true;
        Ok(())
    }

    pub fn go_forward(&mut self, tab_id: &str) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        if !tab.can_go_forward {
            return Err(anyhow::anyhow!("Cannot go forward"));
        }

        // In a real implementation, this would interact with the browser engine
        tab.is_loading = true;
        Ok(())
    }

    pub fn reload_tab(&mut self, tab_id: &str) -> Result<()> {
        let tab = self.tabs.get_mut(tab_id)
            .ok_or_else(|| anyhow::anyhow!("Tab not found"))?;

        tab.is_loading = true;
        // In a real implementation, this would reload the page
        Ok(())
    }

    pub fn get_tab(&self, tab_id: &str) -> Option<&BrowserTab> {
        self.tabs.get(tab_id)
    }

    pub fn get_active_tab(&self) -> Option<&BrowserTab> {
        self.active_tab_id.as_ref()
            .and_then(|id| self.tabs.get(id))
    }

    pub fn get_all_tabs(&self) -> Vec<&BrowserTab> {
        self.tabs.values().collect()
    }

    pub fn get_tab_count(&self) -> usize {
        self.tabs.len()
    }
}

impl Default for BrowserEngine {
    fn default() -> Self {
        Self::new()
    }
}

// URL utilities
pub fn is_valid_url(url: &str) -> bool {
    url::Url::parse(url).is_ok()
}

pub fn normalize_url(input: &str) -> String {
    let trimmed = input.trim();
    
    // If it's an Astra protocol URL, return as-is
    if trimmed.starts_with("astra://") {
        return trimmed.to_string();
    }
    
    // If it looks like a search query, don't normalize
    if !trimmed.contains('.') || trimmed.contains(' ') {
        return trimmed.to_string();
    }
    
    // Add https:// if no protocol is present
    if !trimmed.starts_with("http://") && !trimmed.starts_with("https://") {
        format!("https://{}", trimmed)
    } else {
        trimmed.to_string()
    }
}

pub fn extract_domain(url: &str) -> Option<String> {
    url::Url::parse(url)
        .ok()
        .and_then(|u| u.host_str().map(|h| h.to_string()))
}