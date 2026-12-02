//! `/api/shares`: secret, read-only links to a pairing or a comparison.
//!
//! A share stores font hashes and settings, not files. Opening it resolves
//! the hashes against the owner's fonts, so deleting a font removes it from
//! every share that used it.

use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use font_pipeline::ContentHash;
use serde::{Deserialize, Serialize};

use crate::owner::Owner;
use crate::{ApiError, AppState};

/// Most fonts in one share, as in the comparison view.
const MAX_FONTS: usize = 6;

/// What a share shows.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub enum ShareKind {
    /// Heading, body and an optional accent font.
    Pairing,
    /// Two to six fonts side by side.
    Comparison,
}

impl ShareKind {
    fn as_str(self) -> &'static str {
        match self {
            Self::Pairing => "pairing",
            Self::Comparison => "comparison",
        }
    }
}

/// The part a font plays in a share.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub enum FontRole {
    /// Headlines.
    Heading,
    /// Body text.
    Body,
    /// Eyebrows, buttons, numerals.
    Accent,
    /// One of the fonts in a comparison.
    Compared,
}

/// Sample text of a share.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct ShareText {
    /// Headline, at most 200 characters.
    pub headline: String,
    /// Paragraph, at most 2,000 characters.
    pub paragraph: String,
}

/// A font in a share request.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct ShareFontInput {
    /// Its role.
    pub role: FontRole,
    /// SHA-256 of one of the owner's fonts.
    pub hash: String,
    /// `font-variation-settings` value.
    pub variation: String,
    /// `font-feature-settings` value.
    pub features: String,
}

/// Body of `POST /api/shares`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct ShareInput {
    /// What is shared.
    pub kind: ShareKind,
    /// Scenario id, e.g. `hero`.
    pub scenario: String,
    /// Sample text.
    pub text: ShareText,
    /// Fonts and their settings.
    pub fonts: Vec<ShareFontInput>,
}

/// Answer to `POST /api/shares`.
#[derive(Debug, Serialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct ShareCreated {
    /// Secret slug.
    pub slug: String,
    /// Path of the shared page.
    pub url: String,
}

/// A font as a share shows it: enough to render, nothing about the owner.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct SharedFont {
    /// Its role.
    pub role: FontRole,
    /// Family name.
    pub family: String,
    /// Style name.
    pub style: String,
    /// Where to load the WOFF2 from.
    pub woff2_url: String,
    /// `font-variation-settings` value.
    pub variation: String,
    /// `font-feature-settings` value.
    pub features: String,
}

/// Answer to `GET /api/shares/{slug}`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct SharedView {
    /// What is shared.
    pub kind: ShareKind,
    /// Scenario id.
    pub scenario: String,
    /// Sample text.
    pub text: ShareText,
    /// Fonts still available, in order.
    pub fonts: Vec<SharedFont>,
    /// ISO-8601 creation time.
    pub created_at: String,
}

/// Refuses a share with a reason.
fn invalid(message: &str) -> ApiError {
    ApiError::Unprocessable {
        code: "invalid-share",
        message: message.to_owned(),
    }
}

/// Whether a value is safe to put in a `font-*-settings` property in someone
/// else's browser: `normal`, or quoted tags, numbers, commas and spaces only.
fn is_settings_value(value: &str) -> bool {
    value.len() <= 200
        && !value.is_empty()
        && value
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, ' ' | '\'' | ',' | '.' | '-'))
}

/// Checks everything about a share except font ownership.
fn validate(input: &ShareInput) -> Result<(), ApiError> {
    if input.scenario.is_empty()
        || input.scenario.len() > 32
        || !input
            .scenario
            .chars()
            .all(|c| c.is_ascii_lowercase() || c == '-')
    {
        return Err(invalid("The layout is not valid."));
    }
    if input.text.headline.chars().count() > 200 || input.text.paragraph.chars().count() > 2_000 {
        return Err(invalid("The sample text is too long."));
    }
    if input.fonts.is_empty() || input.fonts.len() > MAX_FONTS {
        return Err(invalid("A share has between one and six fonts."));
    }
    if !input
        .fonts
        .iter()
        .all(|font| is_settings_value(&font.variation) && is_settings_value(&font.features))
    {
        return Err(invalid("Font settings may only contain tags and numbers."));
    }
    let count = |role| input.fonts.iter().filter(|font| font.role == role).count();
    let valid_roles = match input.kind {
        ShareKind::Pairing => {
            count(FontRole::Heading) == 1
                && count(FontRole::Body) == 1
                && count(FontRole::Accent) <= 1
                && count(FontRole::Compared) == 0
        }
        ShareKind::Comparison => {
            count(FontRole::Compared) == input.fonts.len() && input.fonts.len() >= 2
        }
    };
    if !valid_roles {
        return Err(invalid(
            "A pairing needs a heading and a body font; a comparison needs two to six fonts.",
        ));
    }
    Ok(())
}

/// `POST /api/shares`: creates a secret link to a pairing or comparison of
/// the visitor's own fonts.
pub async fn create(
    State(state): State<AppState>,
    Owner(owner): Owner,
    Json(input): Json<ShareInput>,
) -> Result<(StatusCode, Json<ShareCreated>), ApiError> {
    validate(&input)?;
    let fonts = state.fonts();
    for font in &input.fonts {
        let owned = match ContentHash::parse(&font.hash) {
            Some(hash) => fonts.find_by_hash(&owner, &hash).await?.is_some(),
            None => false,
        };
        if !owned {
            return Err(ApiError::Unprocessable {
                code: "unknown-font",
                message: "Upload a font before sharing it.".into(),
            });
        }
    }
    let slug = uuid::Uuid::new_v4().simple().to_string();
    let payload = serde_json::to_string(&input).map_err(anyhow::Error::from)?;
    state
        .shares()
        .insert(&slug, &owner, input.kind.as_str(), &payload)
        .await?;
    Ok((
        StatusCode::CREATED,
        Json(ShareCreated {
            url: format!("/p/{slug}"),
            slug,
        }),
    ))
}

/// `GET /api/shares/{slug}`: opens a share. No ownership needed: the slug is
/// the secret.
pub async fn get(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> Result<Json<SharedView>, ApiError> {
    let row = state.shares().get(&slug).await?.ok_or(ApiError::NotFound)?;
    let input: ShareInput = serde_json::from_str(&row.payload_json).map_err(anyhow::Error::from)?;
    let repo = state.fonts();
    let mut fonts = Vec::with_capacity(input.fonts.len());
    for font in input.fonts {
        let Some(hash) = ContentHash::parse(&font.hash) else {
            continue;
        };
        if let Some(stored) = repo.find_by_hash(&row.owner, &hash).await? {
            fonts.push(SharedFont {
                role: font.role,
                family: stored.family,
                style: stored.style,
                woff2_url: format!("/files/{hash}.woff2"),
                variation: font.variation,
                features: font.features,
            });
        }
    }
    Ok(Json(SharedView {
        kind: input.kind,
        scenario: input.scenario,
        text: input.text,
        fonts,
        created_at: row.created_at,
    }))
}
