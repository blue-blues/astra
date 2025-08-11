// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, SystemTray, SystemTrayEvent, SystemTrayMenu, CustomMenuItem};
use tracing::{info, error};
use std::sync::Arc;
use tokio::sync::Mutex;

mod commands;
mod database;
mod security;
mod browser;
mod ai;
mod utils;

use commands::*;
use database::Database;

pub struct AppState {
    pub db: Arc<Mutex<Database>>,
}

fn main() {
    // Initialize tracing
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .init();

    info!("Starting Astra Browser");

    // Create system tray
    let quit = CustomMenuItem::new("quit".to_string(), "Quit");
    let show = CustomMenuItem::new("show".to_string(), "Show");
    let tray_menu = SystemTrayMenu::new()
        .add_item(show)
        .add_native_item(tauri::SystemTrayMenuItem::Separator)
        .add_item(quit);

    let system_tray = SystemTray::new()
        .with_menu(tray_menu)
        .with_tooltip("Astra Browser");

    tauri::Builder::default()
        .system_tray(system_tray)
        .on_system_tray_event(|app, event| match event {
            SystemTrayEvent::LeftClick {
                position: _,
                size: _,
                ..
            } => {
                let window = app.get_window("main").unwrap();
                window.show().unwrap();
                window.set_focus().unwrap();
            }
            SystemTrayEvent::MenuItemClick { id, .. } => match id.as_str() {
                "quit" => {
                    std::process::exit(0);
                }
                "show" => {
                    let window = app.get_window("main").unwrap();
                    window.show().unwrap();
                    window.set_focus().unwrap();
                }
                _ => {}
            },
            _ => {}
        })
        .setup(|app| {
            // Initialize database
            let db = Database::new().expect("Failed to initialize database");
            let app_state = AppState {
                db: Arc::new(Mutex::new(db)),
            };
            
            app.manage(app_state);
            
            info!("Astra Browser initialized successfully");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Tab management
            create_tab,
            close_tab,
            update_tab,
            get_tabs,
            
            // Navigation
            navigate_to,
            go_back,
            go_forward,
            reload_tab,
            
            // Bookmarks
            add_bookmark,
            remove_bookmark,
            get_bookmarks,
            
            // History
            add_history_entry,
            get_history,
            clear_history,
            
            // Settings
            get_settings,
            update_settings,
            
            // AI
            send_ai_message,
            get_ai_conversations,
            
            // Security
            check_url_safety,
            get_security_policies,
            
            // Downloads
            start_download,
            get_downloads,
            
            // Extensions
            install_extension,
            get_extensions,
            toggle_extension,
            
            // Utils
            get_app_version,
            get_system_info,
        ])
        .on_window_event(|event| match event.event() {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                event.window().hide().unwrap();
                api.prevent_close();
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}