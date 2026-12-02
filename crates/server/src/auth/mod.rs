//! Accounts: sign-in with an OAuth provider, sessions in SQLite.
//!
//! Sessions use `tower-sessions` with the SQLite store and `axum-login`.
//! The provider is a strategy: GitHub in production, a fake one for tests
//! and local development.

mod backend;
mod provider;
mod routes;

pub use backend::{AuthSession, Backend, Credentials, User};
pub use provider::{FakeProvider, GitHubProvider, OAuthProvider, ProviderUser, SignInRequest};
pub use routes::{auth_routes, me};
