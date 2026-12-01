//! Errors returned when a file cannot be read as a font.

/// Why a file could not be inspected. Messages are written for end users.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum FontError {
    /// The file exceeds [`crate::MAX_FONT_BYTES`]; it was not parsed.
    #[error("This file is {size} bytes, over the {limit} byte limit for fonts.")]
    TooLarge {
        /// Size of the rejected file in bytes.
        size: usize,
        /// The limit in bytes.
        limit: usize,
    },
    /// The file does not start with a TrueType, OpenType, WOFF or WOFF2 signature.
    #[error("This file is not a TrueType, OpenType, WOFF or WOFF2 font.")]
    UnknownFormat,
    /// The file is a font collection (`.ttc`/`.otc`), which is not supported.
    #[error("Font collections are not supported. Export a single font and try again.")]
    Collection,
    /// The file has a font signature but its tables cannot be read.
    #[error("The font file is damaged: {0}.")]
    Malformed(String),
}

impl FontError {
    /// A stable, machine-readable code for the error, used by the web app to
    /// pick a message and by tests.
    pub fn code(&self) -> &'static str {
        match self {
            Self::TooLarge { .. } => "too-large",
            Self::UnknownFormat => "unknown-format",
            Self::Collection => "collection",
            Self::Malformed(_) => "malformed",
        }
    }
}
