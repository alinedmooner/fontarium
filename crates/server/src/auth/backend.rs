//! The `axum-login` backend: accounts in SQLite, authenticated by a provider.

use std::sync::Arc;

use axum_login::{AuthUser, AuthnBackend, UserId};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

use super::provider::OAuthProvider;

/// A signed-in account.
#[derive(Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    /// Account id.
    pub id: String,
    /// Handle at the provider.
    pub login: String,
    /// Display name.
    pub name: Option<String>,
    /// Avatar URL.
    pub avatar_url: Option<String>,
    /// Session secret; never serialised to clients.
    #[serde(skip)]
    pub session_secret: String,
}

impl std::fmt::Debug for User {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter
            .debug_struct("User")
            .field("id", &self.id)
            .field("login", &self.login)
            .finish_non_exhaustive()
    }
}

impl User {
    /// The owner value of this account's fonts and shares.
    pub fn owner(&self) -> String {
        format!("user:{}", self.id)
    }
}

impl AuthUser for User {
    type Id = String;

    fn id(&self) -> Self::Id {
        self.id.clone()
    }

    fn session_auth_hash(&self) -> &[u8] {
        self.session_secret.as_bytes()
    }
}

/// What a callback hands over to authenticate.
#[derive(Debug, Clone)]
pub struct Credentials {
    /// Authorization code from the provider.
    pub code: String,
    /// PKCE verifier remembered since the sign-in began.
    pub verifier: String,
}

/// Authentication failures.
#[derive(Debug, thiserror::Error)]
pub enum BackendError {
    /// Signing in is not configured.
    #[error("sign-in is not configured")]
    Unavailable,
    /// The provider refused or failed.
    #[error(transparent)]
    Provider(#[from] anyhow::Error),
    /// The database failed.
    #[error(transparent)]
    Database(#[from] sqlx::Error),
}

/// Accounts and the provider that vouches for them.
#[derive(Clone)]
pub struct Backend {
    db: SqlitePool,
    provider: Option<Arc<dyn OAuthProvider>>,
}

impl Backend {
    /// Builds the backend.
    pub fn new(db: SqlitePool, provider: Option<Arc<dyn OAuthProvider>>) -> Self {
        Self { db, provider }
    }

    /// The configured provider, if any.
    pub fn provider(&self) -> Option<&Arc<dyn OAuthProvider>> {
        self.provider.as_ref()
    }
}

impl AuthnBackend for Backend {
    type User = User;
    type Credentials = Credentials;
    type Error = BackendError;

    async fn authenticate(
        &self,
        credentials: Self::Credentials,
    ) -> Result<Option<Self::User>, Self::Error> {
        let provider = self.provider.as_ref().ok_or(BackendError::Unavailable)?;
        let found = provider
            .finish(credentials.code, credentials.verifier)
            .await?;
        let user = sqlx::query_as(concat!(
            "INSERT INTO users (id, provider, provider_id, login, name, avatar_url, session_secret, created_at) ",
            "VALUES (?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ",
            "ON CONFLICT (provider, provider_id) DO UPDATE SET ",
            "login = excluded.login, name = excluded.name, avatar_url = excluded.avatar_url ",
            "RETURNING id, login, name, avatar_url, session_secret"
        ))
        .bind(uuid::Uuid::new_v4().simple().to_string())
        .bind(provider.name())
        .bind(&found.provider_id)
        .bind(&found.login)
        .bind(&found.name)
        .bind(&found.avatar_url)
        .bind(uuid::Uuid::new_v4().simple().to_string())
        .fetch_one(&self.db)
        .await?;
        Ok(Some(user))
    }

    async fn get_user(&self, id: &UserId<Self>) -> Result<Option<Self::User>, Self::Error> {
        Ok(sqlx::query_as(
            "SELECT id, login, name, avatar_url, session_secret FROM users WHERE id = ?",
        )
        .bind(id)
        .fetch_optional(&self.db)
        .await?)
    }
}

/// The session handle handlers extract.
pub type AuthSession = axum_login::AuthSession<Backend>;
