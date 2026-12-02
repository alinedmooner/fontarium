//! Embedding permissions from `OS/2.fsType`.
//!
//! `fsType` describes how a font may be embedded in documents. It is not a web
//! licence: a commercial font with `fsType` 0 may still forbid redistribution.

use serde::{Deserialize, Serialize};

/// The usage permission encoded in bits 0–3 of `fsType`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub enum EmbeddingPermission {
    /// `0`: may be embedded and installed.
    Installable,
    /// Bit 1 (`0x0002`): must not be embedded.
    Restricted,
    /// Bit 2 (`0x0004`): may be embedded for preview and printing only.
    PreviewAndPrint,
    /// Bit 3 (`0x0008`): may be embedded for editing.
    Editable,
}

/// Decoded `fsType`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub struct Embedding {
    /// The raw `fsType` value (0 when the font has no `OS/2` table).
    pub fs_type: u16,
    /// The usage permission.
    pub permission: EmbeddingPermission,
    /// Bit 8 (`0x0100`): the font must not be subset before embedding.
    pub no_subsetting: bool,
    /// Bit 9 (`0x0200`): only bitmaps may be embedded.
    pub bitmap_only: bool,
}

impl Embedding {
    /// Decodes an `fsType` value.
    ///
    /// When several usage bits are set, the least restrictive one applies, as
    /// the OpenType specification requires.
    pub fn from_fs_type(fs_type: u16) -> Self {
        let permission = if fs_type & 0x0008 != 0 {
            EmbeddingPermission::Editable
        } else if fs_type & 0x0004 != 0 {
            EmbeddingPermission::PreviewAndPrint
        } else if fs_type & 0x0002 != 0 {
            EmbeddingPermission::Restricted
        } else {
            EmbeddingPermission::Installable
        };
        Self {
            fs_type,
            permission,
            no_subsetting: fs_type & 0x0100 != 0,
            bitmap_only: fs_type & 0x0200 != 0,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decodes_each_usage_permission() {
        let permission = |fs_type| Embedding::from_fs_type(fs_type).permission;
        assert_eq!(permission(0), EmbeddingPermission::Installable);
        assert_eq!(permission(0x0002), EmbeddingPermission::Restricted);
        assert_eq!(permission(0x0004), EmbeddingPermission::PreviewAndPrint);
        assert_eq!(permission(0x0008), EmbeddingPermission::Editable);
    }

    #[test]
    fn the_least_restrictive_bit_wins() {
        assert_eq!(
            Embedding::from_fs_type(0x0002 | 0x0004).permission,
            EmbeddingPermission::PreviewAndPrint
        );
    }

    #[test]
    fn decodes_the_subsetting_and_bitmap_flags() {
        let embedding = Embedding::from_fs_type(0x0302);
        assert!(embedding.no_subsetting);
        assert!(embedding.bitmap_only);
        assert_eq!(embedding.permission, EmbeddingPermission::Restricted);
    }
}
