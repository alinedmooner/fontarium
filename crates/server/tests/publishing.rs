//! Publishing fonts, the public gallery and blocked files.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

mod common;

use axum::http::StatusCode;
use axum_test::TestServer;
use axum_test::multipart::{MultipartForm, Part};
use font_pipeline::ContentHash;
use serde_json::{Value, json};

async fn upload(server: &TestServer, name: &str) -> axum_test::TestResponse {
    server
        .post("/api/fonts")
        .multipart(MultipartForm::new().add_part(
            "file",
            Part::bytes(common::fixture(name)).file_name(name.to_owned()),
        ))
        .await
}

async fn signed_in_with_font() -> (common::TestApp, String) {
    let app = common::spawn().await;
    common::sign_in(&app.server).await;
    let font: Value = upload(&app.server, "quicksand-regular.ttf").await.json();
    (app, font["id"].as_str().unwrap().to_owned())
}

#[tokio::test]
async fn publishing_needs_an_account() {
    let app = common::spawn().await;
    let font: Value = upload(&app.server, "quicksand-regular.ttf").await.json();
    let response = app
        .server
        .post(&format!(
            "/api/fonts/{}/publish",
            font["id"].as_str().unwrap()
        ))
        .json(&json!({ "declareRights": false }))
        .await;
    response.assert_status(StatusCode::UNAUTHORIZED);
    assert_eq!(
        response.json::<Value>()["error"]["code"],
        "sign-in-required"
    );
}

#[tokio::test]
async fn a_free_font_is_published_and_listed_without_its_owner() {
    let (app, id) = signed_in_with_font().await;
    let response = app
        .server
        .post(&format!("/api/fonts/{id}/publish"))
        .json(&json!({ "declareRights": false }))
        .await;
    response.assert_status_ok();
    assert_eq!(response.json::<Value>()["visibility"], "public");

    let stranger = common::visitor(&app.state);
    let gallery: Value = stranger.get("/api/public/fonts").await.json();
    let entry = &gallery.as_array().unwrap()[0];
    assert_eq!(entry["family"], "Quicksand");
    assert_eq!(entry["license"], "ofl");
    assert!(entry["woff2Url"].as_str().unwrap().starts_with("/files/"));
    let text = gallery.to_string();
    assert!(!text.contains("owner") && !text.contains("fileName") && !text.contains("download"));
}

#[tokio::test]
async fn making_a_font_private_again_removes_it_from_the_gallery() {
    let (app, id) = signed_in_with_font().await;
    app.server
        .post(&format!("/api/fonts/{id}/publish"))
        .json(&json!({ "declareRights": false }))
        .await;
    let response = app.server.post(&format!("/api/fonts/{id}/unpublish")).await;
    response.assert_status_ok();
    assert_eq!(response.json::<Value>()["visibility"], "private");
    let gallery: Value = app.server.get("/api/public/fonts").await.json();
    assert_eq!(gallery, json!([]));
}

#[tokio::test]
async fn only_the_owner_publishes() {
    let (app, id) = signed_in_with_font().await;
    let stranger = common::visitor(&app.state);
    common::sign_in_as(&stranger, "someone").await;
    stranger
        .post(&format!("/api/fonts/{id}/publish"))
        .json(&json!({ "declareRights": true }))
        .await
        .assert_status_not_found();
}

#[tokio::test]
async fn blocked_files_cannot_be_uploaded_again() {
    let (app, id) = signed_in_with_font().await;
    app.server
        .post(&format!("/api/fonts/{id}/publish"))
        .json(&json!({ "declareRights": false }))
        .await;
    let font: Value = app.server.get(&format!("/api/fonts/{id}")).await.json();
    let hash = ContentHash::parse(font["hash"].as_str().unwrap()).unwrap();
    app.state
        .fonts()
        .block(&hash, "Takedown request")
        .await
        .unwrap();

    let gallery: Value = app.server.get("/api/public/fonts").await.json();
    assert_eq!(gallery, json!([]));
    let mine: Value = app.server.get(&format!("/api/fonts/{id}")).await.json();
    assert_eq!(mine["visibility"], "private");

    let other = common::visitor(&app.state);
    let response = upload(&other, "quicksand-regular.ttf").await;
    response.assert_status(StatusCode::UNAVAILABLE_FOR_LEGAL_REASONS);
    assert_eq!(response.json::<Value>()["error"]["code"], "blocked");

    let response = app
        .server
        .post(&format!("/api/fonts/{id}/publish"))
        .json(&json!({ "declareRights": true }))
        .await;
    response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(response.json::<Value>()["error"]["code"], "blocked");
}
