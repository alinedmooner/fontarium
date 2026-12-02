//! The Fontarium server: one binary that serves the built web app and the
//! JSON API, keeps metadata in SQLite and font files on disk by hash.

pub mod auth;
pub mod blobs;
pub mod collections;
mod config;
pub mod db;
mod error;
pub mod licensing;
pub mod owner;
pub mod repo;
mod routes;
mod state;

use axum::Router;
use axum::http::{HeaderValue, header};
use axum_login::AuthManagerLayerBuilder;
use tower_http::set_header::SetResponseHeaderLayer;
use tower_http::trace::TraceLayer;
use tower_sessions::cookie::SameSite;
use tower_sessions::{Expiry, SessionManagerLayer};
use tower_sessions_sqlx_store::SqliteStore;

pub use config::{Config, ConfigError, GitHubCredentials};
pub use error::{ApiError, ErrorBody};
pub use routes::FontResource;
pub use state::AppState;

/// Builds the application: API routes under `/api`, the web app everywhere else.
pub fn app(state: AppState) -> Router {
    let web_dir = state.config().web_dir.clone();
    let sessions = SessionManagerLayer::new(SqliteStore::new(state.db().clone()))
        .with_name("fontarium_session")
        .with_http_only(true)
        .with_same_site(SameSite::Lax)
        .with_secure(state.config().secure_cookies)
        .with_expiry(Expiry::OnInactivity(time::Duration::days(30)));
    let auth = AuthManagerLayerBuilder::new(
        auth::Backend::new(state.db().clone(), state.provider()),
        sessions,
    )
    .build();
    let owned = axum::middleware::from_fn(owner::ensure_owner);
    Router::new()
        .nest("/api", routes::api().layer(owned.clone()))
        .nest("/auth", auth::auth_routes().layer(owned))
        .nest("/files", routes::files())
        .fallback_service(routes::web_app(&web_dir))
        .with_state(state)
        .layer(auth)
        .layer(SetResponseHeaderLayer::overriding(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ))
        .layer(TraceLayer::new_for_http())
}
