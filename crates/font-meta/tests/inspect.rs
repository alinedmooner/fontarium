//! Behaviour of `font_meta::inspect` on real OFL fonts.
//!
//! Expected values were read with an independent parser (Python `struct` over
//! the raw tables), not with this crate.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

use font_meta::{
    EmbeddingPermission, FontError, FontFormat, FontInfo, LicenseKind, MAX_FONT_BYTES, inspect,
};

fn fixture(name: &str) -> Vec<u8> {
    let path = format!("{}/tests/fixtures/{name}", env!("CARGO_MANIFEST_DIR"));
    std::fs::read(&path).unwrap_or_else(|error| panic!("{path}: {error}"))
}

fn block<'a>(info: &'a FontInfo, name: &str) -> &'a font_meta::BlockCoverage {
    info.coverage
        .blocks
        .iter()
        .find(|block| block.name == name)
        .unwrap_or_else(|| panic!("block {name} missing"))
}

#[test]
fn reads_a_static_truetype_font() {
    let info = inspect(&fixture("quicksand-regular.ttf")).unwrap();

    assert_eq!(info.format, FontFormat::TrueType);
    assert_eq!(info.family, "Quicksand");
    assert_eq!(info.style, "Regular");
    assert_eq!(info.full_name.as_deref(), Some("Quicksand Regular"));
    assert_eq!(info.postscript_name.as_deref(), Some("Quicksand-Regular"));
    assert_eq!(info.version.as_deref(), Some("Version 3.000"));
    assert_eq!(info.units_per_em, 1000);
    assert_eq!(info.glyph_count, 731);
    assert!(!info.is_variable);
    assert!(info.axes.is_empty());
    assert!(info.instances.is_empty());
    assert_eq!(
        info.features,
        ["frac", "kern", "liga", "locl", "mark", "mkmk"]
    );
}

#[test]
fn reports_licence_and_embedding_permissions() {
    let info = inspect(&fixture("quicksand-regular.ttf")).unwrap();

    assert_eq!(info.license.description, None);
    assert_eq!(
        info.license.url.as_deref(),
        Some("http://scripts.sil.org/OFL")
    );
    assert_eq!(info.license.kind, LicenseKind::Ofl);
    assert_eq!(info.embedding.fs_type, 0);
    assert_eq!(info.embedding.permission, EmbeddingPermission::Installable);
    assert!(!info.embedding.no_subsetting);
    assert!(!info.embedding.bitmap_only);
}

#[test]
fn measures_character_coverage_by_unicode_block() {
    let info = inspect(&fixture("quicksand-regular.ttf")).unwrap();

    assert_eq!(info.coverage.codepoints, 684);
    let basic = block(&info, "Basic Latin");
    assert_eq!((basic.covered, basic.total), (95, 95));
    let supplement = block(&info, "Latin-1 Supplement");
    assert_eq!((supplement.covered, supplement.total), (96, 96));
    assert!(
        info.coverage.blocks.iter().all(|block| block.covered > 0),
        "only blocks with at least one character are listed"
    );
}

#[test]
fn reads_the_same_font_through_woff() {
    let info = inspect(&fixture("quicksand-regular.woff")).unwrap();

    assert_eq!(info.format, FontFormat::Woff);
    assert_eq!(info.family, "Quicksand");
    assert_eq!(info.glyph_count, 731);
    assert_eq!(info.coverage.codepoints, 684);
}

#[test]
fn reads_a_variable_cff2_font_with_axes_and_named_instances() {
    let info = inspect(&fixture("cantarell-vf.otf")).unwrap();

    assert_eq!(info.format, FontFormat::OpenType);
    assert_eq!(info.family, "Cantarell");
    assert!(info.is_variable);
    assert_eq!(info.glyph_count, 1322);
    assert!(
        info.designer
            .as_deref()
            .unwrap()
            .starts_with("Dave Crossland")
    );
    assert!(
        info.license
            .description
            .as_deref()
            .unwrap()
            .contains("SIL Open Font License")
    );
    assert_eq!(info.license.kind, LicenseKind::Ofl);

    assert_eq!(info.axes.len(), 1);
    let weight = &info.axes[0];
    assert_eq!(weight.tag, "wght");
    assert_eq!(weight.name.as_deref(), Some("Weight"));
    assert_eq!(
        (weight.min, weight.default, weight.max),
        (100.0, 400.0, 800.0)
    );
    assert!(!weight.hidden);

    let names: Vec<_> = info.instances.iter().map(|i| i.name.as_str()).collect();
    assert_eq!(names, ["Thin", "Light", "Regular", "Bold", "Extra Bold"]);
    assert_eq!(info.instances[3].coordinates.get("wght"), Some(&700.0));

    assert_eq!(info.features.len(), 21);
    assert!(info.features.iter().any(|feature| feature == "ss01"));
    assert!(info.features.iter().any(|feature| feature == "tnum"));
}

#[test]
fn reads_a_variable_truetype_font_through_woff2() {
    let info = inspect(&fixture("onest-latin.woff2")).unwrap();

    assert_eq!(info.format, FontFormat::Woff2);
    assert_eq!(info.family, "Onest");
    assert!(info.is_variable);
    let weight = info.axes.iter().find(|axis| axis.tag == "wght").unwrap();
    assert_eq!((weight.min, weight.max), (100.0, 900.0));
}

#[test]
fn serialises_to_camel_case_json_for_the_browser() {
    let info = inspect(&fixture("cantarell-vf.otf")).unwrap();
    let json = serde_json::to_value(&info).unwrap();

    assert_eq!(json["format"], "otf");
    assert_eq!(json["glyphCount"], 1322);
    assert_eq!(json["unitsPerEm"], 1000);
    assert_eq!(json["isVariable"], true);
    assert_eq!(json["license"]["kind"], "ofl");
    assert_eq!(json["embedding"]["permission"], "installable");
    assert_eq!(json["instances"][0]["coordinates"]["wght"], 100.0);
}

#[test]
fn rejects_an_empty_file() {
    assert!(matches!(inspect(&[]), Err(FontError::UnknownFormat)));
}

#[test]
fn rejects_files_that_are_not_fonts() {
    let error = inspect(b"%PDF-1.7 definitely not a font").unwrap_err();
    assert!(matches!(error, FontError::UnknownFormat));
    assert_eq!(error.code(), "unknown-format");
}

#[test]
fn rejects_font_collections() {
    let mut bytes = b"ttcf".to_vec();
    bytes.extend_from_slice(&[0, 1, 0, 0, 0, 0, 0, 0]);
    assert!(matches!(inspect(&bytes), Err(FontError::Collection)));
}

#[test]
fn rejects_truncated_fonts() {
    let bytes = fixture("quicksand-regular.ttf");
    let error = inspect(&bytes[..200]).unwrap_err();
    assert!(matches!(error, FontError::Malformed(_)), "{error:?}");
}

#[test]
fn rejects_corrupt_woff2() {
    let mut bytes = fixture("onest-latin.woff2");
    bytes.truncate(400);
    assert!(matches!(inspect(&bytes), Err(FontError::Malformed(_))));
}

#[test]
fn rejects_files_over_the_size_limit_before_parsing() {
    let mut bytes = vec![0_u8; MAX_FONT_BYTES + 1];
    bytes[..4].copy_from_slice(&[0, 1, 0, 0]);
    let error = inspect(&bytes).unwrap_err();
    assert!(matches!(error, FontError::TooLarge { .. }));
    assert_eq!(error.code(), "too-large");
}
