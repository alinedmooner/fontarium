//! Licence information from the `name` table (IDs 13 and 14).

use serde::{Deserialize, Serialize};

/// The licence family detected from the licence text and URL.
///
/// Detection is a hint for the user and for the publish flow; it is not legal
/// advice, and a font without a recognised free licence stays private.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub enum LicenseKind {
    /// SIL Open Font License.
    Ofl,
    /// Apache License.
    Apache,
    /// Ubuntu Font Licence.
    Ufl,
    /// MIT License.
    Mit,
    /// Some licence text or URL is present but not recognised.
    Other,
    /// The font declares no licence.
    None,
}

impl LicenseKind {
    /// Whether the licence allows redistribution, so the font may be published.
    pub fn is_free(self) -> bool {
        matches!(self, Self::Ofl | Self::Apache | Self::Ufl | Self::Mit)
    }
}

/// Licence description and URL as declared by the font, with the detected kind.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub struct License {
    /// `name` ID 13.
    pub description: Option<String>,
    /// `name` ID 14.
    pub url: Option<String>,
    /// The detected licence family.
    pub kind: LicenseKind,
}

impl License {
    /// Builds the licence record and classifies it.
    pub fn new(description: Option<String>, url: Option<String>) -> Self {
        let kind = classify(description.as_deref(), url.as_deref());
        Self {
            description,
            url,
            kind,
        }
    }
}

/// Signatures that identify each licence, matched case-insensitively against
/// the licence description and URL.
const SIGNATURES: &[(LicenseKind, &[&str])] = &[
    (
        LicenseKind::Ofl,
        &[
            "open font license",
            "scripts.sil.org/ofl",
            "openfontlicense.org",
        ],
    ),
    (
        LicenseKind::Apache,
        &["apache license", "apache.org/licenses"],
    ),
    (
        LicenseKind::Ufl,
        &[
            "ubuntu font licence",
            "ubuntu font license",
            "font.ubuntu.com/ufl",
        ],
    ),
    (
        LicenseKind::Mit,
        &["mit license", "opensource.org/licenses/mit"],
    ),
];

/// Detects the licence family from the description and URL.
pub fn classify(description: Option<&str>, url: Option<&str>) -> LicenseKind {
    let text = [description, url]
        .into_iter()
        .flatten()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase();
    if text.trim().is_empty() {
        return LicenseKind::None;
    }
    SIGNATURES
        .iter()
        .find(|(_, needles)| needles.iter().any(|needle| text.contains(needle)))
        .map_or(LicenseKind::Other, |(kind, _)| *kind)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recognises_the_ofl_by_text_or_url() {
        assert_eq!(
            classify(
                Some(
                    "This Font Software is licensed under the SIL Open Font License, Version 1.1."
                ),
                None
            ),
            LicenseKind::Ofl
        );
        assert_eq!(
            classify(None, Some("https://openfontlicense.org")),
            LicenseKind::Ofl
        );
    }

    #[test]
    fn recognises_apache_ufl_and_mit() {
        assert_eq!(
            classify(None, Some("http://www.apache.org/licenses/LICENSE-2.0")),
            LicenseKind::Apache
        );
        assert_eq!(
            classify(Some("Ubuntu Font Licence 1.0"), None),
            LicenseKind::Ufl
        );
        assert_eq!(classify(Some("MIT License"), None), LicenseKind::Mit);
    }

    #[test]
    fn distinguishes_unknown_from_missing() {
        assert_eq!(
            classify(Some("All rights reserved."), None),
            LicenseKind::Other
        );
        assert_eq!(classify(None, None), LicenseKind::None);
        assert_eq!(classify(Some("  "), Some("")), LicenseKind::None);
    }

    #[test]
    fn only_known_free_licences_allow_publishing() {
        assert!(LicenseKind::Ofl.is_free());
        assert!(!LicenseKind::Other.is_free());
        assert!(!LicenseKind::None.is_free());
    }
}
