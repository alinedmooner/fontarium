//! Behaviour of the HTTP app: health, errors, SPA serving and the database.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

mod common;

use serde_json::{Value, json};

#[tokio::test]
async fn reports_health_with_the_version() {
    let app = common::spawn().await;
    let response = app.server.get("/api/health").await;
    response.assert_status_ok();
    response.assert_json(&json!({ "status": "ok", "version": env!("CARGO_PKG_VERSION") }));
}

#[tokio::test]
async fn unknown_api_routes_are_json_404s() {
    let app = common::spawn().await;
    let response = app.server.get("/api/nothing-here").await;
    response.assert_status_not_found();
    let body: Value = response.json();
    assert_eq!(body["error"]["code"], "not-found");
}

#[tokio::test]
async fn serves_the_web_app_at_the_root() {
    let app = common::spawn().await;
    let response = app.server.get("/").await;
    response.assert_status_ok();
    assert!(response.text().contains("<title>Fontarium</title>"));
}

#[tokio::test]
async fn client_routes_fall_back_to_the_web_app() {
    let app = common::spawn().await;
    for path in ["/compare", "/fonts/abc", "/pairings?heading=x"] {
        let response = app.server.get(path).await;
        response.assert_status_ok();
        assert!(
            response.text().contains("<title>Fontarium</title>"),
            "{path}"
        );
    }
}

#[tokio::test]
async fn hashed_assets_are_cached_forever() {
    let app = common::spawn().await;
    let response = app.server.get("/assets/app-1234.js").await;
    response.assert_status_ok();
    assert_eq!(
        response.header("cache-control"),
        "public, max-age=31536000, immutable"
    );
}

#[tokio::test]
async fn the_app_shell_is_never_cached() {
    let app = common::spawn().await;
    let response = app.server.get("/").await;
    assert_eq!(response.header("cache-control"), "no-cache");
}

#[tokio::test]
async fn every_response_forbids_content_sniffing() {
    let app = common::spawn().await;
    for path in [
        "/",
        "/api/health",
        "/api/nothing-here",
        "/assets/app-1234.js",
    ] {
        let response = app.server.get(path).await;
        assert_eq!(
            response.header("x-content-type-options"),
            "nosniff",
            "{path}"
        );
    }
}

#[tokio::test]
async fn migrations_create_the_schema() {
    let app = common::spawn().await;
    let tables: Vec<(String,)> =
        sqlx::query_as("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
            .fetch_all(app.state.db())
            .await
            .unwrap();
    let names: Vec<_> = tables.into_iter().map(|(name,)| name).collect();
    assert!(names.contains(&"font_files".to_owned()), "{names:?}");
    assert!(names.contains(&"fonts".to_owned()), "{names:?}");
}

#[tokio::test]
async fn the_database_runs_in_wal_mode() {
    let app = common::spawn().await;
    let (mode,): (String,) = sqlx::query_as("PRAGMA journal_mode")
        .fetch_one(app.state.db())
        .await
        .unwrap();
    assert_eq!(mode, "wal");
    assert!(app.data.path().join("fontarium.db").exists());
}
