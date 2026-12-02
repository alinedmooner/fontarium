//! Private share links and downloads.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

mod common;

use axum::http::StatusCode;
use axum_test::TestServer;
use axum_test::multipart::{MultipartForm, Part};
use serde_json::{Value, json};

const QUICKSAND: &str = "766f6d81bc3ddc2201ec59be9b18d917e1f6fbb8600c69b573791bb7d01ac94c";
const CANTARELL: &str = "2b77edbd4fef6bb2683dd25dba4c7ba285ad07d6566291623a4225af789a3aaf";

async fn upload(server: &TestServer, name: &str) -> Value {
    server
        .post("/api/fonts")
        .multipart(MultipartForm::new().add_part(
            "file",
            Part::bytes(common::fixture(name)).file_name(name.to_owned()),
        ))
        .await
        .json()
}

fn pairing() -> Value {
    json!({
        "kind": "pairing",
        "scenario": "hero",
        "text": { "headline": "Hello.", "paragraph": "A paragraph." },
        "fonts": [
            { "role": "heading", "hash": CANTARELL, "variation": "'wght' 700", "features": "normal" },
            { "role": "body", "hash": QUICKSAND, "variation": "normal", "features": "'ss01' 1" }
        ]
    })
}

async fn with_both_fonts() -> common::TestApp {
    let app = common::spawn().await;
    upload(&app.server, "quicksand-regular.ttf").await;
    upload(&app.server, "cantarell-vf.otf").await;
    app
}

#[tokio::test]
async fn creates_a_secret_link_for_a_pairing() {
    let app = with_both_fonts().await;
    let response = app.server.post("/api/shares").json(&pairing()).await;
    response.assert_status(StatusCode::CREATED);
    let share: Value = response.json();
    let slug = share["slug"].as_str().unwrap();
    assert_eq!(slug.len(), 32);
    assert_eq!(share["url"], format!("/p/{slug}"));
}

#[tokio::test]
async fn anyone_with_the_link_can_open_it_without_seeing_the_owner() {
    let app = with_both_fonts().await;
    let share: Value = app.server.post("/api/shares").json(&pairing()).await.json();
    let stranger = common::visitor(&app.state);
    let response = stranger
        .get(&format!("/api/shares/{}", share["slug"].as_str().unwrap()))
        .await;
    response.assert_status_ok();
    let body: Value = response.json();
    assert_eq!(body["kind"], "pairing");
    assert_eq!(body["scenario"], "hero");
    assert_eq!(body["text"]["headline"], "Hello.");
    assert_eq!(body["fonts"][0]["role"], "heading");
    assert_eq!(body["fonts"][0]["family"], "Cantarell");
    assert_eq!(
        body["fonts"][0]["woff2Url"],
        format!("/files/{CANTARELL}.woff2")
    );
    assert_eq!(body["fonts"][0]["variation"], "'wght' 700");
    assert_eq!(body["fonts"][1]["features"], "'ss01' 1");
    let text = body.to_string();
    assert!(!text.contains("owner"));
    assert!(!text.contains("fileName"));
}

#[tokio::test]
async fn unknown_links_are_not_found() {
    let app = common::spawn().await;
    app.server
        .get(&format!("/api/shares/{}", "0".repeat(32)))
        .await
        .assert_status_not_found();
}

#[tokio::test]
async fn only_your_own_fonts_can_be_shared() {
    let app = with_both_fonts().await;
    let stranger = common::visitor(&app.state);
    let response = stranger.post("/api/shares").json(&pairing()).await;
    response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(response.json::<Value>()["error"]["code"], "unknown-font");
}

#[tokio::test]
async fn refuses_settings_that_are_not_plain_css_values() {
    let app = with_both_fonts().await;
    let mut share = pairing();
    share["fonts"][0]["variation"] = json!("'wght' 700; background: url(https://evil)");
    let response = app.server.post("/api/shares").json(&share).await;
    response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(response.json::<Value>()["error"]["code"], "invalid-share");
}

#[tokio::test]
async fn a_pairing_needs_a_heading_and_a_body() {
    let app = with_both_fonts().await;
    let mut share = pairing();
    share["fonts"] = json!([{ "role": "heading", "hash": CANTARELL, "variation": "normal", "features": "normal" }]);
    let response = app.server.post("/api/shares").json(&share).await;
    response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(response.json::<Value>()["error"]["code"], "invalid-share");
}

#[tokio::test]
async fn shares_comparisons() {
    let app = with_both_fonts().await;
    let share = json!({
        "kind": "comparison",
        "scenario": "body",
        "text": { "headline": "H.", "paragraph": "P." },
        "fonts": [
            { "role": "compared", "hash": QUICKSAND, "variation": "normal", "features": "normal" },
            { "role": "compared", "hash": CANTARELL, "variation": "normal", "features": "normal" }
        ]
    });
    let created: Value = app.server.post("/api/shares").json(&share).await.json();
    let body: Value = app
        .server
        .get(&format!(
            "/api/shares/{}",
            created["slug"].as_str().unwrap()
        ))
        .await
        .json();
    assert_eq!(body["fonts"].as_array().unwrap().len(), 2);
}

#[tokio::test]
async fn owners_can_download_their_woff2() {
    let app = common::spawn().await;
    let font = upload(&app.server, "quicksand-regular.ttf").await;
    let path = format!("/api/fonts/{}/download", font["id"].as_str().unwrap());
    let response = app.server.get(&path).await;
    response.assert_status_ok();
    assert_eq!(response.header("content-type"), "font/woff2");
    assert_eq!(
        response.header("content-disposition"),
        "attachment; filename=\"Quicksand-Regular.woff2\""
    );
    assert_eq!(&response.as_bytes()[..4], b"wOF2");

    common::visitor(&app.state)
        .get(&path)
        .await
        .assert_status_not_found();
}
