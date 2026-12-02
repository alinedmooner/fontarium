//! Configuration from environment variables.
#![allow(clippy::unwrap_used, missing_docs)]

use std::collections::HashMap;
use std::path::PathBuf;

use server::Config;

fn from(pairs: &[(&str, &str)]) -> Result<Config, server::ConfigError> {
    let vars: HashMap<String, String> = pairs
        .iter()
        .map(|(key, value)| ((*key).to_owned(), (*value).to_owned()))
        .collect();
    Config::from_lookup(|key| vars.get(key).cloned())
}

#[test]
fn has_local_defaults() {
    let config = from(&[]).unwrap();
    assert_eq!(config.address.to_string(), "127.0.0.1:3000");
    assert_eq!(config.data_dir, PathBuf::from("data"));
    assert_eq!(config.web_dir, PathBuf::from("web/dist/client"));
    assert_eq!(config.database_path(), PathBuf::from("data/fontarium.db"));
    assert_eq!(config.github, None);
    assert!(!config.dev_login);
    assert!(!config.secure_cookies);
}

#[test]
fn reads_sign_in_settings() {
    let config = from(&[
        ("GITHUB_CLIENT_ID", "id"),
        ("GITHUB_CLIENT_SECRET", "secret"),
        ("FONTARIUM_PUBLIC_URL", "https://fontarium.test"),
        ("FONTARIUM_DEV_LOGIN", "1"),
        ("FONTARIUM_SECURE_COOKIES", "true"),
    ])
    .unwrap();
    let github = config.github.unwrap();
    assert_eq!(github.client_id, "id");
    assert_eq!(
        github.redirect_url,
        "https://fontarium.test/auth/github/callback"
    );
    assert!(config.dev_login);
    assert!(config.secure_cookies);
}

#[test]
fn needs_both_github_credentials() {
    let error = from(&[("GITHUB_CLIENT_ID", "id")]).unwrap_err();
    assert!(error.to_string().contains("GITHUB_CLIENT_SECRET"));
}

#[test]
fn reads_overrides() {
    let config = from(&[
        ("FONTARIUM_ADDRESS", "0.0.0.0:8080"),
        ("FONTARIUM_DATA_DIR", "/srv/fontarium"),
        ("FONTARIUM_WEB_DIR", "/srv/web"),
    ])
    .unwrap();
    assert_eq!(config.address.to_string(), "0.0.0.0:8080");
    assert_eq!(
        config.database_path(),
        PathBuf::from("/srv/fontarium/fontarium.db")
    );
    assert_eq!(config.web_dir, PathBuf::from("/srv/web"));
}

#[test]
fn rejects_a_bad_address() {
    let error = from(&[("FONTARIUM_ADDRESS", "not an address")]).unwrap_err();
    assert!(error.to_string().contains("FONTARIUM_ADDRESS"));
}
