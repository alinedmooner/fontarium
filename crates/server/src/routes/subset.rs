//! `POST /api/fonts/{id}/subset`: a WOFF2 of one of your fonts with only the
//! characters you need.

use std::time::Duration;

use axum::Json;
use axum::extract::{Path, State};
use axum::http::header;
use axum::response::{IntoResponse, Response};
use font_pipeline::{ContentHash, SubsetRequest, UnicodePreset};
use serde::Deserialize;

use crate::blobs::BlobKind;
use crate::owner::Owner;
use crate::routes::fonts::download_name;
use crate::{ApiError, AppState};

/// Longest custom text, in characters.
const MAX_TEXT: usize = 10_000;

/// Longest the subsetter may run.
const SUBSET_TIMEOUT: Duration = Duration::from_secs(30);

/// Body of the subset request.
#[derive(Debug, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct SubsetInput {
    /// Preset ids: `latin`, `latin-ext`, `cyrillic`, `greek`, `vietnamese`.
    pub presets: Vec<String>,
    /// Extra characters to keep.
    #[serde(default)]
    pub text: String,
}

/// Turns the body into a pipeline request, refusing unknown presets and
/// oversized text.
fn request(input: SubsetInput) -> Result<SubsetRequest, ApiError> {
    if input.text.chars().count() > MAX_TEXT {
        return Err(ApiError::Unprocessable {
            code: "text-too-long",
            message: "Keep the characters under 10,000.".into(),
        });
    }
    let presets = input
        .presets
        .iter()
        .map(|id| {
            UnicodePreset::from_id(id).ok_or_else(|| ApiError::Unprocessable {
                code: "unknown-preset",
                message: format!("There is no character set called \"{id}\"."),
            })
        })
        .collect::<Result<_, _>>()?;
    Ok(SubsetRequest {
        presets,
        text: input.text,
    })
}

/// Subsets one of the visitor's fonts and sends it as a download.
pub async fn subset(
    State(state): State<AppState>,
    Owner(owner): Owner,
    Path(id): Path<String>,
    Json(input): Json<SubsetInput>,
) -> Result<Response, ApiError> {
    let request = request(input)?;
    let row = state
        .fonts()
        .get(&owner, &id)
        .await?
        .ok_or(ApiError::NotFound)?;
    let hash = ContentHash::parse(&row.sha256).ok_or(ApiError::NotFound)?;
    let blobs = state.blobs();
    let mut sfnt = None;
    for kind in [BlobKind::TrueType, BlobKind::OpenType] {
        if let Some(bytes) = blobs.get(&hash, kind).await? {
            sfnt = Some(bytes);
            break;
        }
    }
    let sfnt = sfnt.ok_or(ApiError::NotFound)?;

    let work = tokio::task::spawn_blocking(move || font_pipeline::subset(&sfnt, &request));
    let subset = match tokio::time::timeout(SUBSET_TIMEOUT, work).await {
        Ok(Ok(result)) => result?,
        Ok(Err(join)) => return Err(ApiError::Internal(join.into())),
        Err(_) => {
            return Err(ApiError::Unprocessable {
                code: "timeout",
                message: "This subset took too long to make.".into(),
            });
        }
    };
    let name = download_name(&row.family, &row.style).replace(".woff2", "-subset.woff2");
    Ok((
        [
            (
                header::CONTENT_TYPE,
                BlobKind::Woff2.content_type().to_owned(),
            ),
            (
                header::CONTENT_DISPOSITION,
                format!("attachment; filename=\"{name}\""),
            ),
        ],
        subset.woff2,
    )
        .into_response())
}
