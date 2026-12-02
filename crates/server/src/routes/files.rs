//! `/files/{hash}.woff2`: the stored WOFF2 of a font.
//!
//! Files are addressed by the SHA-256 of the uploaded font. Knowing a hash
//! means already having the font, so serving by hash reveals nothing new.
//! Only WOFF2 is served; sanitized originals stay on the server.

use axum::extract::{Path, State};
use axum::http::{HeaderValue, header};
use axum::response::{IntoResponse, Response};
use font_pipeline::ContentHash;

use crate::blobs::BlobKind;
use crate::{ApiError, AppState};

/// Cache policy: a hash names one file forever.
const IMMUTABLE: &str = "public, max-age=31536000, immutable";

/// Serves a stored WOFF2, or a 404 for anything else.
pub async fn woff2(
    State(state): State<AppState>,
    Path(name): Path<String>,
) -> Result<Response, ApiError> {
    let hash = name
        .strip_suffix(".woff2")
        .and_then(ContentHash::parse)
        .ok_or(ApiError::NotFound)?;
    let bytes = state
        .blobs()
        .get(&hash, BlobKind::Woff2)
        .await?
        .ok_or(ApiError::NotFound)?;
    let mut response = bytes.into_response();
    let headers = response.headers_mut();
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static(BlobKind::Woff2.content_type()),
    );
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static(IMMUTABLE));
    Ok(response)
}
