//! Storage for font files, addressed by content hash.
//!
//! [`BlobStore`] is a strategy: [`DiskBlobStore`] today, an S3-compatible
//! store (R2) when the app is deployed. Callers depend only on the trait.

use std::future::Future;
use std::io;
use std::path::{Path, PathBuf};
use std::pin::Pin;

use font_pipeline::ContentHash;

/// A boxed future, so the trait can be used as `dyn BlobStore`.
pub type BoxFuture<'a, T> = Pin<Box<dyn Future<Output = T> + Send + 'a>>;

/// Which file of a font: the sanitized font or its WOFF2.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BlobKind {
    /// Sanitized font with TrueType outlines.
    TrueType,
    /// Sanitized font with CFF or CFF2 outlines.
    OpenType,
    /// The served WOFF2.
    Woff2,
}

impl BlobKind {
    /// File extension.
    pub fn extension(self) -> &'static str {
        match self {
            Self::TrueType => "ttf",
            Self::OpenType => "otf",
            Self::Woff2 => "woff2",
        }
    }

    /// `Content-Type` to serve the file with.
    pub fn content_type(self) -> &'static str {
        match self {
            Self::TrueType => "font/ttf",
            Self::OpenType => "font/otf",
            Self::Woff2 => "font/woff2",
        }
    }

    /// The kind for a sanitized sfnt, from its signature.
    pub fn for_sfnt(sfnt: &[u8]) -> Self {
        if sfnt.starts_with(b"OTTO") {
            Self::OpenType
        } else {
            Self::TrueType
        }
    }
}

/// Content-addressed file storage. Files never change once written, so a
/// second write of the same hash and kind is a no-op in effect.
pub trait BlobStore: Send + Sync {
    /// Stores a file.
    fn put<'a>(
        &'a self,
        hash: &'a ContentHash,
        kind: BlobKind,
        bytes: Vec<u8>,
    ) -> BoxFuture<'a, io::Result<()>>;

    /// Reads a file, or `None` when it is not stored.
    fn get<'a>(
        &'a self,
        hash: &'a ContentHash,
        kind: BlobKind,
    ) -> BoxFuture<'a, io::Result<Option<Vec<u8>>>>;

    /// Whether a file is stored.
    fn exists<'a>(
        &'a self,
        hash: &'a ContentHash,
        kind: BlobKind,
    ) -> BoxFuture<'a, io::Result<bool>>;

    /// Deletes a file. Missing files are not an error.
    fn delete<'a>(&'a self, hash: &'a ContentHash, kind: BlobKind)
    -> BoxFuture<'a, io::Result<()>>;
}

/// [`BlobStore`] on the local disk: `<root>/<first two hex digits>/<hash>.<ext>`.
///
/// Writes go to a temporary file in the same directory and are renamed into
/// place, so a crash never leaves a half-written font.
#[derive(Debug, Clone)]
pub struct DiskBlobStore {
    root: PathBuf,
}

impl DiskBlobStore {
    /// Stores files under `root`.
    pub fn new(root: impl Into<PathBuf>) -> Self {
        Self { root: root.into() }
    }

    /// Where a file lives. Safe by construction: a [`ContentHash`] is only hex.
    pub fn path(&self, hash: &ContentHash, kind: BlobKind) -> PathBuf {
        self.root
            .join(hash.shard())
            .join(format!("{hash}.{}", kind.extension()))
    }
}

/// Writes `bytes` to `path` through a temporary file and a rename.
async fn write_atomically(path: &Path, bytes: Vec<u8>) -> io::Result<()> {
    let dir = path
        .parent()
        .ok_or_else(|| io::Error::other("blob path has no parent"))?;
    tokio::fs::create_dir_all(dir).await?;
    let temporary = path.with_extension(format!("tmp-{}", std::process::id()));
    tokio::fs::write(&temporary, bytes).await?;
    tokio::fs::rename(&temporary, path).await
}

impl BlobStore for DiskBlobStore {
    fn put<'a>(
        &'a self,
        hash: &'a ContentHash,
        kind: BlobKind,
        bytes: Vec<u8>,
    ) -> BoxFuture<'a, io::Result<()>> {
        Box::pin(async move { write_atomically(&self.path(hash, kind), bytes).await })
    }

    fn get<'a>(
        &'a self,
        hash: &'a ContentHash,
        kind: BlobKind,
    ) -> BoxFuture<'a, io::Result<Option<Vec<u8>>>> {
        Box::pin(async move {
            match tokio::fs::read(self.path(hash, kind)).await {
                Ok(bytes) => Ok(Some(bytes)),
                Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
                Err(error) => Err(error),
            }
        })
    }

    fn exists<'a>(
        &'a self,
        hash: &'a ContentHash,
        kind: BlobKind,
    ) -> BoxFuture<'a, io::Result<bool>> {
        Box::pin(async move { tokio::fs::try_exists(self.path(hash, kind)).await })
    }

    fn delete<'a>(
        &'a self,
        hash: &'a ContentHash,
        kind: BlobKind,
    ) -> BoxFuture<'a, io::Result<()>> {
        Box::pin(async move {
            match tokio::fs::remove_file(self.path(hash, kind)).await {
                Err(error) if error.kind() != io::ErrorKind::NotFound => Err(error),
                _ => Ok(()),
            }
        })
    }
}
