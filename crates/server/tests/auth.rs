//! Sign-in with the development provider, sessions and claiming fonts.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

mod common;

use axum::http::StatusCode;
use axum_test::multipart::{MultipartForm, Part};
use serde_json::{Value, json};

async fn upload(server: &axum_test::TestServer, name: &str) {
    server
        .post("/api/fonts")
        .multipart(MultipartForm::new().add_part(
            "file",
            Part::bytes(common::fixture(name)).file_name(name.to_owned()),
        ))
        .await
        .assert_status(StatusCode::CREATED);
}

#[tokio::test]
async fn visitors_start_signed_out() {
    let app = common::spawn().await;
    app.server
        .get("/api/me")
        .await
        .assert_json(&json!({ "user": null, "signInAvailable": true }));
}

#[tokio::test]
async fn signing_in_starts_a_session() {
    let app = common::spawn().await;
    let done = common::sign_in(&app.server).await;
    done.assert_status_see_other();
    assert_eq!(done.header("location"), "/");
    let me: Value = app.server.get("/api/me").await.json();
    assert_eq!(me["user"]["login"], "dev");
    assert_eq!(me["user"]["name"], "Development user");
}

#[tokio::test]
async fn the_callback_checks_the_state_it_was_sent() {
    let app = common::spawn().await;
    app.server.get("/auth/github/login").await;
    let response = app
        .server
        .get("/auth/github/callback?code=fake:dev&state=forged")
        .await;
    response.assert_status(StatusCode::BAD_REQUEST);
    assert_eq!(response.json::<Value>()["error"]["code"], "invalid-state");
    let me: Value = app.server.get("/api/me").await.json();
    assert_eq!(me["user"], Value::Null);
}

#[tokio::test]
async fn signing_out_ends_the_session() {
    let app = common::spawn().await;
    common::sign_in(&app.server).await;
    app.server
        .post("/auth/logout")
        .await
        .assert_status(StatusCode::NO_CONTENT);
    let me: Value = app.server.get("/api/me").await.json();
    assert_eq!(me["user"], Value::Null);
}

#[tokio::test]
async fn fonts_uploaded_before_signing_in_move_to_the_account() {
    let app = common::spawn().await;
    upload(&app.server, "quicksand-regular.ttf").await;
    common::sign_in(&app.server).await;
    let fonts: Value = app.server.get("/api/fonts").await.json();
    assert_eq!(fonts.as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn an_account_sees_its_fonts_from_any_browser() {
    let app = common::spawn().await;
    common::sign_in(&app.server).await;
    upload(&app.server, "quicksand-regular.ttf").await;

    let other_browser = common::visitor(&app.state);
    let before: Value = other_browser.get("/api/fonts").await.json();
    assert_eq!(before.as_array().unwrap().len(), 0);
    common::sign_in(&other_browser).await;
    let after: Value = other_browser.get("/api/fonts").await.json();
    assert_eq!(after.as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn claiming_skips_fonts_the_account_already_has() {
    let app = common::spawn().await;
    common::sign_in(&app.server).await;
    upload(&app.server, "quicksand-regular.ttf").await;

    let other_browser = common::visitor(&app.state);
    upload(&other_browser, "quicksand-regular.ttf").await;
    common::sign_in(&other_browser).await;
    let fonts: Value = other_browser.get("/api/fonts").await.json();
    assert_eq!(fonts.as_array().unwrap().len(), 1);
}

#[tokio::test]
async fn sign_in_can_be_unavailable() {
    let app = common::spawn_with(false).await;
    app.server
        .get("/api/me")
        .await
        .assert_json(&json!({ "user": null, "signInAvailable": false }));
    let response = app.server.get("/auth/github/login").await;
    response.assert_status(StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(
        response.json::<Value>()["error"]["code"],
        "sign-in-unavailable"
    );
}

#[tokio::test]
async fn the_session_cookie_is_http_only() {
    let app = common::spawn().await;
    let done = common::sign_in(&app.server).await;
    let cookies: Vec<_> = done
        .headers()
        .get_all("set-cookie")
        .iter()
        .map(|value| value.to_str().unwrap().to_owned())
        .collect();
    let session = cookies
        .iter()
        .find(|cookie| cookie.starts_with("fontarium_session="))
        .expect("session cookie");
    assert!(session.contains("HttpOnly"), "{session}");
    assert!(session.contains("SameSite=Lax"), "{session}");
}
