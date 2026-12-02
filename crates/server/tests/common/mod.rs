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
    spawn_with(true).await
}

/// Like [`spawn`], choosing whether the development sign-in is enabled.
pub async fn spawn_with(dev_login: bool) -> TestApp {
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
        github: None,
        dev_login,
        secure_cookies: false,
    };
    let pool = db::connect(&config.database_path()).await.unwrap();
    let state = AppState::new(pool, config);
    let server = visitor(&state);
    TestApp {
        server,
        state,
        data,
        web,
    }
}

/// A browser of its own: a test server over the same state that keeps its
/// own cookies, so it is a different anonymous owner.
pub fn visitor(state: &AppState) -> TestServer {
    TestServer::builder()
        .save_cookies()
        .build(app(state.clone()))
}

/// Reads a fixture shared with the font-meta crate.
pub fn fixture(name: &str) -> Vec<u8> {
    let path = format!(
        "{}/../font-meta/tests/fixtures/{name}",
        env!("CARGO_MANIFEST_DIR")
    );
    std::fs::read(&path).unwrap_or_else(|error| panic!("{path}: {error}"))
}

/// Signs a visitor in through the development provider, following the
/// redirects by hand, and returns the final response.
pub async fn sign_in(server: &TestServer) -> axum_test::TestResponse {
    let login = server.get("/auth/github/login").await;
    login.assert_status_see_other();
    let callback = login.header("location");
    server.get(callback.to_str().unwrap()).await
}

/// Signs a visitor in through the development provider as `login`.
pub async fn sign_in_as(server: &TestServer, login: &str) -> axum_test::TestResponse {
    let login_response = server.get("/auth/github/login").await;
    let location = login_response.header("location");
    let callback = location
        .to_str()
        .unwrap()
        .replace("code=fake:dev", &format!("code=fake:{login}"));
    server.get(&callback).await
}
