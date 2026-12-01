//! Container detection and unwrapping of WOFF and WOFF2 into a plain sfnt.

use std::borrow::Cow;

use serde::Serialize;

use crate::FontError;

/// The container a font file arrived in.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub enum FontFormat {
    /// TrueType outlines in an sfnt (`.ttf`).
    #[serde(rename = "ttf")]
    TrueType,
    /// CFF or CFF2 outlines in an sfnt (`.otf`).
    #[serde(rename = "otf")]
    OpenType,
    /// WOFF 1.0 (zlib-compressed sfnt).
    #[serde(rename = "woff")]
    Woff,
    /// WOFF 2.0 (Brotli-compressed, transformed sfnt).
    #[serde(rename = "woff2")]
    Woff2,
}

/// Identifies the container from the file's first four bytes.
///
/// # Errors
///
/// [`FontError::Collection`] for `ttcf`, [`FontError::UnknownFormat`] for
/// anything else that is not a supported signature (including short input).
///
/// # Examples
///
/// ```
/// use font_meta::{detect_format, FontFormat};
/// assert_eq!(detect_format(b"wOF2....").unwrap(), FontFormat::Woff2);
/// ```
pub fn detect_format(bytes: &[u8]) -> Result<FontFormat, FontError> {
    match bytes.get(..4) {
        Some([0x00, 0x01, 0x00, 0x00] | b"true") => Ok(FontFormat::TrueType),
        Some(b"OTTO") => Ok(FontFormat::OpenType),
        Some(b"wOFF") => Ok(FontFormat::Woff),
        Some(b"wOF2") => Ok(FontFormat::Woff2),
        Some(b"ttcf") => Err(FontError::Collection),
        _ => Err(FontError::UnknownFormat),
    }
}

/// Returns the font as a plain sfnt, decompressing WOFF and WOFF2.
///
/// # Errors
///
/// [`FontError::Malformed`] when a WOFF or WOFF2 payload cannot be decoded.
pub fn to_sfnt(bytes: &[u8], format: FontFormat) -> Result<Cow<'_, [u8]>, FontError> {
    let decoded = match format {
        FontFormat::TrueType | FontFormat::OpenType => return Ok(Cow::Borrowed(bytes)),
        FontFormat::Woff => wuff::decompress_woff1(bytes),
        FontFormat::Woff2 => wuff::decompress_woff2(bytes),
    };
    decoded
        .map(Cow::Owned)
        .map_err(|_| FontError::Malformed("the compressed font data cannot be decoded".into()))
}

#[cfg(test)]
mod tests {
    #![allow(clippy::unwrap_used)]

    use super::*;

    #[test]
    fn recognises_every_supported_signature() {
        assert_eq!(detect_format(&[0, 1, 0, 0]).unwrap(), FontFormat::TrueType);
        assert_eq!(detect_format(b"true").unwrap(), FontFormat::TrueType);
        assert_eq!(detect_format(b"OTTO").unwrap(), FontFormat::OpenType);
        assert_eq!(detect_format(b"wOFF").unwrap(), FontFormat::Woff);
        assert_eq!(detect_format(b"wOF2").unwrap(), FontFormat::Woff2);
    }

    #[test]
    fn rejects_collections_and_short_input() {
        assert_eq!(detect_format(b"ttcf"), Err(FontError::Collection));
        assert_eq!(detect_format(b"OT"), Err(FontError::UnknownFormat));
    }

    #[test]
    fn leaves_plain_sfnt_untouched() {
        let bytes = [0, 1, 0, 0];
        assert!(matches!(
            to_sfnt(&bytes, FontFormat::TrueType).unwrap(),
            Cow::Borrowed(_)
        ));
    }
}
