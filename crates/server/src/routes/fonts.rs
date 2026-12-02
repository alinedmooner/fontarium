//! `/api/fonts`: upload, list, read and delete the visitor's fonts.

use std::time::Duration;

use axum::Json;
use axum::extract::{Multipart, Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use font_pipeline::{ContentHash, ProcessedFont, Upload};
use serde::Serialize;

use crate::blobs::BlobKind;
use crate::licensing::PublishRequest;
use crate::owner::Owner;
use crate::repo::{Deleted, FontRow, Inserted, NewFont};
use crate::{ApiError, AppState};

/// Longest the pipeline may run for one upload.
const PIPELINE_TIMEOUT: Duration = Duration::from_secs(30);

/// A stored font as the API describes it.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct FontResource {
    /// Font id.
    pub id: String,
    /// SHA-256 of the uploaded file; the same id the browser computes.
    pub hash: String,
    /// Family name.
    pub family: String,
    /// Style name.
    pub style: String,
    /// Uploaded format.
    pub format: String,
    /// Uploaded file name.
    pub file_name: String,
    /// Uploaded file size in bytes.
    pub size: i64,
    /// WOFF2 size in bytes.
    pub woff2_size: i64,
    /// Where to load the WOFF2 from.
    pub woff2_url: String,
    /// `private` or `public`.
    pub visibility: String,
    /// ISO-8601 creation time.
    pub created_at: String,
    /// Metadata read from the sanitized font.
    #[cfg_attr(
        feature = "ts",
        ts(type = "import('../../font-meta/generated/FontInfo').FontInfo")
    )]
    pub info: serde_json::Value,
}

impl TryFrom<FontRow> for FontResource {
    type Error = ApiError;

    fn try_from(row: FontRow) -> Result<Self, Self::Error> {
        Ok(Self {
            woff2_url: format!("/files/{}.woff2", row.sha256),
            info: serde_json::from_str(&row.info_json).map_err(anyhow::Error::from)?,
            id: row.id,
            hash: row.sha256,
            family: row.family,
            style: row.style,
            format: row.format,
            file_name: row.file_name,
            size: row.size,
            woff2_size: row.woff2_size,
            visibility: row.visibility,
            created_at: row.created_at,
        })
    }
}

/// Reads the `file` field of the multipart body.
async fn read_file(mut multipart: Multipart) -> Result<(String, Vec<u8>), ApiError> {
    while let Some(field) = multipart.next_field().await.map_err(multipart_error)? {
        if field.name() == Some("file") {
            let name = field.file_name().unwrap_or("font").to_owned();
            let bytes = field.bytes().await.map_err(multipart_error)?;
            return Ok((name, bytes.to_vec()));
        }
    }
    Err(ApiError::Unprocessable {
        code: "missing-file",
        message: "Send the font in a form field named \"file\".".into(),
    })
}

/// Maps multipart failures, keeping "too large" distinct.
fn multipart_error(error: axum::extract::multipart::MultipartError) -> ApiError {
    if error.status() == StatusCode::PAYLOAD_TOO_LARGE {
        ApiError::TooLarge("This file is over the 20 MiB limit for fonts.".into())
    } else {
        ApiError::Unprocessable {
            code: "bad-request",
            message: error.body_text(),
        }
    }
}

/// Runs the pipeline off the async runtime, with a time limit.
async fn process(bytes: Vec<u8>) -> Result<ProcessedFont, ApiError> {
    let work = tokio::task::spawn_blocking(move || Upload::new(bytes)?.sanitize()?.convert());
    match tokio::time::timeout(PIPELINE_TIMEOUT, work).await {
        Ok(Ok(result)) => Ok(result?),
        Ok(Err(join)) => Err(ApiError::Internal(join.into())),
        Err(_) => Err(ApiError::Unprocessable {
            code: "timeout",
            message: "This font took too long to process.".into(),
        }),
    }
}

/// `POST /api/fonts`: upload a font. 201 with the new font, or 200 with the
/// existing one when this visitor already uploaded the same file.
pub async fn upload(
    State(state): State<AppState>,
    Owner(owner): Owner,
    multipart: Multipart,
) -> Result<impl IntoResponse, ApiError> {
    let (file_name, bytes) = read_file(multipart).await?;
    let repo = state.fonts();
    let hash = ContentHash::of(&bytes);
    if repo.is_blocked(&hash).await? {
        return Err(ApiError::Blocked);
    }
    if let Some(existing) = repo.find_by_hash(&owner, &hash).await? {
        return Ok((StatusCode::OK, Json(FontResource::try_from(existing)?)));
    }

    let font = process(bytes).await?;
    let blobs = state.blobs();
    blobs
        .put(
            &font.hash,
            BlobKind::for_sfnt(&font.sfnt),
            font.sfnt.clone(),
        )
        .await?;
    blobs
        .put(&font.hash, BlobKind::Woff2, font.woff2.clone())
        .await?;

    let id = uuid::Uuid::new_v4().simple().to_string();
    let info_json = serde_json::to_string(&font.info).map_err(anyhow::Error::from)?;
    let format = serde_json::to_value(font.format).map_err(anyhow::Error::from)?;
    let inserted = repo
        .insert(&NewFont {
            id: &id,
            hash: &font.hash,
            owner: &owner,
            file_name: &file_name,
            size: font.original_size,
            format: format.as_str().unwrap_or("ttf"),
            woff2_size: font.woff2.len(),
            family: &font.info.family,
            style: &font.info.style,
            info_json: &info_json,
        })
        .await?;
    let row = repo
        .find_by_hash(&owner, &font.hash)
        .await?
        .ok_or_else(|| ApiError::Internal(anyhow::anyhow!("font vanished after insert")))?;
    let status = if inserted == Inserted::Created {
        StatusCode::CREATED
    } else {
        StatusCode::OK
    };
    Ok((status, Json(FontResource::try_from(row)?)))
}

/// `GET /api/fonts`: the visitor's fonts, newest first.
pub async fn list(
    State(state): State<AppState>,
    Owner(owner): Owner,
) -> Result<Json<Vec<FontResource>>, ApiError> {
    let rows = state.fonts().list(&owner).await?;
    Ok(Json(
        rows.into_iter()
            .map(FontResource::try_from)
            .collect::<Result<_, _>>()?,
    ))
}

/// `GET /api/fonts/{id}`: one of the visitor's fonts.
pub async fn get(
    State(state): State<AppState>,
    Owner(owner): Owner,
    Path(id): Path<String>,
) -> Result<Json<FontResource>, ApiError> {
    let row = state
        .fonts()
        .get(&owner, &id)
        .await?
        .ok_or(ApiError::NotFound)?;
    Ok(Json(FontResource::try_from(row)?))
}

/// `DELETE /api/fonts/{id}`: forget one of the visitor's fonts, and its files
/// when nobody else uses them.
pub async fn delete(
    State(state): State<AppState>,
    Owner(owner): Owner,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    match state.fonts().delete(&owner, &id).await? {
        Deleted::NotFound => Err(ApiError::NotFound),
        Deleted::StillUsed => Ok(StatusCode::NO_CONTENT),
        Deleted::LastUse(hash) => {
            if let Some(hash) = ContentHash::parse(&hash) {
                for kind in [BlobKind::TrueType, BlobKind::OpenType, BlobKind::Woff2] {
                    state.blobs().delete(&hash, kind).await?;
                }
            }
            Ok(StatusCode::NO_CONTENT)
        }
    }
}

/// Keeps a download file name to letters, digits and dashes.
pub(crate) fn download_name(family: &str, style: &str) -> String {
    let clean = |value: &str| -> String {
        value
            .split_whitespace()
            .collect::<Vec<_>>()
            .join("")
            .chars()
            .filter(|c| c.is_ascii_alphanumeric() || *c == '-')
            .collect()
    };
    format!("{}-{}.woff2", clean(family), clean(style))
}

/// `GET /api/fonts/{id}/download`: the visitor's own font as a WOFF2 file.
pub async fn download(
    State(state): State<AppState>,
    Owner(owner): Owner,
    Path(id): Path<String>,
) -> Result<axum::response::Response, ApiError> {
    let row = state
        .fonts()
        .get(&owner, &id)
        .await?
        .ok_or(ApiError::NotFound)?;
    let hash = ContentHash::parse(&row.sha256).ok_or(ApiError::NotFound)?;
    let bytes = state
        .blobs()
        .get(&hash, BlobKind::Woff2)
        .await?
        .ok_or(ApiError::NotFound)?;
    let disposition = format!(
        "attachment; filename=\"{}\"",
        download_name(&row.family, &row.style)
    );
    Ok((
        [
            (
                axum::http::header::CONTENT_TYPE,
                BlobKind::Woff2.content_type().to_owned(),
            ),
            (axum::http::header::CONTENT_DISPOSITION, disposition),
        ],
        bytes,
    )
        .into_response())
}

/// Body of `POST /api/fonts/{id}/publish`.
#[derive(Debug, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct PublishInput {
    /// The owner declares the right to redistribute the font.
    #[serde(default)]
    pub declare_rights: bool,
}

/// The parts of the stored metadata the publish policy reads.
#[derive(serde::Deserialize)]
struct PolicyInfo {
    license: PolicyLicense,
    embedding: PolicyEmbedding,
}

#[derive(serde::Deserialize)]
struct PolicyLicense {
    kind: font_meta::LicenseKind,
}

#[derive(serde::Deserialize)]
struct PolicyEmbedding {
    permission: font_meta::EmbeddingPermission,
}

/// The account owner of a request, or a 401 for anonymous visitors.
fn account(owner: Owner) -> Result<String, ApiError> {
    if owner.0.starts_with("user:") {
        Ok(owner.0)
    } else {
        Err(ApiError::Unauthorized {
            code: "sign-in-required",
            message: "Sign in to publish fonts.".into(),
        })
    }
}

/// `POST /api/fonts/{id}/publish`: puts one of the account's fonts in the
/// public gallery, if the licence policy allows it.
pub async fn publish(
    State(state): State<AppState>,
    owner: Owner,
    Path(id): Path<String>,
    Json(input): Json<PublishInput>,
) -> Result<Json<FontResource>, ApiError> {
    let owner = account(owner)?;
    let repo = state.fonts();
    let row = repo.get(&owner, &id).await?.ok_or(ApiError::NotFound)?;
    let info: PolicyInfo = serde_json::from_str(&row.info_json).map_err(anyhow::Error::from)?;
    let hash = ContentHash::parse(&row.sha256).ok_or(ApiError::NotFound)?;
    state.license_policy().decide(&PublishRequest {
        license: info.license.kind,
        embedding: info.embedding.permission,
        rights_declared: input.declare_rights,
        blocked: repo.is_blocked(&hash).await?,
    })?;
    let declared_by =
        (input.declare_rights && !info.license.kind.is_free()).then_some(owner.as_str());
    repo.set_visibility(&owner, &id, "public", declared_by)
        .await?;
    let row = repo.get(&owner, &id).await?.ok_or(ApiError::NotFound)?;
    Ok(Json(FontResource::try_from(row)?))
}

/// `POST /api/fonts/{id}/unpublish`: makes one of the account's fonts private.
pub async fn unpublish(
    State(state): State<AppState>,
    owner: Owner,
    Path(id): Path<String>,
) -> Result<Json<FontResource>, ApiError> {
    let owner = account(owner)?;
    let repo = state.fonts();
    if !repo.set_visibility(&owner, &id, "private", None).await? {
        return Err(ApiError::NotFound);
    }
    let row = repo.get(&owner, &id).await?.ok_or(ApiError::NotFound)?;
    Ok(Json(FontResource::try_from(row)?))
}

/// A published font as the gallery shows it: what is needed to render it and
/// its licence, nothing about who uploaded it, and no download.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct PublicFont {
    /// Font id.
    pub id: String,
    /// Family name.
    pub family: String,
    /// Style name.
    pub style: String,
    /// Detected licence.
    pub license: font_meta::LicenseKind,
    /// Where to load the WOFF2 from, for rendering.
    pub woff2_url: String,
}

/// `GET /api/public/fonts`: the gallery, newest first.
pub async fn gallery(State(state): State<AppState>) -> Result<Json<Vec<PublicFont>>, ApiError> {
    let rows = state.fonts().public().await?;
    let mut fonts = Vec::with_capacity(rows.len());
    for row in rows {
        let info: PolicyInfo = serde_json::from_str(&row.info_json).map_err(anyhow::Error::from)?;
        fonts.push(PublicFont {
            woff2_url: format!("/files/{}.woff2", row.sha256),
            id: row.id,
            family: row.family,
            style: row.style,
            license: info.license.kind,
        });
    }
    Ok(Json(fonts))
}
