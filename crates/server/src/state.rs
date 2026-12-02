//! Shared application state.

use std::sync::Arc;

use sqlx::SqlitePool;

use crate::Config;

/// What every handler can reach: the database and the configuration.
/// Cheap to clone.
#[derive(Clone)]
pub struct AppState {
    inner: Arc<Inner>,
}

struct Inner {
    db: SqlitePool,
    config: Config,
}

impl AppState {
    /// Bundles the pool and configuration.
    pub fn new(db: SqlitePool, config: Config) -> Self {
        Self {
            inner: Arc::new(Inner { db, config }),
        }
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
