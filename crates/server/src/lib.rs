//! The Fontarium server: one binary that serves the built web app and the
//! JSON API, keeps metadata in SQLite and font files on disk by hash.

pub mod blobs;
mod config;
pub mod db;
mod error;
pub mod owner;
pub mod repo;
mod routes;
mod state;

use axum::Router;
use axum::http::{HeaderValue, header};
use tower_http::set_header::SetResponseHeaderLayer;
use tower_http::trace::TraceLayer;

pub use config::{Config, ConfigError};
pub use error::{ApiError, ErrorBody};
pub use routes::FontResource;
pub use state::AppState;

/// Builds the application: API routes under `/api`, the web app everywhere else.
pub fn app(state: AppState) -> Router {
    let web_dir = state.config().web_dir.clone();
    Router::new()
        .nest(
            "/api",
            routes::api().layer(axum::middleware::from_fn(owner::ensure_owner)),
        )
        .nest("/files", routes::files())
        .fallback_service(routes::web_app(&web_dir))
        .with_state(state)
        .layer(SetResponseHeaderLayer::overriding(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ))
        .layer(TraceLayer::new_for_http())
}
