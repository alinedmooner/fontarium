//! The publish policy (strategy).
//!
//! Every font is private by default. Publishing puts it in the public
//! gallery, so the policy decides from what the font declares and what its
//! owner declares. `fsType` describes embedding, not web licensing, so a free
//! licence or an explicit declaration is still required.

use font_meta::{EmbeddingPermission, LicenseKind};

/// What the policy decides on.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PublishRequest {
    /// Licence detected in the `name` table.
    pub license: LicenseKind,
    /// Embedding permission from `fsType`.
    pub embedding: EmbeddingPermission,
    /// The owner declares the right to redistribute the font.
    pub rights_declared: bool,
    /// The file was taken down.
    pub blocked: bool,
}

/// Why a font may not be published.
#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
pub enum Refusal {
    /// `fsType` bit 1: the font forbids embedding.
    #[error("This font forbids embedding, so it cannot be published.")]
    RestrictedEmbedding,
    /// No free licence detected and no declaration.
    #[error("Confirm that you have the right to redistribute this font.")]
    NeedsDeclaration,
    /// The file was taken down.
    #[error("This font was taken down and cannot be published.")]
    Blocked,
}

impl Refusal {
    /// Stable machine-readable code.
    pub fn code(self) -> &'static str {
        match self {
            Self::RestrictedEmbedding => "restricted-embedding",
            Self::NeedsDeclaration => "rights-required",
            Self::Blocked => "blocked",
        }
    }
}

/// Decides whether a font may be published.
pub trait LicensePolicy: Send + Sync {
    /// `Ok` when the font may be published.
    ///
    /// # Errors
    ///
    /// The reason it may not.
    fn decide(&self, request: &PublishRequest) -> Result<(), Refusal>;
}

/// Fontarium's policy: never blocked or restricted files; free licences as
/// they are; anything else with the owner's declaration.
#[derive(Debug, Clone, Copy, Default)]
pub struct DefaultLicensePolicy;

impl LicensePolicy for DefaultLicensePolicy {
    fn decide(&self, request: &PublishRequest) -> Result<(), Refusal> {
        if request.blocked {
            return Err(Refusal::Blocked);
        }
        if request.embedding == EmbeddingPermission::Restricted {
            return Err(Refusal::RestrictedEmbedding);
        }
        if request.license.is_free() || request.rights_declared {
            Ok(())
        } else {
            Err(Refusal::NeedsDeclaration)
        }
    }
}
