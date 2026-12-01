//! Reads what Fontarium needs to know about a font file.
//!
//! One crate serves both sides: compiled to WebAssembly it inspects fonts in
//! the browser without uploading them, and on the server it is the source of
//! truth for stored fonts. Parsing is done by Google's fontations crates
//! (`read-fonts`, `skrifa`); WOFF and WOFF2 are unwrapped with `wuff`.
//!
//! ```
//! # fn main() -> Result<(), font_meta::FontError> {
//! # let bytes = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/fixtures/quicksand-regular.ttf")).unwrap();
//! let info = font_meta::inspect(&bytes)?;
//! assert_eq!(info.family, "Quicksand");
//! # Ok(())
//! # }
//! ```

mod coverage;
mod embedding;
mod error;
mod format;
mod license;

use std::collections::{BTreeMap, BTreeSet};

use read_fonts::TableProvider;
use serde::Serialize;
use skrifa::{FontRef, MetadataProvider, string::StringId};

pub use coverage::{BlockCoverage, Coverage};
pub use embedding::{Embedding, EmbeddingPermission};
pub use error::FontError;
pub use format::{FontFormat, detect_format, to_sfnt};
pub use license::{License, LicenseKind, classify as classify_license};

/// Largest font file accepted, in bytes (20 MiB). Checked before any parsing.
pub const MAX_FONT_BYTES: usize = 20 * 1024 * 1024;

/// A variation axis from `fvar`.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub struct Axis {
    /// Four-letter tag, e.g. `wght`.
    pub tag: String,
    /// Display name from the `name` table, e.g. `Weight`.
    pub name: Option<String>,
    /// Minimum value, in user units.
    pub min: f32,
    /// Default value, in user units.
    pub default: f32,
    /// Maximum value, in user units.
    pub max: f32,
    /// The designer asks for this axis not to be shown in UIs.
    pub hidden: bool,
}

/// A named instance from `fvar`, such as "Bold".
#[derive(Debug, Clone, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub struct NamedInstance {
    /// Subfamily name, e.g. `Bold`.
    pub name: String,
    /// Axis tag to user-unit coordinate.
    pub coordinates: BTreeMap<String, f32>,
}

/// Everything Fontarium shows about a font.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub struct FontInfo {
    /// The container the file arrived in.
    pub format: FontFormat,
    /// Family name: typographic family (name ID 16) or, failing that, ID 1.
    pub family: String,
    /// Style name: typographic subfamily (ID 17) or, failing that, ID 2.
    pub style: String,
    /// Full name (ID 4).
    pub full_name: Option<String>,
    /// PostScript name (ID 6).
    pub postscript_name: Option<String>,
    /// Version string (ID 5).
    pub version: Option<String>,
    /// Designer (ID 9).
    pub designer: Option<String>,
    /// Manufacturer or foundry (ID 8).
    pub manufacturer: Option<String>,
    /// Licence declared by the font.
    pub license: License,
    /// Embedding permissions from `OS/2.fsType`.
    pub embedding: Embedding,
    /// Units per em from `head`.
    pub units_per_em: u16,
    /// Number of glyphs from `maxp`.
    pub glyph_count: u32,
    /// Whether the font has variation axes.
    pub is_variable: bool,
    /// Variation axes, in `fvar` order.
    pub axes: Vec<Axis>,
    /// Named instances, in `fvar` order.
    pub instances: Vec<NamedInstance>,
    /// OpenType feature tags from `GSUB` and `GPOS`, sorted and unique.
    pub features: Vec<String>,
    /// Character coverage.
    pub coverage: Coverage,
}

/// Inspects a TrueType, OpenType, WOFF or WOFF2 file.
///
/// # Errors
///
/// - [`FontError::TooLarge`] above [`MAX_FONT_BYTES`], before parsing.
/// - [`FontError::UnknownFormat`] or [`FontError::Collection`] for files that
///   are not a single supported font.
/// - [`FontError::Malformed`] when the required tables cannot be read.
pub fn inspect(bytes: &[u8]) -> Result<FontInfo, FontError> {
    if bytes.len() > MAX_FONT_BYTES {
        return Err(FontError::TooLarge {
            size: bytes.len(),
            limit: MAX_FONT_BYTES,
        });
    }
    let format = detect_format(bytes)?;
    let sfnt = to_sfnt(bytes, format)?;
    let font = FontRef::new(&sfnt).map_err(malformed)?;
    read_info(&font, format)
}

/// Converts a parsing error into [`FontError::Malformed`].
fn malformed(error: impl std::fmt::Display) -> FontError {
    FontError::Malformed(error.to_string())
}

/// Reads the English (or first) string for a name ID, skipping empty strings.
fn name(font: &FontRef<'_>, id: StringId) -> Option<String> {
    font.localized_strings(id)
        .english_or_first()
        .map(|string| string.to_string())
        .map(|string| string.trim().to_owned())
        .filter(|string| !string.is_empty())
}

/// Collects the feature tags of `GSUB` and `GPOS`. A missing or unreadable
/// layout table simply contributes no features.
fn features(font: &FontRef<'_>) -> Vec<String> {
    let mut tags = BTreeSet::new();
    if let Ok(list) = font.gsub().and_then(|gsub| gsub.feature_list()) {
        tags.extend(
            list.feature_records()
                .iter()
                .map(|r| r.feature_tag().to_string()),
        );
    }
    if let Ok(list) = font.gpos().and_then(|gpos| gpos.feature_list()) {
        tags.extend(
            list.feature_records()
                .iter()
                .map(|r| r.feature_tag().to_string()),
        );
    }
    tags.into_iter().collect()
}

/// Reads the axes and named instances from `fvar`.
fn variations(font: &FontRef<'_>) -> (Vec<Axis>, Vec<NamedInstance>) {
    let axes: Vec<Axis> = font
        .axes()
        .iter()
        .map(|axis| Axis {
            tag: axis.tag().to_string(),
            name: name(font, axis.name_id()),
            min: axis.min_value(),
            default: axis.default_value(),
            max: axis.max_value(),
            hidden: axis.is_hidden(),
        })
        .collect();
    let instances = font
        .named_instances()
        .iter()
        .map(|instance| NamedInstance {
            name: name(font, instance.subfamily_name_id()).unwrap_or_default(),
            coordinates: axes
                .iter()
                .map(|axis| axis.tag.clone())
                .zip(instance.user_coords())
                .collect(),
        })
        .collect();
    (axes, instances)
}

/// Assembles [`FontInfo`] from a parsed font.
fn read_info(font: &FontRef<'_>, format: FontFormat) -> Result<FontInfo, FontError> {
    let units_per_em = font.head().map_err(malformed)?.units_per_em();
    let glyph_count = u32::from(font.maxp().map_err(malformed)?.num_glyphs());
    font.name().map_err(malformed)?;

    let family = name(font, StringId::TYPOGRAPHIC_FAMILY_NAME)
        .or_else(|| name(font, StringId::FAMILY_NAME))
        .ok_or_else(|| malformed("the font has no family name"))?;
    let style = name(font, StringId::TYPOGRAPHIC_SUBFAMILY_NAME)
        .or_else(|| name(font, StringId::SUBFAMILY_NAME))
        .unwrap_or_else(|| "Regular".to_owned());
    let fs_type = font.os2().map(|os2| os2.fs_type()).unwrap_or(0);
    let (axes, instances) = variations(font);
    let coverage = coverage::measure(font.charmap().mappings().map(|(codepoint, _)| codepoint));

    Ok(FontInfo {
        format,
        family,
        style,
        full_name: name(font, StringId::FULL_NAME),
        postscript_name: name(font, StringId::POSTSCRIPT_NAME),
        version: name(font, StringId::VERSION_STRING),
        designer: name(font, StringId::DESIGNER),
        manufacturer: name(font, StringId::MANUFACTURER),
        license: License::new(
            name(font, StringId::LICENSE_DESCRIPTION),
            name(font, StringId::LICENSE_URL),
        ),
        embedding: Embedding::from_fs_type(fs_type),
        units_per_em,
        glyph_count,
        is_variable: !axes.is_empty(),
        axes,
        instances,
        features: features(font),
        coverage,
    })
}
