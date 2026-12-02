//! The path from an uploaded file to a font that is safe to store and serve.
//!
//! ```text
//! bytes ─▶ Upload<Unverified> ─sanitize()─▶ Upload<Sanitized> ─convert()─▶ ProcessedFont
//!          size limit, format    OpenType Sanitizer     metadata, WOFF2
//! ```
//!
//! Each stage is a different type (typestate), so code that stores or serves a
//! font cannot be handed one that skipped the sanitizer:
//!
//! ```compile_fail
//! # use font_pipeline::Upload;
//! let upload = Upload::new(vec![0, 1, 0, 0]).unwrap();
//! upload.convert(); // error: `convert` exists only on `Upload<Sanitized>`
//! ```
//!
//! The work is CPU-bound and synchronous; servers should run it on a blocking
//! thread with a timeout.

mod hash;
mod subset;

use font_meta::{FontFormat, FontInfo};

pub use hash::ContentHash;
pub use subset::{SubsetFont, SubsetRequest, UnicodePreset, subset};

/// Largest upload accepted, in bytes. Same limit as the browser.
pub const MAX_UPLOAD_BYTES: usize = font_meta::MAX_FONT_BYTES;

/// Brotli quality for WOFF2: the maximum, since conversion happens once.
const BROTLI_QUALITY: usize = 11;

/// Why an upload was refused. Messages are written for end users.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum PipelineError {
    /// Larger than [`MAX_UPLOAD_BYTES`]; nothing was read.
    #[error("This file is {size} bytes, over the {limit} byte limit for fonts.")]
    TooLarge {
        /// Size of the upload.
        size: usize,
        /// The limit.
        limit: usize,
    },
    /// Not a TrueType, OpenType, WOFF or WOFF2 file.
    #[error("This file is not a TrueType, OpenType, WOFF or WOFF2 font.")]
    UnknownFormat,
    /// A font collection, which is not supported.
    #[error("Font collections are not supported. Export a single font and try again.")]
    Collection,
    /// The OpenType Sanitizer rejected the font.
    #[error("This font did not pass the safety check, so it cannot be stored.")]
    Unsafe,
    /// A subset request that keeps no characters.
    #[error("Choose at least one character range or type some characters.")]
    EmptySubset,
    /// The sanitized font could not be read or converted.
    #[error("The font could not be processed: {0}.")]
    Unprocessable(String),
}

impl PipelineError {
    /// A stable, machine-readable code.
    pub fn code(&self) -> &'static str {
        match self {
            Self::TooLarge { .. } => "too-large",
            Self::UnknownFormat => "unknown-format",
            Self::Collection => "collection",
            Self::Unsafe => "unsafe",
            Self::EmptySubset => "empty-subset",
            Self::Unprocessable(_) => "unprocessable",
        }
    }
}

/// Stage marker: size and signature checked, contents not yet trusted.
#[derive(Debug)]
pub struct Unverified;

/// Stage marker: rewritten by the OpenType Sanitizer.
#[derive(Debug)]
pub struct Sanitized {
    sfnt: Vec<u8>,
}

/// An upload moving through the pipeline. `S` is the stage.
#[derive(Debug)]
pub struct Upload<S> {
    original: Vec<u8>,
    format: FontFormat,
    hash: ContentHash,
    stage: S,
}

impl Upload<Unverified> {
    /// Accepts the raw bytes of an upload after cheap checks: the size limit
    /// (before anything else) and a supported single-font signature.
    ///
    /// # Errors
    ///
    /// [`PipelineError::TooLarge`], [`PipelineError::UnknownFormat`] or
    /// [`PipelineError::Collection`].
    pub fn new(bytes: Vec<u8>) -> Result<Self, PipelineError> {
        if bytes.len() > MAX_UPLOAD_BYTES {
            return Err(PipelineError::TooLarge {
                size: bytes.len(),
                limit: MAX_UPLOAD_BYTES,
            });
        }
        let format = font_meta::detect_format(&bytes).map_err(|error| match error {
            font_meta::FontError::Collection => PipelineError::Collection,
            _ => PipelineError::UnknownFormat,
        })?;
        Ok(Self {
            hash: ContentHash::of(&bytes),
            original: bytes,
            format,
            stage: Unverified,
        })
    }

    /// Runs the OpenType Sanitizer (the validator Chrome and Firefox apply to
    /// every web font). It decodes WOFF and WOFF2 and rewrites the font,
    /// dropping anything it cannot verify.
    ///
    /// # Errors
    ///
    /// [`PipelineError::Unsafe`] when the sanitizer refuses the font.
    pub fn sanitize(self) -> Result<Upload<Sanitized>, PipelineError> {
        let sfnt = fontsan::process(&self.original).map_err(|_| PipelineError::Unsafe)?;
        Ok(Upload {
            original: self.original,
            format: self.format,
            hash: self.hash,
            stage: Sanitized { sfnt },
        })
    }
}

impl<S> Upload<S> {
    /// Hash of the uploaded file.
    pub fn hash(&self) -> &ContentHash {
        &self.hash
    }
}

/// A font ready to store: the sanitized font, its WOFF2 and its metadata.
#[derive(Debug, Clone)]
pub struct ProcessedFont {
    /// Hash of the uploaded file; the font's identity.
    pub hash: ContentHash,
    /// The format it was uploaded in.
    pub format: FontFormat,
    /// Size of the uploaded file in bytes.
    pub original_size: usize,
    /// The sanitized font as TrueType or OpenType.
    pub sfnt: Vec<u8>,
    /// The sanitized font as WOFF2, the file that is served.
    pub woff2: Vec<u8>,
    /// Metadata read from the sanitized font.
    pub info: FontInfo,
}

impl Upload<Sanitized> {
    /// Reads metadata from the sanitized font and compresses it to WOFF2.
    ///
    /// WOFF2's glyph transforms are tried first; if the encoder refuses them
    /// the font is compressed without transforms.
    ///
    /// # Errors
    ///
    /// [`PipelineError::Unprocessable`] when the sanitized font cannot be read
    /// or compressed.
    pub fn convert(self) -> Result<ProcessedFont, PipelineError> {
        let sfnt = self.stage.sfnt;
        let info = font_meta::inspect(&sfnt)
            .map_err(|error| PipelineError::Unprocessable(error.to_string()))?;
        let woff2 = to_woff2(&sfnt)?;
        Ok(ProcessedFont {
            hash: self.hash,
            format: self.format,
            original_size: self.original.len(),
            sfnt,
            woff2,
            info,
        })
    }
}

/// Compresses an SFNT to WOFF2, transforming `glyf` when the font allows it.
fn to_woff2(sfnt: &[u8]) -> Result<Vec<u8>, PipelineError> {
    woofwoof::compress(sfnt, &[][..], BROTLI_QUALITY, true)
        .or_else(|| woofwoof::compress(sfnt, &[][..], BROTLI_QUALITY, false))
        .ok_or_else(|| PipelineError::Unprocessable("WOFF2 compression failed".into()))
}
