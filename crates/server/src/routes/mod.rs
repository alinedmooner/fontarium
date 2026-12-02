//! HTTP routes.

mod collections;
mod files;
pub(crate) mod fonts;
mod health;
mod shares;
mod subset;
mod web;

use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::routing::get;

use crate::{ApiError, AppState};

pub use fonts::FontResource;
pub use web::web_app;

/// Request body limit for uploads: the font limit plus multipart overhead.
const UPLOAD_BODY_LIMIT: usize = font_pipeline::MAX_UPLOAD_BYTES + 64 * 1024;

/// The `/api` router. Unknown API paths answer with a JSON 404, never the web app.
pub fn api() -> Router<AppState> {
    Router::new()
        .route("/health", get(health::health))
        .route("/me", get(crate::auth::me))
        .route(
            "/fonts",
            get(fonts::list)
                .post(fonts::upload)
                .layer(DefaultBodyLimit::max(UPLOAD_BODY_LIMIT)),
        )
        .route("/fonts/{id}", get(fonts::get).delete(fonts::delete))
        .route("/fonts/{id}/download", get(fonts::download))
        .route("/fonts/{id}/publish", axum::routing::post(fonts::publish))
        .route("/fonts/{id}/subset", axum::routing::post(subset::subset))
        .route(
            "/fonts/{id}/unpublish",
            axum::routing::post(fonts::unpublish),
        )
        .route("/public/fonts", get(fonts::gallery))
        .route(
            "/collections",
            get(collections::list).post(collections::create),
        )
        .route(
            "/collections/{id}",
            axum::routing::patch(collections::rename).delete(collections::delete),
        )
        .route(
            "/collections/{id}/fonts/{font_id}",
            axum::routing::put(collections::add_font).delete(collections::remove_font),
        )
        .route("/shares", axum::routing::post(shares::create))
        .route("/shares/{slug}", get(shares::get))
        .fallback(|| async { ApiError::NotFound })
}

/// The `/files` router: stored WOFF2 files by hash.
pub fn files() -> Router<AppState> {
    Router::new()
        .route("/{name}", get(files::woff2))
        .fallback(|| async { ApiError::NotFound })
}
