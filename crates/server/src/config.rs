//! Configuration from environment variables, with local defaults.

use std::net::SocketAddr;
use std::path::PathBuf;

/// A configuration value could not be read.
#[derive(Debug, thiserror::Error)]
#[error("{variable} is not valid: {reason}")]
pub struct ConfigError {
    /// The environment variable.
    pub variable: &'static str,
    /// Why it was rejected.
    pub reason: String,
}

/// GitHub OAuth App credentials.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GitHubCredentials {
    /// `GITHUB_CLIENT_ID`.
    pub client_id: String,
    /// `GITHUB_CLIENT_SECRET`.
    pub client_secret: String,
    /// Callback registered with the OAuth App:
    /// `<FONTARIUM_PUBLIC_URL>/auth/github/callback`.
    pub redirect_url: String,
}

/// Server configuration.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Config {
    /// Address to listen on (`FONTARIUM_ADDRESS`, default `127.0.0.1:3000`).
    pub address: SocketAddr,
    /// Directory for the database and stored fonts (`FONTARIUM_DATA_DIR`, default `data`).
    pub data_dir: PathBuf,
    /// Built web app to serve (`FONTARIUM_WEB_DIR`, default `web/dist/client`).
    pub web_dir: PathBuf,
    /// GitHub sign-in, when both `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are set.
    pub github: Option<GitHubCredentials>,
    /// Development sign-in without GitHub (`FONTARIUM_DEV_LOGIN=1`). Never in production.
    pub dev_login: bool,
    /// Mark cookies `Secure` (`FONTARIUM_SECURE_COOKIES=true`); needed behind HTTPS.
    pub secure_cookies: bool,
}

impl Config {
    /// Reads the configuration from the process environment.
    ///
    /// # Errors
    ///
    /// [`ConfigError`] when a variable is set but invalid.
    pub fn from_env() -> Result<Self, ConfigError> {
        Self::from_lookup(|key| std::env::var(key).ok())
    }

    /// Reads the configuration through a lookup function, so tests need not
    /// touch the process environment.
    ///
    /// # Errors
    ///
    /// [`ConfigError`] when a variable is set but invalid.
    pub fn from_lookup(lookup: impl Fn(&str) -> Option<String>) -> Result<Self, ConfigError> {
        let address = lookup("FONTARIUM_ADDRESS")
            .unwrap_or_else(|| "127.0.0.1:3000".to_owned())
            .parse()
            .map_err(|error: std::net::AddrParseError| ConfigError {
                variable: "FONTARIUM_ADDRESS",
                reason: error.to_string(),
            })?;
        let flag = |name: &str| {
            lookup(name).is_some_and(|value| matches!(value.as_str(), "1" | "true" | "yes"))
        };
        let github = match (lookup("GITHUB_CLIENT_ID"), lookup("GITHUB_CLIENT_SECRET")) {
            (None, None) => None,
            (Some(client_id), Some(client_secret)) => {
                let base =
                    lookup("FONTARIUM_PUBLIC_URL").unwrap_or_else(|| format!("http://{address}"));
                Some(GitHubCredentials {
                    client_id,
                    client_secret,
                    redirect_url: format!("{}/auth/github/callback", base.trim_end_matches('/')),
                })
            }
            (Some(_), None) => {
                return Err(ConfigError {
                    variable: "GITHUB_CLIENT_SECRET",
                    reason: "it is required when GITHUB_CLIENT_ID is set".into(),
                });
            }
            (None, Some(_)) => {
                return Err(ConfigError {
                    variable: "GITHUB_CLIENT_ID",
                    reason: "it is required when GITHUB_CLIENT_SECRET is set".into(),
                });
            }
        };
        Ok(Self {
            github,
            dev_login: flag("FONTARIUM_DEV_LOGIN"),
            secure_cookies: flag("FONTARIUM_SECURE_COOKIES"),
            address,
            data_dir: lookup("FONTARIUM_DATA_DIR").map_or_else(|| "data".into(), PathBuf::from),
            web_dir: lookup("FONTARIUM_WEB_DIR")
                .map_or_else(|| "web/dist/client".into(), PathBuf::from),
        })
    }

    /// Path of the SQLite database file.
    pub fn database_path(&self) -> PathBuf {
        self.data_dir.join("fontarium.db")
    }

    /// Directory where font files are stored by hash.
    pub fn files_dir(&self) -> PathBuf {
        self.data_dir.join("fonts")
    }
}
