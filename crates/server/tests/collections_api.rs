//! Collections: named groups of an account's fonts.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

mod common;

use axum::http::StatusCode;
use axum_test::TestServer;
use axum_test::multipart::{MultipartForm, Part};
use serde_json::{Value, json};

async fn upload(server: &TestServer, name: &str) -> String {
    let font: Value = server
        .post("/api/fonts")
        .multipart(MultipartForm::new().add_part(
            "file",
            Part::bytes(common::fixture(name)).file_name(name.to_owned()),
        ))
        .await
        .json();
    font["id"].as_str().unwrap().to_owned()
}

async fn signed_in() -> common::TestApp {
    let app = common::spawn().await;
    common::sign_in(&app.server).await;
    app
}

async fn create(server: &TestServer, name: &str) -> Value {
    let response = server
        .post("/api/collections")
        .json(&json!({ "name": name }))
        .await;
    response.assert_status(StatusCode::CREATED);
    response.json()
}

#[tokio::test]
async fn collections_need_an_account() {
    let app = common::spawn().await;
    let response = app.server.get("/api/collections").await;
    response.assert_status(StatusCode::UNAUTHORIZED);
    assert_eq!(
        response.json::<Value>()["error"]["code"],
        "sign-in-required"
    );
    app.server
        .post("/api/collections")
        .json(&json!({ "name": "Display" }))
        .await
        .assert_status(StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn creates_and_lists_collections() {
    let app = signed_in().await;
    let created = create(&app.server, "Display").await;
    assert_eq!(created["name"], "Display");
    assert_eq!(created["fontIds"], json!([]));
    create(&app.server, "Body text").await;
    let list: Value = app.server.get("/api/collections").await.json();
    let names: Vec<_> = list
        .as_array()
        .unwrap()
        .iter()
        .map(|c| c["name"].clone())
        .collect();
    assert_eq!(names, vec![json!("Body text"), json!("Display")]);
}

#[tokio::test]
async fn names_are_trimmed_and_required() {
    let app = signed_in().await;
    let created = create(&app.server, "  Display  ").await;
    assert_eq!(created["name"], "Display");
    for name in ["", "   ", &"x".repeat(81)] {
        let response = app
            .server
            .post("/api/collections")
            .json(&json!({ "name": name }))
            .await;
        response.assert_status(StatusCode::UNPROCESSABLE_ENTITY);
        assert_eq!(response.json::<Value>()["error"]["code"], "invalid-name");
    }
}

#[tokio::test]
async fn renames_and_deletes() {
    let app = signed_in().await;
    let id = create(&app.server, "Display").await["id"]
        .as_str()
        .unwrap()
        .to_owned();
    let renamed: Value = app
        .server
        .patch(&format!("/api/collections/{id}"))
        .json(&json!({ "name": "Headlines" }))
        .await
        .json();
    assert_eq!(renamed["name"], "Headlines");
    app.server
        .delete(&format!("/api/collections/{id}"))
        .await
        .assert_status(StatusCode::NO_CONTENT);
    let list: Value = app.server.get("/api/collections").await.json();
    assert_eq!(list, json!([]));
}

#[tokio::test]
async fn adds_and_removes_fonts_in_order() {
    let app = signed_in().await;
    let quicksand = upload(&app.server, "quicksand-regular.ttf").await;
    let cantarell = upload(&app.server, "cantarell-vf.otf").await;
    let id = create(&app.server, "Display").await["id"]
        .as_str()
        .unwrap()
        .to_owned();
    for font in [&cantarell, &quicksand, &cantarell] {
        app.server
            .put(&format!("/api/collections/{id}/fonts/{font}"))
            .await
            .assert_status(StatusCode::NO_CONTENT);
    }
    let list: Value = app.server.get("/api/collections").await.json();
    assert_eq!(list[0]["fontIds"], json!([cantarell, quicksand]));

    app.server
        .delete(&format!("/api/collections/{id}/fonts/{cantarell}"))
        .await
        .assert_status(StatusCode::NO_CONTENT);
    let list: Value = app.server.get("/api/collections").await.json();
    assert_eq!(list[0]["fontIds"], json!([quicksand]));
}

#[tokio::test]
async fn deleting_a_font_takes_it_out_of_collections() {
    let app = signed_in().await;
    let font = upload(&app.server, "quicksand-regular.ttf").await;
    let id = create(&app.server, "Display").await["id"]
        .as_str()
        .unwrap()
        .to_owned();
    app.server
        .put(&format!("/api/collections/{id}/fonts/{font}"))
        .await;
    app.server.delete(&format!("/api/fonts/{font}")).await;
    let list: Value = app.server.get("/api/collections").await.json();
    assert_eq!(list[0]["fontIds"], json!([]));
}

#[tokio::test]
async fn only_your_own_collections_and_fonts() {
    let app = signed_in().await;
    let font = upload(&app.server, "quicksand-regular.ttf").await;
    let id = create(&app.server, "Display").await["id"]
        .as_str()
        .unwrap()
        .to_owned();

    let stranger = common::visitor(&app.state);
    let response = common::sign_in_as(&stranger, "someone").await;
    response.assert_status_see_other();
    let theirs = upload(&stranger, "cantarell-vf.otf").await;
    stranger
        .patch(&format!("/api/collections/{id}"))
        .json(&json!({ "name": "Mine" }))
        .await
        .assert_status_not_found();
    stranger
        .delete(&format!("/api/collections/{id}"))
        .await
        .assert_status_not_found();
    stranger
        .put(&format!("/api/collections/{id}/fonts/{theirs}"))
        .await
        .assert_status_not_found();

    let response = app
        .server
        .put(&format!("/api/collections/{id}/fonts/{theirs}"))
        .await;
    response.assert_status_not_found();
    app.server
        .put(&format!("/api/collections/{id}/fonts/{font}"))
        .await;
    let list: Value = app.server.get("/api/collections").await.json();
    assert_eq!(list[0]["fontIds"], json!([font]));
}
