//! Shared test setup: a server over a temporary data directory and web build.
#![allow(dead_code, clippy::unwrap_used, clippy::expect_used, missing_docs)]

use std::path::PathBuf;

use axum_test::TestServer;
use server::{AppState, Config, app, db};
use tempfile::TempDir;

/// A running test server and the temporary directories it uses.
pub struct TestApp {
    pub server: TestServer,
    pub state: AppState,
    pub data: TempDir,
    pub web: TempDir,
}

/// Builds the app over fresh temporary directories, with a fake web build.
pub async fn spawn() -> TestApp {
    let data = tempfile::tempdir().unwrap();
    let web = tempfile::tempdir().unwrap();
    std::fs::write(
        web.path().join("index.html"),
        "<!doctype html><title>Fontarium</title>",
    )
    .unwrap();
    std::fs::create_dir(web.path().join("assets")).unwrap();
    std::fs::write(web.path().join("assets/app-1234.js"), "console.log('app')").unwrap();

    let config = Config {
        address: "127.0.0.1:0".parse().unwrap(),
        data_dir: data.path().to_path_buf(),
        web_dir: PathBuf::from(web.path()),
    };
    let pool = db::connect(&config.database_path()).await.unwrap();
    let state = AppState::new(pool, config);
    let server = TestServer::new(app(state.clone()));
    TestApp {
        server,
        state,
        data,
        web,
    }
}
