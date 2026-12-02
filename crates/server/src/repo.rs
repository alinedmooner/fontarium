//! Data access for fonts (repository pattern). All SQL lives here.

use serde::Serialize;
use sqlx::SqlitePool;

use font_pipeline::ContentHash;

/// Builds a static SQL string that selects a font joined with its file,
/// followed by `$rest`. Static strings keep SQLx's injection guard happy.
macro_rules! select_font {
    ($rest:literal) => {
        concat!(
            "SELECT f.id, f.sha256, f.owner, f.family, f.style, f.info_json, f.visibility, ",
            "f.created_at, f.file_name, ff.size, ff.format, ff.woff2_size ",
            "FROM fonts f JOIN font_files ff ON ff.sha256 = f.sha256 ",
            $rest
        )
    };
}

/// Current time as ISO-8601 UTC with milliseconds, computed by SQLite.
macro_rules! now {
    () => {
        "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"
    };
}

/// A font row joined with its file.
#[derive(Debug, Clone, sqlx::FromRow)]
pub struct FontRow {
    /// Font id.
    pub id: String,
    /// Content hash of the uploaded file.
    pub sha256: String,
    /// Owner id.
    pub owner: String,
    /// Family name.
    pub family: String,
    /// Style name.
    pub style: String,
    /// Full `FontInfo` as JSON.
    pub info_json: String,
    /// `private` or `public`.
    pub visibility: String,
    /// ISO-8601 creation time.
    pub created_at: String,
    /// Uploaded file name.
    pub file_name: String,
    /// Uploaded file size in bytes.
    pub size: i64,
    /// Uploaded format: `ttf`, `otf`, `woff` or `woff2`.
    pub format: String,
    /// WOFF2 size in bytes.
    pub woff2_size: i64,
}

/// A font to record after the pipeline accepted it.
#[derive(Debug)]
pub struct NewFont<'a> {
    /// New font id.
    pub id: &'a str,
    /// Content hash.
    pub hash: &'a ContentHash,
    /// Owner id.
    pub owner: &'a str,
    /// Uploaded file name.
    pub file_name: &'a str,
    /// Uploaded file size.
    pub size: usize,
    /// Uploaded format.
    pub format: &'a str,
    /// WOFF2 size.
    pub woff2_size: usize,
    /// Family name.
    pub family: &'a str,
    /// Style name.
    pub style: &'a str,
    /// `FontInfo` as JSON.
    pub info_json: &'a str,
}

/// Fonts and their files in SQLite.
#[derive(Clone)]
pub struct FontRepo {
    db: SqlitePool,
}

/// Outcome of [`FontRepo::insert`].
#[derive(Debug, Serialize, PartialEq, Eq)]
pub enum Inserted {
    /// A new font row was created.
    Created,
    /// The owner already had this file; nothing changed.
    Existing,
}

impl FontRepo {
    /// Wraps a pool.
    pub fn new(db: SqlitePool) -> Self {
        Self { db }
    }

    /// The owner's font for a file, if they uploaded it before.
    pub async fn find_by_hash(
        &self,
        owner: &str,
        hash: &ContentHash,
    ) -> sqlx::Result<Option<FontRow>> {
        sqlx::query_as(select_font!("WHERE f.owner = ? AND f.sha256 = ?"))
            .bind(owner)
            .bind(hash.as_str())
            .fetch_optional(&self.db)
            .await
    }

    /// Records the file (once per hash) and the owner's font, in one transaction.
    pub async fn insert(&self, font: &NewFont<'_>) -> anyhow::Result<Inserted> {
        let mut tx = self.db.begin().await?;
        sqlx::query(concat!(
            "INSERT INTO font_files (sha256, size, format, woff2_size, created_at) ",
            "VALUES (?, ?, ?, ?, ",
            now!(),
            ") ON CONFLICT (sha256) DO NOTHING"
        ))
        .bind(font.hash.as_str())
        .bind(i64::try_from(font.size)?)
        .bind(font.format)
        .bind(i64::try_from(font.woff2_size)?)
        .execute(&mut *tx)
        .await?;
        let result = sqlx::query(concat!(
            "INSERT INTO fonts (id, sha256, owner, family, style, info_json, file_name, created_at) ",
            "VALUES (?, ?, ?, ?, ?, ?, ?, ",
            now!(),
            ") ON CONFLICT (owner, sha256) DO NOTHING"
        ))
        .bind(font.id)
        .bind(font.hash.as_str())
        .bind(font.owner)
        .bind(font.family)
        .bind(font.style)
        .bind(font.info_json)
        .bind(font.file_name)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(if result.rows_affected() == 1 {
            Inserted::Created
        } else {
            Inserted::Existing
        })
    }

    /// The owner's fonts, newest first.
    pub async fn list(&self, owner: &str) -> sqlx::Result<Vec<FontRow>> {
        sqlx::query_as(select_font!(
            "WHERE f.owner = ? ORDER BY f.created_at DESC, f.rowid DESC"
        ))
        .bind(owner)
        .fetch_all(&self.db)
        .await
    }

    /// One of the owner's fonts.
    pub async fn get(&self, owner: &str, id: &str) -> sqlx::Result<Option<FontRow>> {
        sqlx::query_as(select_font!("WHERE f.owner = ? AND f.id = ?"))
            .bind(owner)
            .bind(id)
            .fetch_optional(&self.db)
            .await
    }

    /// Deletes one of the owner's fonts. When no font uses its file any more,
    /// the file row goes too and its hash is returned so the caller can delete
    /// the stored files.
    pub async fn delete(&self, owner: &str, id: &str) -> sqlx::Result<Deleted> {
        let mut tx = self.db.begin().await?;
        let hash: Option<(String,)> =
            sqlx::query_as("DELETE FROM fonts WHERE owner = ? AND id = ? RETURNING sha256")
                .bind(owner)
                .bind(id)
                .fetch_optional(&mut *tx)
                .await?;
        let Some((hash,)) = hash else {
            return Ok(Deleted::NotFound);
        };
        let orphan = sqlx::query(
            "DELETE FROM font_files WHERE sha256 = ? \
             AND NOT EXISTS (SELECT 1 FROM fonts WHERE sha256 = ?)",
        )
        .bind(&hash)
        .bind(&hash)
        .execute(&mut *tx)
        .await?
        .rows_affected()
            == 1;
        tx.commit().await?;
        Ok(if orphan {
            Deleted::LastUse(hash)
        } else {
            Deleted::StillUsed
        })
    }

    /// Sets a font's visibility, recording who declared the right to
    /// redistribute it. Returns whether the owner has that font.
    pub async fn set_visibility(
        &self,
        owner: &str,
        id: &str,
        visibility: &str,
        declared_by: Option<&str>,
    ) -> sqlx::Result<bool> {
        let done = sqlx::query(
            "UPDATE fonts SET visibility = ?, \
             rights_declared_by = COALESCE(?, rights_declared_by), \
             rights_declared_at = CASE WHEN ? IS NULL THEN rights_declared_at \
                 ELSE strftime('%Y-%m-%dT%H:%M:%fZ', 'now') END \
             WHERE owner = ? AND id = ?",
        )
        .bind(visibility)
        .bind(declared_by)
        .bind(declared_by)
        .bind(owner)
        .bind(id)
        .execute(&self.db)
        .await?;
        Ok(done.rows_affected() == 1)
    }

    /// Published fonts, newest first.
    pub async fn public(&self) -> sqlx::Result<Vec<FontRow>> {
        sqlx::query_as(select_font!(
            "WHERE f.visibility = 'public' ORDER BY f.created_at DESC, f.rowid DESC"
        ))
        .fetch_all(&self.db)
        .await
    }

    /// Takes a file down: it can no longer be uploaded or published, and
    /// every font using it becomes private.
    pub async fn block(&self, hash: &ContentHash, reason: &str) -> sqlx::Result<()> {
        let mut tx = self.db.begin().await?;
        sqlx::query(
            "INSERT INTO blocked_hashes (sha256, reason, created_at) \
             VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) \
             ON CONFLICT (sha256) DO UPDATE SET reason = excluded.reason",
        )
        .bind(hash.as_str())
        .bind(reason)
        .execute(&mut *tx)
        .await?;
        sqlx::query("UPDATE fonts SET visibility = 'private' WHERE sha256 = ?")
            .bind(hash.as_str())
            .execute(&mut *tx)
            .await?;
        tx.commit().await
    }

    /// Whether a file was taken down.
    pub async fn is_blocked(&self, hash: &ContentHash) -> sqlx::Result<bool> {
        let found: Option<(i64,)> = sqlx::query_as("SELECT 1 FROM blocked_hashes WHERE sha256 = ?")
            .bind(hash.as_str())
            .fetch_optional(&self.db)
            .await?;
        Ok(found.is_some())
    }

    /// Moves everything an anonymous browser owns to an account: fonts the
    /// account does not have yet, and shares. Fonts the account already has
    /// are dropped from the anonymous owner. One transaction.
    pub async fn claim(&self, anonymous: &str, account: &str) -> sqlx::Result<()> {
        let mut tx = self.db.begin().await?;
        sqlx::query(
            "UPDATE fonts SET owner = ? WHERE owner = ? \
             AND sha256 NOT IN (SELECT sha256 FROM fonts WHERE owner = ?)",
        )
        .bind(account)
        .bind(anonymous)
        .bind(account)
        .execute(&mut *tx)
        .await?;
        sqlx::query("DELETE FROM fonts WHERE owner = ?")
            .bind(anonymous)
            .execute(&mut *tx)
            .await?;
        sqlx::query("UPDATE shares SET owner = ? WHERE owner = ?")
            .bind(account)
            .bind(anonymous)
            .execute(&mut *tx)
            .await?;
        tx.commit().await
    }

    /// Whether a file is recorded.
    pub async fn file_exists(&self, hash: &ContentHash) -> sqlx::Result<bool> {
        let row: Option<(i64,)> = sqlx::query_as("SELECT 1 FROM font_files WHERE sha256 = ?")
            .bind(hash.as_str())
            .fetch_optional(&self.db)
            .await?;
        Ok(row.is_some())
    }
}

/// Outcome of [`FontRepo::delete`].
#[derive(Debug, PartialEq, Eq)]
pub enum Deleted {
    /// No such font for this owner.
    NotFound,
    /// Deleted; another owner still uses the file.
    StillUsed,
    /// Deleted, and it was the last use of the file with this hash.
    LastUse(String),
}

/// A stored share.
#[derive(Debug, Clone, sqlx::FromRow)]
pub struct ShareRow {
    /// Secret slug.
    pub slug: String,
    /// Owner id, used to resolve the owner's fonts.
    pub owner: String,
    /// `pairing` or `comparison`.
    pub kind: String,
    /// What the share shows, as JSON.
    pub payload_json: String,
    /// ISO-8601 creation time.
    pub created_at: String,
}

/// Share links in SQLite.
#[derive(Clone)]
pub struct ShareRepo {
    db: SqlitePool,
}

impl ShareRepo {
    /// Wraps a pool.
    pub fn new(db: SqlitePool) -> Self {
        Self { db }
    }

    /// Records a share.
    pub async fn insert(
        &self,
        slug: &str,
        owner: &str,
        kind: &str,
        payload_json: &str,
    ) -> sqlx::Result<()> {
        sqlx::query(concat!(
            "INSERT INTO shares (slug, owner, kind, payload_json, created_at) VALUES (?, ?, ?, ?, ",
            now!(),
            ")"
        ))
        .bind(slug)
        .bind(owner)
        .bind(kind)
        .bind(payload_json)
        .execute(&self.db)
        .await?;
        Ok(())
    }

    /// Looks a share up by slug.
    pub async fn get(&self, slug: &str) -> sqlx::Result<Option<ShareRow>> {
        sqlx::query_as(
            "SELECT slug, owner, kind, payload_json, created_at FROM shares WHERE slug = ?",
        )
        .bind(slug)
        .fetch_optional(&self.db)
        .await
    }
}
