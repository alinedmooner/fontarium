//! Shared application state.

use std::sync::Arc;

use sqlx::SqlitePool;

use crate::Config;
use crate::blobs::{BlobStore, DiskBlobStore};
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
        Self {
            inner: Arc::new(Inner { db, config, blobs }),
        }
    }

    /// The file store.
    pub fn blobs(&self) -> &dyn BlobStore {
        self.inner.blobs.as_ref()
    }

    /// The fonts repository.
    pub fn fonts(&self) -> FontRepo {
        FontRepo::new(self.inner.db.clone())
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
