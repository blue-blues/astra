use sqlx::{SqlitePool, Row};
use anyhow::Result;
use std::path::PathBuf;
use dirs::data_dir;
use tokio::fs;

pub struct Database {
    pool: SqlitePool,
}

impl Database {
    pub async fn new() -> Result<Self> {
        let data_dir = data_dir()
            .ok_or_else(|| anyhow::anyhow!("Could not find data directory"))?
            .join("astra-browser");

        // Create data directory if it doesn't exist
        fs::create_dir_all(&data_dir).await?;

        let db_path = data_dir.join("astra.db");
        let database_url = format!("sqlite:{}", db_path.display());

        let pool = SqlitePool::connect(&database_url).await?;

        let db = Database { pool };
        db.initialize_schema().await?;

        Ok(db)
    }

    async fn initialize_schema(&self) -> Result<()> {
        // Create tables
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS tabs (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                title TEXT NOT NULL,
                favicon TEXT,
                is_loading BOOLEAN NOT NULL DEFAULT FALSE,
                is_active BOOLEAN NOT NULL DEFAULT FALSE,
                can_go_back BOOLEAN NOT NULL DEFAULT FALSE,
                can_go_forward BOOLEAN NOT NULL DEFAULT FALSE,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS bookmarks (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                url TEXT NOT NULL,
                favicon TEXT,
                tags TEXT, -- JSON array
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS history (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                title TEXT NOT NULL,
                visit_count INTEGER NOT NULL DEFAULT 1,
                last_visited DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                favicon TEXT
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS ai_conversations (
                id TEXT PRIMARY KEY,
                tab_id TEXT,
                title TEXT,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS ai_messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL, -- 'user', 'assistant', 'system'
                content TEXT NOT NULL,
                metadata TEXT, -- JSON
                timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id) REFERENCES ai_conversations (id)
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS downloads (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                filename TEXT NOT NULL,
                filepath TEXT NOT NULL,
                size INTEGER NOT NULL DEFAULT 0,
                progress REAL NOT NULL DEFAULT 0.0,
                status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'downloading', 'completed', 'failed', 'cancelled'
                start_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                end_time DATETIME
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS extensions (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                version TEXT NOT NULL,
                description TEXT,
                permissions TEXT, -- JSON array
                is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                manifest TEXT NOT NULL, -- JSON
                installed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS security_policies (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                rules TEXT NOT NULL, -- JSON array
                is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        // Create indexes for better performance
        sqlx::query("CREATE INDEX IF NOT EXISTS idx_history_url ON history(url)")
            .execute(&self.pool)
            .await?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_history_last_visited ON history(last_visited)")
            .execute(&self.pool)
            .await?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_bookmarks_url ON bookmarks(url)")
            .execute(&self.pool)
            .await?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON ai_messages(conversation_id)")
            .execute(&self.pool)
            .await?;

        // Insert default settings if they don't exist
        self.insert_default_settings().await?;

        Ok(())
    }

    async fn insert_default_settings(&self) -> Result<()> {
        let default_settings = vec![
            ("theme", "system"),
            ("language", "en"),
            ("default_search_engine", "google"),
            ("ai_assistant_enabled", "true"),
            ("privacy_mode", "balanced"),
            ("auto_updates", "true"),
            ("telemetry_enabled", "false"),
        ];

        for (key, value) in default_settings {
            sqlx::query(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
            )
            .bind(key)
            .bind(value)
            .execute(&self.pool)
            .await?;
        }

        Ok(())
    }

    pub async fn get_setting(&self, key: &str) -> Result<Option<String>> {
        let row = sqlx::query("SELECT value FROM settings WHERE key = ?")
            .bind(key)
            .fetch_optional(&self.pool)
            .await?;

        Ok(row.map(|r| r.get("value")))
    }

    pub async fn set_setting(&self, key: &str, value: &str) -> Result<()> {
        sqlx::query(
            "INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)"
        )
        .bind(key)
        .bind(value)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn add_history_entry(&self, url: &str, title: &str) -> Result<()> {
        // Check if URL already exists
        let existing = sqlx::query("SELECT id, visit_count FROM history WHERE url = ?")
            .bind(url)
            .fetch_optional(&self.pool)
            .await?;

        if let Some(row) = existing {
            // Update existing entry
            let visit_count: i32 = row.get("visit_count");
            sqlx::query(
                "UPDATE history SET title = ?, visit_count = ?, last_visited = CURRENT_TIMESTAMP WHERE url = ?"
            )
            .bind(title)
            .bind(visit_count + 1)
            .bind(url)
            .execute(&self.pool)
            .await?;
        } else {
            // Insert new entry
            let id = uuid::Uuid::new_v4().to_string();
            sqlx::query(
                "INSERT INTO history (id, url, title, visit_count, last_visited) VALUES (?, ?, ?, 1, CURRENT_TIMESTAMP)"
            )
            .bind(id)
            .bind(url)
            .bind(title)
            .execute(&self.pool)
            .await?;
        }

        Ok(())
    }

    pub async fn clear_history(&self) -> Result<()> {
        sqlx::query("DELETE FROM history")
            .execute(&self.pool)
            .await?;

        Ok(())
    }

    pub async fn add_bookmark(&self, title: &str, url: &str, tags: &[String]) -> Result<String> {
        let id = uuid::Uuid::new_v4().to_string();
        let tags_json = serde_json::to_string(tags)?;

        sqlx::query(
            "INSERT INTO bookmarks (id, title, url, tags, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)"
        )
        .bind(&id)
        .bind(title)
        .bind(url)
        .bind(tags_json)
        .execute(&self.pool)
        .await?;

        Ok(id)
    }

    pub async fn remove_bookmark(&self, bookmark_id: &str) -> Result<()> {
        sqlx::query("DELETE FROM bookmarks WHERE id = ?")
            .bind(bookmark_id)
            .execute(&self.pool)
            .await?;

        Ok(())
    }

    pub fn pool(&self) -> &SqlitePool {
        &self.pool
    }
}