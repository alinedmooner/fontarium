//! Collections repository: named, ordered groups of an account's fonts.

use sqlx::SqlitePool;

/// A collection with its fonts in order.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Collection {
    /// Collection id.
    pub id: String,
    /// Name.
    pub name: String,
    /// ISO-8601 creation time.
    pub created_at: String,
    /// Font ids, in the order they were added.
    pub font_ids: Vec<String>,
}

/// Collections in SQLite. Every method is scoped to an owner, so one account
/// can never read or change another's collections.
#[derive(Clone)]
pub struct CollectionRepo {
    db: SqlitePool,
}

/// A collection row before its fonts are attached.
#[derive(sqlx::FromRow)]
struct Row {
    id: String,
    name: String,
    created_at: String,
}

impl CollectionRepo {
    /// Wraps a pool.
    pub fn new(db: SqlitePool) -> Self {
        Self { db }
    }

    /// The owner's collections by name, each with its fonts.
    pub async fn list(&self, owner: &str) -> sqlx::Result<Vec<Collection>> {
        let rows: Vec<Row> = sqlx::query_as(
            "SELECT id, name, created_at FROM collections WHERE owner = ? \
             ORDER BY name COLLATE NOCASE, created_at",
        )
        .bind(owner)
        .fetch_all(&self.db)
        .await?;
        let members: Vec<(String, String)> = sqlx::query_as(
            "SELECT cf.collection_id, cf.font_id FROM collection_fonts cf \
             JOIN collections c ON c.id = cf.collection_id \
             WHERE c.owner = ? ORDER BY cf.position",
        )
        .bind(owner)
        .fetch_all(&self.db)
        .await?;
        Ok(rows
            .into_iter()
            .map(|row| Collection {
                font_ids: members
                    .iter()
                    .filter(|(collection, _)| *collection == row.id)
                    .map(|(_, font)| font.clone())
                    .collect(),
                id: row.id,
                name: row.name,
                created_at: row.created_at,
            })
            .collect())
    }

    /// One of the owner's collections.
    pub async fn get(&self, owner: &str, id: &str) -> sqlx::Result<Option<Collection>> {
        Ok(self
            .list(owner)
            .await?
            .into_iter()
            .find(|collection| collection.id == id))
    }

    /// Creates an empty collection and returns its id.
    pub async fn create(&self, owner: &str, name: &str) -> sqlx::Result<String> {
        let id = uuid::Uuid::new_v4().simple().to_string();
        sqlx::query(
            "INSERT INTO collections (id, owner, name, created_at) \
             VALUES (?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))",
        )
        .bind(&id)
        .bind(owner)
        .bind(name)
        .execute(&self.db)
        .await?;
        Ok(id)
    }

    /// Renames a collection. Returns whether it exists for this owner.
    pub async fn rename(&self, owner: &str, id: &str, name: &str) -> sqlx::Result<bool> {
        let done = sqlx::query("UPDATE collections SET name = ? WHERE id = ? AND owner = ?")
            .bind(name)
            .bind(id)
            .bind(owner)
            .execute(&self.db)
            .await?;
        Ok(done.rows_affected() == 1)
    }

    /// Deletes a collection. Returns whether it existed for this owner.
    pub async fn delete(&self, owner: &str, id: &str) -> sqlx::Result<bool> {
        let done = sqlx::query("DELETE FROM collections WHERE id = ? AND owner = ?")
            .bind(id)
            .bind(owner)
            .execute(&self.db)
            .await?;
        Ok(done.rows_affected() == 1)
    }

    /// Adds one of the owner's fonts at the end of one of their collections.
    /// Adding a font twice keeps its place. Returns false when either the
    /// collection or the font is not the owner's.
    pub async fn add_font(&self, owner: &str, id: &str, font_id: &str) -> sqlx::Result<bool> {
        let mut tx = self.db.begin().await?;
        let owned: Option<(i64,)> = sqlx::query_as(
            "SELECT 1 FROM collections c JOIN fonts f ON f.id = ? \
             WHERE c.id = ? AND c.owner = ? AND f.owner = ?",
        )
        .bind(font_id)
        .bind(id)
        .bind(owner)
        .bind(owner)
        .fetch_optional(&mut *tx)
        .await?;
        if owned.is_none() {
            return Ok(false);
        }
        sqlx::query(
            "INSERT INTO collection_fonts (collection_id, font_id, position) \
             SELECT ?, ?, COALESCE(MAX(position), 0) + 1 FROM collection_fonts \
             WHERE collection_id = ? \
             ON CONFLICT (collection_id, font_id) DO NOTHING",
        )
        .bind(id)
        .bind(font_id)
        .bind(id)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(true)
    }

    /// Takes a font out of one of the owner's collections. Returns false when
    /// the collection is not the owner's.
    pub async fn remove_font(&self, owner: &str, id: &str, font_id: &str) -> sqlx::Result<bool> {
        let owned: Option<(i64,)> =
            sqlx::query_as("SELECT 1 FROM collections WHERE id = ? AND owner = ?")
                .bind(id)
                .bind(owner)
                .fetch_optional(&self.db)
                .await?;
        if owned.is_none() {
            return Ok(false);
        }
        sqlx::query("DELETE FROM collection_fonts WHERE collection_id = ? AND font_id = ?")
            .bind(id)
            .bind(font_id)
            .execute(&self.db)
            .await?;
        Ok(true)
    }
}
