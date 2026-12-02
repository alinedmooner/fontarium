//! Serving the built web app.

use std::path::Path;

use axum::Router;
use axum::http::{HeaderValue, header};
use tower_http::services::{ServeDir, ServeFile};
use tower_http::set_header::SetResponseHeaderLayer;

/// Cache policy for content-hashed build assets: they never change.
const IMMUTABLE: &str = "public, max-age=31536000, immutable";

/// The web app: hashed `/assets` cached forever, everything else served from
/// the build directory with `index.html` as the fallback for client routes.
/// The shell revalidates on every visit so deploys show up at once.
pub fn web_app(dir: &Path) -> Router {
    let index = dir.join("index.html");
    let assets = Router::new()
        .fallback_service(ServeDir::new(dir.join("assets")))
        .layer(SetResponseHeaderLayer::overriding(
            header::CACHE_CONTROL,
            HeaderValue::from_static(IMMUTABLE),
        ));
    let shell = Router::new()
        .fallback_service(ServeDir::new(dir).fallback(ServeFile::new(index)))
        .layer(SetResponseHeaderLayer::if_not_present(
            header::CACHE_CONTROL,
            HeaderValue::from_static("no-cache"),
        ));
    Router::new().nest("/assets", assets).merge(shell)
}
