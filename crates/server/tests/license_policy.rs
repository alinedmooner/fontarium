//! The publish policy, on its own.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

use font_meta::{EmbeddingPermission, LicenseKind};
use server::licensing::{DefaultLicensePolicy, LicensePolicy, PublishRequest, Refusal};

fn request(license: LicenseKind, embedding: EmbeddingPermission, declared: bool) -> PublishRequest {
    PublishRequest {
        license,
        embedding,
        rights_declared: declared,
        blocked: false,
    }
}

#[test]
fn free_licences_publish_without_a_declaration() {
    for kind in [
        LicenseKind::Ofl,
        LicenseKind::Apache,
        LicenseKind::Ufl,
        LicenseKind::Mit,
    ] {
        let decision =
            DefaultLicensePolicy.decide(&request(kind, EmbeddingPermission::Installable, false));
        assert_eq!(decision, Ok(()), "{kind:?}");
    }
}

#[test]
fn other_licences_need_a_declaration() {
    for kind in [LicenseKind::Other, LicenseKind::None] {
        let policy = DefaultLicensePolicy;
        assert_eq!(
            policy.decide(&request(kind, EmbeddingPermission::Installable, false)),
            Err(Refusal::NeedsDeclaration)
        );
        assert_eq!(
            policy.decide(&request(kind, EmbeddingPermission::Installable, true)),
            Ok(())
        );
    }
}

#[test]
fn restricted_embedding_never_publishes() {
    for declared in [false, true] {
        assert_eq!(
            DefaultLicensePolicy.decide(&request(
                LicenseKind::Ofl,
                EmbeddingPermission::Restricted,
                declared
            )),
            Err(Refusal::RestrictedEmbedding)
        );
    }
}

#[test]
fn blocked_files_never_publish() {
    let mut blocked = request(LicenseKind::Ofl, EmbeddingPermission::Installable, true);
    blocked.blocked = true;
    assert_eq!(DefaultLicensePolicy.decide(&blocked), Err(Refusal::Blocked));
}

#[test]
fn refusals_have_codes_and_plain_messages() {
    assert_eq!(Refusal::NeedsDeclaration.code(), "rights-required");
    assert_eq!(Refusal::RestrictedEmbedding.code(), "restricted-embedding");
    assert_eq!(Refusal::Blocked.code(), "blocked");
    assert!(Refusal::RestrictedEmbedding.to_string().ends_with('.'));
}
