//! Anonymous ownership: who uploaded what, before accounts exist.
//!
//! Each browser gets a random id in an `HttpOnly` cookie on its first API
//! request. Fonts belong to that id, so they stay private to the browser that
//! uploaded them. Phase 2 replaces this with real sessions and moves a
//! visitor's fonts to their account on sign-in.

use axum::extract::{FromRequestParts, Request};
use axum::http::header::{COOKIE, SET_COOKIE};
use axum::http::request::Parts;
use axum::http::{HeaderMap, HeaderValue};
use axum::middleware::Next;
use axum::response::Response;
use uuid::Uuid;

use crate::ApiError;

/// Name of the owner cookie.
pub const OWNER_COOKIE: &str = "fontarium_owner";

/// The owner of the current request: a random UUID.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Owner(pub String);

/// Reads a valid owner id from the `Cookie` headers.
fn from_cookies(headers: &HeaderMap) -> Option<String> {
    headers
        .get_all(COOKIE)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|value| value.split(';'))
        .filter_map(|pair| pair.trim().split_once('='))
        .find(|(name, _)| *name == OWNER_COOKIE)
        .and_then(|(_, value)| Uuid::parse_str(value).ok())
        .map(|id| id.to_string())
}

/// Middleware: makes sure every API request has an owner, issuing a cookie
/// to browsers that have none (or a tampered one).
pub async fn ensure_owner(mut request: Request, next: Next) -> Response {
    let existing = from_cookies(request.headers());
    let owner = existing
        .clone()
        .unwrap_or_else(|| Uuid::new_v4().to_string());
    request.extensions_mut().insert(Owner(owner.clone()));
    let mut response = next.run(request).await;
    if existing.is_none() {
        let cookie =
            format!("{OWNER_COOKIE}={owner}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000");
        if let Ok(value) = HeaderValue::from_str(&cookie) {
            response.headers_mut().append(SET_COOKIE, value);
        }
    }
    response
}

impl<S: Send + Sync> FromRequestParts<S> for Owner {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        parts
            .extensions
            .get::<Self>()
            .cloned()
            .ok_or_else(|| ApiError::Internal(anyhow::anyhow!("owner middleware not installed")))
    }
}
