//! The upload pipeline on real OFL fonts. Hashes come from `sha256sum`.
#![allow(clippy::unwrap_used, clippy::expect_used, missing_docs)]

use font_meta::FontFormat;
use font_pipeline::{ContentHash, MAX_UPLOAD_BYTES, PipelineError, Upload};

fn fixture(name: &str) -> Vec<u8> {
    let path = format!(
        "{}/../font-meta/tests/fixtures/{name}",
        env!("CARGO_MANIFEST_DIR")
    );
    std::fs::read(&path).unwrap_or_else(|error| panic!("{path}: {error}"))
}

fn process(name: &str) -> font_pipeline::ProcessedFont {
    Upload::new(fixture(name))
        .unwrap()
        .sanitize()
        .unwrap()
        .convert()
        .unwrap()
}

#[test]
fn identifies_a_font_by_the_hash_of_the_uploaded_file() {
    let font = process("quicksand-regular.ttf");
    assert_eq!(
        font.hash.as_str(),
        "766f6d81bc3ddc2201ec59be9b18d917e1f6fbb8600c69b573791bb7d01ac94c"
    );
    assert_eq!(font.original_size, 95_440);
    assert_eq!(font.format, FontFormat::TrueType);
}

#[test]
fn converts_to_a_woff2_that_decodes_to_the_same_font() {
    let font = process("quicksand-regular.ttf");
    assert_eq!(&font.woff2[..4], b"wOF2");
    assert!(font.woff2.len() < font.original_size);
    let decoded = woofwoof::decompress(&font.woff2).unwrap();
    let info = font_meta::inspect(&decoded).unwrap();
    assert_eq!(info.family, "Quicksand");
    assert_eq!(info.glyph_count, 731);
}

#[test]
fn reads_metadata_from_the_sanitized_font() {
    let font = process("quicksand-regular.ttf");
    assert_eq!(font.info.family, "Quicksand");
    assert_eq!(&font.sfnt[..4], &[0, 1, 0, 0]);
}

#[test]
fn handles_variable_cff2_fonts() {
    let font = process("cantarell-vf.otf");
    assert_eq!(
        font.hash.as_str(),
        "2b77edbd4fef6bb2683dd25dba4c7ba285ad07d6566291623a4225af789a3aaf"
    );
    assert_eq!(font.format, FontFormat::OpenType);
    assert!(font.info.is_variable);
    assert_eq!(&font.woff2[..4], b"wOF2");
}

#[test]
fn accepts_woff_and_woff2_uploads() {
    let woff2 = process("onest-latin.woff2");
    assert_eq!(woff2.format, FontFormat::Woff2);
    assert_eq!(woff2.info.family, "Onest");
    assert_eq!(
        woff2.hash.as_str(),
        "052df74533250c2e0ca0c4bdd32de594e107d99c1648e63820ef9c6142067828"
    );

    let woff = process("quicksand-regular.woff");
    assert_eq!(woff.format, FontFormat::Woff);
    assert_eq!(woff.info.glyph_count, 731);
}

#[test]
fn rejects_oversized_uploads_before_reading_them() {
    let mut bytes = vec![0_u8; MAX_UPLOAD_BYTES + 1];
    bytes[..4].copy_from_slice(&[0, 1, 0, 0]);
    let error = Upload::new(bytes).unwrap_err();
    assert!(matches!(error, PipelineError::TooLarge { .. }));
    assert_eq!(error.code(), "too-large");
}

#[test]
fn rejects_files_that_are_not_single_fonts() {
    assert_eq!(
        Upload::new(b"%PDF-1.7".to_vec()).unwrap_err().code(),
        "unknown-format"
    );
    assert_eq!(
        Upload::new(b"ttcf\0\x01\0\0".to_vec()).unwrap_err().code(),
        "collection"
    );
}

#[test]
fn rejects_fonts_the_sanitizer_refuses() {
    let mut bytes = fixture("quicksand-regular.ttf");
    // Keep the signature and table directory, destroy the table data.
    for byte in bytes.iter_mut().skip(400) {
        *byte = 0xAB;
    }
    let error = Upload::new(bytes).unwrap().sanitize().unwrap_err();
    assert!(matches!(error, PipelineError::Unsafe), "{error:?}");
    assert_eq!(error.code(), "unsafe");
}

#[test]
fn content_hashes_are_validated() {
    assert!(
        ContentHash::parse("766f6d81bc3ddc2201ec59be9b18d917e1f6fbb8600c69b573791bb7d01ac94c")
            .is_some()
    );
    assert!(ContentHash::parse("766F6D").is_none());
    assert!(ContentHash::parse("../../etc/passwd").is_none());
    assert!(ContentHash::parse(&"g".repeat(64)).is_none());
}
