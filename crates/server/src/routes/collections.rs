//! `/api/collections`: an account's collections. Signed-in only.

use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use serde::{Deserialize, Serialize};

use crate::collections::Collection;
use crate::owner::Owner;
use crate::{ApiError, AppState};

/// Longest collection name, in characters.
const MAX_NAME: usize = 80;

/// A collection as the API describes it.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct CollectionResource {
    /// Collection id.
    pub id: String,
    /// Name.
    pub name: String,
    /// ISO-8601 creation time.
    pub created_at: String,
    /// Server font ids, in the order they were added.
    pub font_ids: Vec<String>,
}

impl From<Collection> for CollectionResource {
    fn from(collection: Collection) -> Self {
        Self {
            id: collection.id,
            name: collection.name,
            created_at: collection.created_at,
            font_ids: collection.font_ids,
        }
    }
}

/// Body of `POST` and `PATCH /api/collections`.
#[derive(Debug, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct CollectionInput {
    /// Name, 1 to 80 characters after trimming.
    pub name: String,
}

/// The account owner of a request, or a 401 for anonymous visitors.
fn account(owner: Owner) -> Result<String, ApiError> {
    if owner.0.starts_with("user:") {
        Ok(owner.0)
    } else {
        Err(ApiError::Unauthorized {
            code: "sign-in-required",
            message: "Sign in to keep collections.".into(),
        })
    }
}

/// Trims and checks a name.
fn clean_name(input: &CollectionInput) -> Result<String, ApiError> {
    let name = input.name.trim();
    if name.is_empty() || name.chars().count() > MAX_NAME {
        return Err(ApiError::Unprocessable {
            code: "invalid-name",
            message: "Name the collection in 1 to 80 characters.".into(),
        });
    }
    Ok(name.to_owned())
}

/// `GET /api/collections`.
pub async fn list(
    State(state): State<AppState>,
    owner: Owner,
) -> Result<Json<Vec<CollectionResource>>, ApiError> {
    let owner = account(owner)?;
    let collections = state.collections().list(&owner).await?;
    Ok(Json(collections.into_iter().map(Into::into).collect()))
}

/// `POST /api/collections`.
pub async fn create(
    State(state): State<AppState>,
    owner: Owner,
    Json(input): Json<CollectionInput>,
) -> Result<(StatusCode, Json<CollectionResource>), ApiError> {
    let owner = account(owner)?;
    let name = clean_name(&input)?;
    let repo = state.collections();
    let id = repo.create(&owner, &name).await?;
    let created = repo.get(&owner, &id).await?.ok_or(ApiError::NotFound)?;
    Ok((StatusCode::CREATED, Json(created.into())))
}

/// `PATCH /api/collections/{id}`: renames.
pub async fn rename(
    State(state): State<AppState>,
    owner: Owner,
    Path(id): Path<String>,
    Json(input): Json<CollectionInput>,
) -> Result<Json<CollectionResource>, ApiError> {
    let owner = account(owner)?;
    let name = clean_name(&input)?;
    let repo = state.collections();
    if !repo.rename(&owner, &id, &name).await? {
        return Err(ApiError::NotFound);
    }
    let renamed = repo.get(&owner, &id).await?.ok_or(ApiError::NotFound)?;
    Ok(Json(renamed.into()))
}

/// `DELETE /api/collections/{id}`.
pub async fn delete(
    State(state): State<AppState>,
    owner: Owner,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    let owner = account(owner)?;
    if state.collections().delete(&owner, &id).await? {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(ApiError::NotFound)
    }
}

/// `PUT /api/collections/{id}/fonts/{font_id}`: adds a font.
pub async fn add_font(
    State(state): State<AppState>,
    owner: Owner,
    Path((id, font_id)): Path<(String, String)>,
) -> Result<StatusCode, ApiError> {
    let owner = account(owner)?;
    if state.collections().add_font(&owner, &id, &font_id).await? {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(ApiError::NotFound)
    }
}

/// `DELETE /api/collections/{id}/fonts/{font_id}`: removes a font.
pub async fn remove_font(
    State(state): State<AppState>,
    owner: Owner,
    Path((id, font_id)): Path<(String, String)>,
) -> Result<StatusCode, ApiError> {
    let owner = account(owner)?;
    if state
        .collections()
        .remove_font(&owner, &id, &font_id)
        .await?
    {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(ApiError::NotFound)
    }
}
