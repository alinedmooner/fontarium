//! Uploading, listing, reading and deleting fonts, and serving their files.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

mod common;

use axum::http::StatusCode;
use axum_test::TestServer;
use axum_test::multipart::{MultipartForm, Part};
use serde_json::Value;

const QUICKSAND: &str = "766f6d81bc3ddc2201ec59be9b18d917e1f6fbb8600c69b573791bb7d01ac94c";

fn form(name: &str, bytes: Vec<u8>) -> MultipartForm {
    MultipartForm::new().add_part("file", Part::bytes(bytes).file_name(name.to_owned()))
}

async fn upload(server: &TestServer, name: &str) -> axum_test::TestResponse {
    server
        .post("/api/fonts")
        .multipart(form(name, common::fixture(name)))
        .await
}

#[tokio::test]
async fn uploading_a_font_stores_it_and_describes_it() {
    let app = common::spawn().await;
    let response = upload(&app.server, "quicksand-regular.ttf").await;
    response.assert_status(StatusCode::CREATED);
    let font: Value = response.json();
    assert_eq!(font["hash"], QUICKSAND);
    assert_eq!(font["family"], "Quicksand");
    assert_eq!(font["style"], "Regular");
    assert_eq!(font["format"], "ttf");
    assert_eq!(font["visibility"], "private");
    assert_eq!(font["fileName"], "quicksand-regular.ttf");
    assert_eq!(font["woff2Url"], format!("/files/{QUICKSAND}.woff2"));
    assert_eq!(font["info"]["glyphCount"], 731);
    assert!(font["id"].as_str().unwrap().len() >= 32);

    let shard = app.data.path().join("fonts").join("76");
    assert!(shard.join(format!("{QUICKSAND}.woff2")).exists());
    assert!(shard.join(format!("{QUICKSAND}.ttf")).exists());
}

#[tokio::test]
async fn gives_each_new_visitor_a_private_owner_cookie() {
    let app = common::spawn().await;
    let response = upload(&app.server, "quicksand-regular.ttf").await;
    let header = response.header("set-cookie");
    let cookie = header.to_str().unwrap();
    assert!(cookie.starts_with("fontarium_owner="), "{cookie}");
    for attribute in ["HttpOnly", "SameSite=Lax", "Path=/"] {
        assert!(cookie.contains(attribute), "{cookie}");
    }
}

#[tokio::test]
async fn uploading_the_same_font_twice_returns_the_first_one() {
    let app = common::spawn().await;
    let first: Value = upload(&app.server, "quicksand-regular.ttf").await.json();
    let again = upload(&app.server, "quicksand-regular.ttf").await;
    again.assert_status_ok();
    assert_eq!(again.json::<Value>()["id"], first["id"]);
}

#[tokio::test]
async fn lists_only_the_visitors_own_fonts_newest_first() {
    let app = common::spawn().await;
    upload(&app.server, "quicksand-regular.ttf").await;
    upload(&app.server, "cantarell-vf.otf").await;
    let other = common::visitor(&app.state);
    upload(&other, "onest-latin.woff2").await;

    let mine: Value = app.server.get("/api/fonts").await.json();
    let families: Vec<_> = mine
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["family"].clone())
        .collect();
    assert_eq!(families, ["Cantarell", "Quicksand"]);

    let theirs: Value = other.get("/api/fonts").await.json();
    assert_eq!(theirs.as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn a_font_is_only_visible_to_its_owner() {
    let app = common::spawn().await;
    let font: Value = upload(&app.server, "quicksand-regular.ttf").await.json();
    let path = format!("/api/fonts/{}", font["id"].as_str().unwrap());

    app.server.get(&path).await.assert_status_ok();
    let stranger = common::visitor(&app.state);
    stranger.get(&path).await.assert_status_not_found();
    stranger.delete(&path).await.assert_status_not_found();
}

#[tokio::test]
async fn deleting_a_font_forgets_it_and_its_unused_files() {
    let app = common::spawn().await;
    let font: Value = upload(&app.server, "quicksand-regular.ttf").await.json();
    let path = format!("/api/fonts/{}", font["id"].as_str().unwrap());

    app.server
        .delete(&path)
        .await
        .assert_status(StatusCode::NO_CONTENT);
    app.server.get(&path).await.assert_status_not_found();
    let woff2 = app
        .data
        .path()
        .join("fonts/76")
        .join(format!("{QUICKSAND}.woff2"));
    assert!(!woff2.exists());
}

#[tokio::test]
async fn files_shared_by_two_owners_survive_one_deletion() {
    let app = common::spawn().await;
    let mine: Value = upload(&app.server, "quicksand-regular.ttf").await.json();
    let other = common::visitor(&app.state);
    upload(&other, "quicksand-regular.ttf")
        .await
        .assert_status(StatusCode::CREATED);

    let path = format!("/api/fonts/{}", mine["id"].as_str().unwrap());
    app.server
        .delete(&path)
        .await
        .assert_status(StatusCode::NO_CONTENT);
    other
        .get(&format!("/files/{QUICKSAND}.woff2"))
        .await
        .assert_status_ok();
}

#[tokio::test]
async fn serves_woff2_files_as_immutable_fonts() {
    let app = common::spawn().await;
    upload(&app.server, "quicksand-regular.ttf").await;
    let response = app.server.get(&format!("/files/{QUICKSAND}.woff2")).await;
    response.assert_status_ok();
    assert_eq!(response.header("content-type"), "font/woff2");
    assert_eq!(
        response.header("cache-control"),
        "public, max-age=31536000, immutable"
    );
    assert_eq!(response.header("x-content-type-options"), "nosniff");
    assert_eq!(&response.as_bytes()[..4], b"wOF2");
}

#[tokio::test]
async fn unknown_or_malformed_file_paths_are_not_found() {
    let app = common::spawn().await;
    for path in [
        format!("/files/{QUICKSAND}.woff2"),
        "/files/not-a-hash.woff2".to_owned(),
        format!("/files/{QUICKSAND}.exe"),
        "/files/..%2F..%2Fetc%2Fpasswd".to_owned(),
    ] {
        app.server.get(&path).await.assert_status_not_found();
    }
}

#[tokio::test]
async fn refuses_files_that_are_not_fonts() {
    let app = common::spawn().await;
    let response = app
        .server
        .post("/api/fonts")
        .multipart(form("notes.pdf", b"%PDF-1.7".to_vec()))
        .await;
    response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(response.json::<Value>()["error"]["code"], "unknown-format");
}

#[tokio::test]
async fn refuses_fonts_that_fail_the_sanitizer() {
    let app = common::spawn().await;
    let mut bytes = common::fixture("quicksand-regular.ttf");
    for byte in bytes.iter_mut().skip(400) {
        *byte = 0xAB;
    }
    let response = app
        .server
        .post("/api/fonts")
        .multipart(form("broken.ttf", bytes))
        .await;
    response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(response.json::<Value>()["error"]["code"], "unsafe");
}

#[tokio::test]
async fn refuses_requests_without_a_file() {
    let app = common::spawn().await;
    let response = app
        .server
        .post("/api/fonts")
        .multipart(MultipartForm::new().add_text("note", "hello"))
        .await;
    response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(response.json::<Value>()["error"]["code"], "missing-file");
}

#[tokio::test]
async fn refuses_uploads_over_the_limit() {
    let app = common::spawn().await;
    let mut bytes = vec![0_u8; 21 * 1024 * 1024];
    bytes[..4].copy_from_slice(&[0, 1, 0, 0]);
    let response = app
        .server
        .post("/api/fonts")
        .multipart(form("huge.ttf", bytes))
        .await;
    response.assert_status(StatusCode::PAYLOAD_TOO_LARGE);
    assert_eq!(response.json::<Value>()["error"]["code"], "too-large");
}
