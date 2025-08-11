use anyhow::Result;
use serde::{Deserialize, Serialize};
use reqwest::Client;
use std::collections::HashMap;
use uuid::Uuid;
use chrono::{DateTime, Utc};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AIMessage {
    pub id: String,
    pub role: String, // "user", "assistant", "system"
    pub content: String,
    pub timestamp: DateTime<Utc>,
    pub metadata: Option<serde_json::Value>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AIConversation {
    pub id: String,
    pub tab_id: Option<String>,
    pub title: String,
    pub messages: Vec<AIMessage>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AIProvider {
    pub name: String,
    pub api_key: Option<String>,
    pub base_url: String,
    pub model: String,
    pub is_enabled: bool,
}

pub struct AIManager {
    client: Client,
    providers: HashMap<String, AIProvider>,
    conversations: HashMap<String, AIConversation>,
}

impl AIManager {
    pub fn new() -> Self {
        let client = Client::new();
        let mut providers = HashMap::new();

        // Add default providers
        providers.insert("openai".to_string(), AIProvider {
            name: "OpenAI".to_string(),
            api_key: None,
            base_url: "https://api.openai.com/v1".to_string(),
            model: "gpt-3.5-turbo".to_string(),
            is_enabled: false,
        });

        providers.insert("anthropic".to_string(), AIProvider {
            name: "Anthropic".to_string(),
            api_key: None,
            base_url: "https://api.anthropic.com/v1".to_string(),
            model: "claude-3-sonnet-20240229".to_string(),
            is_enabled: false,
        });

        providers.insert("local".to_string(), AIProvider {
            name: "Local AI".to_string(),
            api_key: None,
            base_url: "http://localhost:11434".to_string(),
            model: "llama2".to_string(),
            is_enabled: true,
        });

        Self {
            client,
            providers,
            conversations: HashMap::new(),
        }
    }

    pub async fn send_message(
        &mut self,
        message: &str,
        conversation_id: Option<String>,
        provider: Option<String>,
    ) -> Result<AIMessage> {
        let provider_name = provider.unwrap_or_else(|| "local".to_string());
        let provider = self.providers.get(&provider_name)
            .ok_or_else(|| anyhow::anyhow!("Provider not found"))?;

        if !provider.is_enabled {
            return Err(anyhow::anyhow!("Provider is not enabled"));
        }

        // Create or get conversation
        let conv_id = conversation_id.unwrap_or_else(|| Uuid::new_v4().to_string());
        let conversation = self.conversations.entry(conv_id.clone())
            .or_insert_with(|| AIConversation {
                id: conv_id.clone(),
                tab_id: None,
                title: "New Conversation".to_string(),
                messages: Vec::new(),
                created_at: Utc::now(),
                updated_at: Utc::now(),
            });

        // Add user message
        let user_message = AIMessage {
            id: Uuid::new_v4().to_string(),
            role: "user".to_string(),
            content: message.to_string(),
            timestamp: Utc::now(),
            metadata: None,
        };
        conversation.messages.push(user_message);

        // Generate AI response
        let ai_response = self.generate_response(provider, &conversation.messages).await?;
        conversation.messages.push(ai_response.clone());
        conversation.updated_at = Utc::now();

        Ok(ai_response)
    }

    async fn generate_response(
        &self,
        provider: &AIProvider,
        messages: &[AIMessage],
    ) -> Result<AIMessage> {
        match provider.name.as_str() {
            "OpenAI" => self.call_openai_api(provider, messages).await,
            "Anthropic" => self.call_anthropic_api(provider, messages).await,
            "Local AI" => self.call_local_api(provider, messages).await,
            _ => Err(anyhow::anyhow!("Unsupported provider")),
        }
    }

    async fn call_openai_api(
        &self,
        provider: &AIProvider,
        messages: &[AIMessage],
    ) -> Result<AIMessage> {
        let api_key = provider.api_key.as_ref()
            .ok_or_else(|| anyhow::anyhow!("OpenAI API key not configured"))?;

        let openai_messages: Vec<serde_json::Value> = messages
            .iter()
            .map(|msg| serde_json::json!({
                "role": msg.role,
                "content": msg.content
            }))
            .collect();

        let request_body = serde_json::json!({
            "model": provider.model,
            "messages": openai_messages,
            "max_tokens": 1000,
            "temperature": 0.7
        });

        let response = self.client
            .post(&format!("{}/chat/completions", provider.base_url))
            .header("Authorization", format!("Bearer {}", api_key))
            .header("Content-Type", "application/json")
            .json(&request_body)
            .send()
            .await?;

        let response_json: serde_json::Value = response.json().await?;
        let content = response_json["choices"][0]["message"]["content"]
            .as_str()
            .ok_or_else(|| anyhow::anyhow!("Invalid response format"))?;

        Ok(AIMessage {
            id: Uuid::new_v4().to_string(),
            role: "assistant".to_string(),
            content: content.to_string(),
            timestamp: Utc::now(),
            metadata: Some(serde_json::json!({
                "provider": "openai",
                "model": provider.model
            })),
        })
    }

    async fn call_anthropic_api(
        &self,
        provider: &AIProvider,
        messages: &[AIMessage],
    ) -> Result<AIMessage> {
        let api_key = provider.api_key.as_ref()
            .ok_or_else(|| anyhow::anyhow!("Anthropic API key not configured"))?;

        // Convert messages to Anthropic format
        let anthropic_messages: Vec<serde_json::Value> = messages
            .iter()
            .filter(|msg| msg.role != "system")
            .map(|msg| serde_json::json!({
                "role": msg.role,
                "content": msg.content
            }))
            .collect();

        let request_body = serde_json::json!({
            "model": provider.model,
            "max_tokens": 1000,
            "messages": anthropic_messages
        });

        let response = self.client
            .post(&format!("{}/messages", provider.base_url))
            .header("x-api-key", api_key)
            .header("Content-Type", "application/json")
            .header("anthropic-version", "2023-06-01")
            .json(&request_body)
            .send()
            .await?;

        let response_json: serde_json::Value = response.json().await?;
        let content = response_json["content"][0]["text"]
            .as_str()
            .ok_or_else(|| anyhow::anyhow!("Invalid response format"))?;

        Ok(AIMessage {
            id: Uuid::new_v4().to_string(),
            role: "assistant".to_string(),
            content: content.to_string(),
            timestamp: Utc::now(),
            metadata: Some(serde_json::json!({
                "provider": "anthropic",
                "model": provider.model
            })),
        })
    }

    async fn call_local_api(
        &self,
        provider: &AIProvider,
        messages: &[AIMessage],
    ) -> Result<AIMessage> {
        // For now, return a placeholder response
        // In a real implementation, this would call a local AI model via ONNX Runtime
        Ok(AIMessage {
            id: Uuid::new_v4().to_string(),
            role: "assistant".to_string(),
            content: "This is a placeholder response from the local AI model. In a real implementation, this would be processed by ONNX Runtime with a local language model.".to_string(),
            timestamp: Utc::now(),
            metadata: Some(serde_json::json!({
                "provider": "local",
                "model": provider.model
            })),
        })
    }

    pub fn get_conversation(&self, conversation_id: &str) -> Option<&AIConversation> {
        self.conversations.get(conversation_id)
    }

    pub fn get_all_conversations(&self) -> Vec<&AIConversation> {
        self.conversations.values().collect()
    }

    pub fn delete_conversation(&mut self, conversation_id: &str) -> Result<()> {
        self.conversations.remove(conversation_id)
            .ok_or_else(|| anyhow::anyhow!("Conversation not found"))?;
        Ok(())
    }

    pub fn set_provider_api_key(&mut self, provider_name: &str, api_key: String) -> Result<()> {
        let provider = self.providers.get_mut(provider_name)
            .ok_or_else(|| anyhow::anyhow!("Provider not found"))?;
        
        provider.api_key = Some(api_key);
        Ok(())
    }

    pub fn toggle_provider(&mut self, provider_name: &str, enabled: bool) -> Result<()> {
        let provider = self.providers.get_mut(provider_name)
            .ok_or_else(|| anyhow::anyhow!("Provider not found"))?;
        
        provider.is_enabled = enabled;
        Ok(())
    }

    pub fn get_providers(&self) -> &HashMap<String, AIProvider> {
        &self.providers
    }
}

impl Default for AIManager {
    fn default() -> Self {
        Self::new()
    }
}