//! Subsetting stored fonts to the characters a site needs.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

use font_meta::LicenseKind;
use font_pipeline::{PipelineError, SubsetRequest, UnicodePreset, Upload, subset};

fn fixture(name: &str) -> Vec<u8> {
    let path = format!(
        "{}/../font-meta/tests/fixtures/{name}",
        env!("CARGO_MANIFEST_DIR")
    );
    std::fs::read(&path).unwrap_or_else(|error| panic!("{path}: {error}"))
}

fn processed(name: &str) -> font_pipeline::ProcessedFont {
    Upload::new(fixture(name))
        .unwrap()
        .sanitize()
        .unwrap()
        .convert()
        .unwrap()
}

fn request(presets: &[UnicodePreset], text: &str) -> SubsetRequest {
    SubsetRequest {
        presets: presets.to_vec(),
        text: text.to_owned(),
    }
}

#[test]
fn a_latin_subset_is_smaller_and_keeps_only_latin() {
    let font = processed("quicksand-regular.ttf");
    let latin = subset(&font.sfnt, &request(&[UnicodePreset::Latin], "")).unwrap();
    assert_eq!(&latin.woff2[..4], b"wOF2");
    assert!(
        latin.woff2.len() < font.woff2.len(),
        "{} >= {}",
        latin.woff2.len(),
        font.woff2.len()
    );
    let blocks: Vec<_> = latin
        .info
        .coverage
        .blocks
        .iter()
        .map(|b| b.name)
        .collect();
    assert!(blocks.contains(&"Basic Latin"));
    assert_eq!(latin.info.coverage.blocks[0].covered, 95);
    // The latin range keeps only ı, Œ and œ from Latin Extended-A.
    let extended = |info: &font_meta::FontInfo| {
        info.coverage
            .blocks
            .iter()
            .find(|block| block.name == "Latin Extended-A")
            .map_or(0, |block| block.covered)
    };
    assert!(extended(&latin.info) <= 3, "{}", extended(&latin.info));
    assert!(extended(&font.info) > 3);
}

#[test]
fn a_subset_keeps_the_licence() {
    let font = processed("quicksand-regular.ttf");
    let latin = subset(&font.sfnt, &request(&[UnicodePreset::Latin], "")).unwrap();
    assert_eq!(latin.info.license.kind, LicenseKind::Ofl);
    assert_eq!(latin.info.family, "Quicksand");
}

#[test]
fn custom_text_keeps_just_those_characters() {
    let font = processed("quicksand-regular.ttf");
    let word = subset(&font.sfnt, &request(&[], "Hello, hello")).unwrap();
    // H, h, e, l, o, comma and space.
    assert_eq!(word.info.coverage.codepoints, 7);
}

#[test]
fn presets_and_text_combine() {
    let font = processed("quicksand-regular.ttf");
    let both = subset(&font.sfnt, &request(&[UnicodePreset::Latin], "Ă")).unwrap();
    let blocks: Vec<_> = both
        .info
        .coverage
        .blocks
        .iter()
        .map(|b| b.name)
        .collect();
    assert!(blocks.contains(&"Latin Extended-A"), "{blocks:?}");
}

#[test]
fn variable_fonts_stay_variable() {
    let font = processed("cantarell-vf.otf");
    let latin = subset(&font.sfnt, &request(&[UnicodePreset::Latin], "")).unwrap();
    assert!(latin.info.is_variable);
    assert_eq!(latin.info.axes[0].tag, "wght");
}

#[test]
fn an_empty_request_is_refused() {
    let font = processed("quicksand-regular.ttf");
    let error = subset(&font.sfnt, &request(&[], "")).unwrap_err();
    assert_eq!(error, PipelineError::EmptySubset);
    assert_eq!(error.code(), "empty-subset");
}

#[test]
fn presets_have_stable_names() {
    assert_eq!(UnicodePreset::LatinExt.id(), "latin-ext");
    assert_eq!(
        UnicodePreset::from_id("vietnamese"),
        Some(UnicodePreset::Vietnamese)
    );
    assert_eq!(UnicodePreset::from_id("klingon"), None);
}
