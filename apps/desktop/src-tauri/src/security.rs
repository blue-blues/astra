use anyhow::Result;
use serde::{Deserialize, Serialize};
use url::Url;

#[derive(Debug, Serialize, Deserialize)]
pub struct SecurityPolicy {
    pub id: String,
    pub name: String,
    pub rules: Vec<SecurityRule>,
    pub is_enabled: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SecurityRule {
    pub id: String,
    pub rule_type: SecurityRuleType,
    pub pattern: String,
    pub description: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub enum SecurityRuleType {
    Block,
    Allow,
    Warn,
}

pub struct SecurityManager {
    policies: Vec<SecurityPolicy>,
}

impl SecurityManager {
    pub fn new() -> Self {
        Self {
            policies: Self::default_policies(),
        }
    }

    fn default_policies() -> Vec<SecurityPolicy> {
        vec![
            SecurityPolicy {
                id: "malware-protection".to_string(),
                name: "Malware Protection".to_string(),
                rules: vec![
                    SecurityRule {
                        id: "block-malware-domains".to_string(),
                        rule_type: SecurityRuleType::Block,
                        pattern: "*.malware.example".to_string(),
                        description: "Block known malware domains".to_string(),
                    },
                ],
                is_enabled: true,
            },
            SecurityPolicy {
                id: "privacy-protection".to_string(),
                name: "Privacy Protection".to_string(),
                rules: vec![
                    SecurityRule {
                        id: "block-trackers".to_string(),
                        rule_type: SecurityRuleType::Block,
                        pattern: "*.tracker.example".to_string(),
                        description: "Block tracking scripts".to_string(),
                    },
                ],
                is_enabled: true,
            },
        ]
    }

    pub async fn check_url_safety(&self, url: &str) -> Result<bool> {
        let parsed_url = Url::parse(url)?;
        
        // Check against security policies
        for policy in &self.policies {
            if !policy.is_enabled {
                continue;
            }

            for rule in &policy.rules {
                if self.matches_pattern(&parsed_url, &rule.pattern) {
                    match rule.rule_type {
                        SecurityRuleType::Block => return Ok(false),
                        SecurityRuleType::Allow => return Ok(true),
                        SecurityRuleType::Warn => {
                            // Log warning but allow
                            tracing::warn!("Security warning for URL {}: {}", url, rule.description);
                        }
                    }
                }
            }
        }

        // Default to safe if no rules match
        Ok(true)
    }

    fn matches_pattern(&self, url: &Url, pattern: &str) -> bool {
        // Simple pattern matching - in a real implementation, this would be more sophisticated
        let host = url.host_str().unwrap_or("");
        
        if pattern.starts_with("*.") {
            let domain = &pattern[2..];
            host.ends_with(domain)
        } else {
            host == pattern
        }
    }

    pub fn get_policies(&self) -> &[SecurityPolicy] {
        &self.policies
    }

    pub fn add_policy(&mut self, policy: SecurityPolicy) {
        self.policies.push(policy);
    }

    pub fn remove_policy(&mut self, policy_id: &str) {
        self.policies.retain(|p| p.id != policy_id);
    }

    pub fn toggle_policy(&mut self, policy_id: &str, enabled: bool) {
        if let Some(policy) = self.policies.iter_mut().find(|p| p.id == policy_id) {
            policy.is_enabled = enabled;
        }
    }
}

impl Default for SecurityManager {
    fn default() -> Self {
        Self::new()
    }
}