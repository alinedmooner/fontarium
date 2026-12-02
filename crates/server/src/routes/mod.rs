//! HTTP routes.

mod health;
mod web;

use axum::Router;

use crate::{ApiError, AppState};

pub use web::web_app;

/// The `/api` router. Unknown API paths answer with a JSON 404, never the web app.
pub fn api() -> Router<AppState> {
    Router::new()
        .route("/health", axum::routing::get(health::health))
        .fallback(|| async { ApiError::NotFound })
}
