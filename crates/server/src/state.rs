//! Shared application state.

use std::sync::Arc;

use sqlx::SqlitePool;

use crate::Config;
use crate::auth::{FakeProvider, GitHubProvider, OAuthProvider};
use crate::blobs::{BlobStore, DiskBlobStore};
use crate::collections::CollectionRepo;
use crate::licensing::{DefaultLicensePolicy, LicensePolicy};
use crate::repo::{FontRepo, ShareRepo};

/// What every handler can reach: the database and the configuration.
/// Cheap to clone.
#[derive(Clone)]
pub struct AppState {
    inner: Arc<Inner>,
}

struct Inner {
    db: SqlitePool,
    config: Config,
    blobs: Arc<dyn BlobStore>,
    provider: Option<Arc<dyn OAuthProvider>>,
}

impl AppState {
    /// Bundles the pool and configuration, storing files on disk under the
    /// data directory.
    pub fn new(db: SqlitePool, config: Config) -> Self {
        let blobs = Arc::new(DiskBlobStore::new(config.files_dir()));
        Self::with_blobs(db, config, blobs)
    }

    /// Bundles the pool, configuration and a specific file store.
    pub fn with_blobs(db: SqlitePool, config: Config, blobs: Arc<dyn BlobStore>) -> Self {
        let provider = sign_in_provider(&config);
        Self {
            inner: Arc::new(Inner {
                db,
                config,
                blobs,
                provider,
            }),
        }
    }

    /// The sign-in provider, if sign-in is available.
    pub fn provider(&self) -> Option<Arc<dyn OAuthProvider>> {
        self.inner.provider.clone()
    }

    /// The file store.
    pub fn blobs(&self) -> &dyn BlobStore {
        self.inner.blobs.as_ref()
    }

    /// The fonts repository.
    pub fn fonts(&self) -> FontRepo {
        FontRepo::new(self.inner.db.clone())
    }

    /// The publish policy.
    pub fn license_policy(&self) -> &dyn LicensePolicy {
        &DefaultLicensePolicy
    }

    /// The collections repository.
    pub fn collections(&self) -> CollectionRepo {
        CollectionRepo::new(self.inner.db.clone())
    }

    /// The shares repository.
    pub fn shares(&self) -> ShareRepo {
        ShareRepo::new(self.inner.db.clone())
    }

    /// The connection pool.
    pub fn db(&self) -> &SqlitePool {
        &self.inner.db
    }

    /// The configuration.
    pub fn config(&self) -> &Config {
        &self.inner.config
    }
}

/// Picks the sign-in provider: GitHub when configured, the development one
/// when enabled, none otherwise.
fn sign_in_provider(config: &Config) -> Option<Arc<dyn OAuthProvider>> {
    if let Some(credentials) = &config.github {
        match GitHubProvider::new(credentials.clone()) {
            Ok(provider) => return Some(Arc::new(provider)),
            Err(error) => tracing::error!(?error, "GitHub sign-in could not start"),
        }
    }
    config
        .dev_login
        .then(|| Arc::new(FakeProvider) as Arc<dyn OAuthProvider>)
}
