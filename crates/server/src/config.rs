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

/// Server configuration.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Config {
    /// Address to listen on (`FONTARIUM_ADDRESS`, default `127.0.0.1:3000`).
    pub address: SocketAddr,
    /// Directory for the database and stored fonts (`FONTARIUM_DATA_DIR`, default `data`).
    pub data_dir: PathBuf,
    /// Built web app to serve (`FONTARIUM_WEB_DIR`, default `web/dist/client`).
    pub web_dir: PathBuf,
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
        Ok(Self {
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
