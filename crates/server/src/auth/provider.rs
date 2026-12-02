//! OAuth providers (strategy).

use oauth2::basic::BasicClient;
use oauth2::{
    AuthUrl, AuthorizationCode, ClientId, ClientSecret, CsrfToken, PkceCodeChallenge,
    PkceCodeVerifier, RedirectUrl, Scope, TokenResponse, TokenUrl,
};
use serde::Deserialize;

use crate::blobs::BoxFuture;
use crate::config::GitHubCredentials;

/// Who signed in, as the provider describes them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ProviderUser {
    /// Stable id at the provider.
    pub provider_id: String,
    /// Handle, e.g. a GitHub username.
    pub login: String,
    /// Display name.
    pub name: Option<String>,
    /// Avatar image URL.
    pub avatar_url: Option<String>,
}

/// Where to send the browser to sign in, and what to remember until it returns.
#[derive(Debug, Clone)]
pub struct SignInRequest {
    /// Provider page to redirect to.
    pub url: String,
    /// CSRF state the callback must echo.
    pub state: String,
    /// PKCE verifier to send with the code.
    pub verifier: String,
}

/// An OAuth provider.
pub trait OAuthProvider: Send + Sync {
    /// Provider name stored with accounts, e.g. `github`.
    fn name(&self) -> &'static str;

    /// Starts a sign-in.
    ///
    /// # Errors
    ///
    /// When the provider is misconfigured.
    fn begin(&self) -> anyhow::Result<SignInRequest>;

    /// Exchanges the callback code for the user.
    fn finish<'a>(
        &'a self,
        code: String,
        verifier: String,
    ) -> BoxFuture<'a, anyhow::Result<ProviderUser>>;
}

/// Sign-in with GitHub (OAuth App, authorization code with PKCE).
pub struct GitHubProvider {
    credentials: GitHubCredentials,
    http: oauth2::reqwest::Client,
}

impl GitHubProvider {
    /// Builds the provider.
    ///
    /// # Errors
    ///
    /// When the HTTP client cannot be built.
    pub fn new(credentials: GitHubCredentials) -> anyhow::Result<Self> {
        let http = oauth2::reqwest::ClientBuilder::new()
            // Following redirects would expose the token exchange to SSRF.
            .redirect(oauth2::reqwest::redirect::Policy::none())
            .user_agent("fontarium")
            .build()?;
        Ok(Self { credentials, http })
    }

    fn client(
        &self,
    ) -> anyhow::Result<
        BasicClient<
            oauth2::EndpointSet,
            oauth2::EndpointNotSet,
            oauth2::EndpointNotSet,
            oauth2::EndpointNotSet,
            oauth2::EndpointSet,
        >,
    > {
        Ok(
            BasicClient::new(ClientId::new(self.credentials.client_id.clone()))
                .set_client_secret(ClientSecret::new(self.credentials.client_secret.clone()))
                .set_auth_uri(AuthUrl::new(
                    "https://github.com/login/oauth/authorize".into(),
                )?)
                .set_token_uri(TokenUrl::new(
                    "https://github.com/login/oauth/access_token".into(),
                )?)
                .set_redirect_uri(RedirectUrl::new(self.credentials.redirect_url.clone())?),
        )
    }
}

/// The fields of `GET https://api.github.com/user` Fontarium keeps.
#[derive(Deserialize)]
struct GitHubUser {
    id: u64,
    login: String,
    name: Option<String>,
    avatar_url: Option<String>,
}

impl OAuthProvider for GitHubProvider {
    fn name(&self) -> &'static str {
        "github"
    }

    fn begin(&self) -> anyhow::Result<SignInRequest> {
        let (challenge, verifier) = PkceCodeChallenge::new_random_sha256();
        // No scope: the public profile is all Fontarium needs.
        let (url, state) = self
            .client()?
            .authorize_url(CsrfToken::new_random)
            .add_scope(Scope::new(String::new()))
            .set_pkce_challenge(challenge)
            .url();
        Ok(SignInRequest {
            url: url.to_string(),
            state: state.secret().clone(),
            verifier: verifier.secret().clone(),
        })
    }

    fn finish<'a>(
        &'a self,
        code: String,
        verifier: String,
    ) -> BoxFuture<'a, anyhow::Result<ProviderUser>> {
        Box::pin(async move {
            let token = self
                .client()?
                .exchange_code(AuthorizationCode::new(code))
                .set_pkce_verifier(PkceCodeVerifier::new(verifier))
                .request_async(&self.http)
                .await?;
            let body = self
                .http
                .get("https://api.github.com/user")
                .bearer_auth(token.access_token().secret())
                .header("accept", "application/vnd.github+json")
                .send()
                .await?
                .error_for_status()?
                .bytes()
                .await?;
            let user: GitHubUser = serde_json::from_slice(&body)?;
            Ok(ProviderUser {
                provider_id: user.id.to_string(),
                login: user.login,
                name: user.name,
                avatar_url: user.avatar_url,
            })
        })
    }
}

/// Development and test provider: approves at once, as `dev`.
///
/// Enabled only with `FONTARIUM_DEV_LOGIN=1`. The callback code is
/// `fake:<login>`.
pub struct FakeProvider;

impl OAuthProvider for FakeProvider {
    fn name(&self) -> &'static str {
        "dev"
    }

    fn begin(&self) -> anyhow::Result<SignInRequest> {
        let state = uuid::Uuid::new_v4().simple().to_string();
        Ok(SignInRequest {
            url: format!("/auth/github/callback?code=fake:dev&state={state}"),
            state,
            verifier: String::new(),
        })
    }

    fn finish<'a>(
        &'a self,
        code: String,
        _verifier: String,
    ) -> BoxFuture<'a, anyhow::Result<ProviderUser>> {
        Box::pin(async move {
            let login = code
                .strip_prefix("fake:")
                .filter(|login| !login.is_empty())
                .ok_or_else(|| anyhow::anyhow!("not a development code"))?;
            Ok(ProviderUser {
                provider_id: login.to_owned(),
                login: login.to_owned(),
                name: Some("Development user".into()),
                avatar_url: None,
            })
        })
    }
}
