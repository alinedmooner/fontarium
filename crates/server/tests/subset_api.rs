//! Downloading subsets of your own fonts.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

mod common;

use axum::http::StatusCode;
use axum_test::multipart::{MultipartForm, Part};
use serde_json::{Value, json};

async fn upload(app: &common::TestApp, name: &str) -> Value {
    app.server
        .post("/api/fonts")
        .multipart(MultipartForm::new().add_part(
            "file",
            Part::bytes(common::fixture(name)).file_name(name.to_owned()),
        ))
        .await
        .json()
}

#[tokio::test]
async fn downloads_a_latin_subset_of_your_font() {
    let app = common::spawn().await;
    let font = upload(&app, "quicksand-regular.ttf").await;
    let response = app
        .server
        .post(&format!(
            "/api/fonts/{}/subset",
            font["id"].as_str().unwrap()
        ))
        .json(&json!({ "presets": ["latin"], "text": "" }))
        .await;
    response.assert_status_ok();
    assert_eq!(response.header("content-type"), "font/woff2");
    assert_eq!(
        response.header("content-disposition"),
        "attachment; filename=\"Quicksand-Regular-subset.woff2\""
    );
    let bytes = response.as_bytes();
    assert_eq!(&bytes[..4], b"wOF2");
    assert!((bytes.len() as i64) < font["woff2Size"].as_i64().unwrap());
}

#[tokio::test]
async fn subsets_cff_fonts_too() {
    let app = common::spawn().await;
    let font = upload(&app, "cantarell-vf.otf").await;
    app.server
        .post(&format!(
            "/api/fonts/{}/subset",
            font["id"].as_str().unwrap()
        ))
        .json(&json!({ "presets": [], "text": "Fontarium" }))
        .await
        .assert_status_ok();
}

#[tokio::test]
async fn refuses_empty_and_unknown_requests() {
    let app = common::spawn().await;
    let font = upload(&app, "quicksand-regular.ttf").await;
    let path = format!("/api/fonts/{}/subset", font["id"].as_str().unwrap());

    let empty = app
        .server
        .post(&path)
        .json(&json!({ "presets": [], "text": "" }))
        .await;
    empty.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(empty.json::<Value>()["error"]["code"], "empty-subset");

    let unknown = app
        .server
        .post(&path)
        .json(&json!({ "presets": ["klingon"], "text": "" }))
        .await;
    unknown.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(unknown.json::<Value>()["error"]["code"], "unknown-preset");

    let long = app
        .server
        .post(&path)
        .json(&json!({ "presets": [], "text": "a".repeat(10_001) }))
        .await;
    long.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(long.json::<Value>()["error"]["code"], "text-too-long");
}

#[tokio::test]
async fn only_the_owner_can_subset() {
    let app = common::spawn().await;
    let font = upload(&app, "quicksand-regular.ttf").await;
    common::visitor(&app.state)
        .post(&format!(
            "/api/fonts/{}/subset",
            font["id"].as_str().unwrap()
        ))
        .json(&json!({ "presets": ["latin"], "text": "" }))
        .await
        .assert_status_not_found();
}
