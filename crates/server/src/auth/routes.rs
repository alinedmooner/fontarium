//! `/auth/*` sign-in routes and `GET /api/me`.

use axum::extract::Query;
use axum::http::StatusCode;
use axum::response::Redirect;
use axum::routing::{get, post};
use axum::{Extension, Json, Router};
use serde::{Deserialize, Serialize};
use tower_sessions::Session;

use super::backend::{AuthSession, Credentials};
use crate::owner::AnonymousOwner;
use crate::{ApiError, AppState};

const STATE_KEY: &str = "oauth.state";
const VERIFIER_KEY: &str = "oauth.verifier";

/// The signed-in account as the web app sees it.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct Account {
    /// Handle at the provider.
    pub login: String,
    /// Display name.
    pub name: Option<String>,
    /// Avatar URL.
    pub avatar_url: Option<String>,
}

/// Answer to `GET /api/me`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct Me {
    /// The account, or `null` when signed out.
    pub user: Option<Account>,
    /// Whether this server offers sign-in.
    pub sign_in_available: bool,
}

/// Turns session errors into server errors.
fn internal(error: impl std::fmt::Display) -> ApiError {
    ApiError::Internal(anyhow::anyhow!("{error}"))
}

/// The refusal when no provider is configured.
fn unavailable() -> ApiError {
    ApiError::Unavailable {
        code: "sign-in-unavailable",
        message: "Signing in is not available on this server.".into(),
    }
}

/// `GET /api/me`: who is signed in.
pub async fn me(auth: AuthSession) -> Json<Me> {
    Json(Me {
        sign_in_available: auth.backend().provider().is_some(),
        user: auth.user().await.map(|user| Account {
            login: user.login,
            name: user.name,
            avatar_url: user.avatar_url,
        }),
    })
}

/// `GET /auth/github/login`: remembers a CSRF state and PKCE verifier in the
/// session, then sends the browser to the provider.
async fn login(auth: AuthSession, session: Session) -> Result<Redirect, ApiError> {
    let provider = auth.backend().provider().ok_or_else(unavailable)?;
    let request = provider.begin()?;
    session
        .insert(STATE_KEY, &request.state)
        .await
        .map_err(internal)?;
    session
        .insert(VERIFIER_KEY, &request.verifier)
        .await
        .map_err(internal)?;
    Ok(Redirect::to(&request.url))
}

/// Query of the provider's callback.
#[derive(Deserialize)]
struct Callback {
    code: String,
    state: String,
}

/// `GET /auth/github/callback`: checks the state, signs the account in and
/// moves the browser's anonymous fonts and shares to it.
async fn callback(
    auth: AuthSession,
    session: Session,
    axum::extract::State(state): axum::extract::State<AppState>,
    Extension(anonymous): Extension<AnonymousOwner>,
    Query(callback): Query<Callback>,
) -> Result<Redirect, ApiError> {
    let expected: Option<String> = session.remove(STATE_KEY).await.map_err(internal)?;
    let verifier: Option<String> = session.remove(VERIFIER_KEY).await.map_err(internal)?;
    let (Some(expected), Some(verifier)) = (expected, verifier) else {
        return Err(invalid_state());
    };
    if expected != callback.state {
        return Err(invalid_state());
    }
    let user = auth
        .authenticate(Credentials {
            code: callback.code,
            verifier,
        })
        .await
        .map_err(internal)?
        .ok_or_else(|| internal("provider returned no user"))?;
    auth.login(&user).await.map_err(internal)?;
    state.fonts().claim(&anonymous.0, &user.owner()).await?;
    Ok(Redirect::to("/"))
}

/// The refusal for a callback that does not match the sign-in it answers.
fn invalid_state() -> ApiError {
    ApiError::BadRequest {
        code: "invalid-state",
        message: "This sign-in link has expired. Try signing in again.".into(),
    }
}

/// `POST /auth/logout`: ends the session.
async fn logout(auth: AuthSession) -> Result<StatusCode, ApiError> {
    auth.logout().await.map_err(internal)?;
    Ok(StatusCode::NO_CONTENT)
}

/// The `/auth` router.
pub fn auth_routes() -> Router<AppState> {
    Router::new()
        .route("/github/login", get(login))
        .route("/github/callback", get(callback))
        .route("/logout", post(logout))
        .fallback(|| async { ApiError::NotFound })
}
