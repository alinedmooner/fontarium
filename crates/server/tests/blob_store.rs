//! Content-addressed file storage on disk.
#![allow(clippy::unwrap_used, missing_docs)]

use font_pipeline::ContentHash;
use server::blobs::{BlobKind, BlobStore, DiskBlobStore};

fn hash() -> ContentHash {
    ContentHash::parse("766f6d81bc3ddc2201ec59be9b18d917e1f6fbb8600c69b573791bb7d01ac94c").unwrap()
}

#[tokio::test]
async fn stores_files_by_hash_in_sharded_directories() {
    let dir = tempfile::tempdir().unwrap();
    let store = DiskBlobStore::new(dir.path());
    store
        .put(&hash(), BlobKind::Woff2, b"wOF2data".to_vec())
        .await
        .unwrap();
    let path = dir.path().join("76").join(format!("{}.woff2", hash()));
    assert_eq!(std::fs::read(path).unwrap(), b"wOF2data");
}

#[tokio::test]
async fn reads_back_what_it_stored() {
    let dir = tempfile::tempdir().unwrap();
    let store = DiskBlobStore::new(dir.path());
    store
        .put(&hash(), BlobKind::TrueType, b"ttf".to_vec())
        .await
        .unwrap();
    assert_eq!(
        store.get(&hash(), BlobKind::TrueType).await.unwrap(),
        Some(b"ttf".to_vec())
    );
    assert_eq!(store.get(&hash(), BlobKind::Woff2).await.unwrap(), None);
}

#[tokio::test]
async fn storing_the_same_file_twice_is_harmless() {
    let dir = tempfile::tempdir().unwrap();
    let store = DiskBlobStore::new(dir.path());
    store
        .put(&hash(), BlobKind::Woff2, b"one".to_vec())
        .await
        .unwrap();
    store
        .put(&hash(), BlobKind::Woff2, b"one".to_vec())
        .await
        .unwrap();
    assert!(store.exists(&hash(), BlobKind::Woff2).await.unwrap());
}

#[tokio::test]
async fn leaves_no_temporary_files_behind() {
    let dir = tempfile::tempdir().unwrap();
    let store = DiskBlobStore::new(dir.path());
    store
        .put(&hash(), BlobKind::OpenType, b"otf".to_vec())
        .await
        .unwrap();
    let names: Vec<_> = std::fs::read_dir(dir.path().join("76"))
        .unwrap()
        .map(|entry| entry.unwrap().file_name().into_string().unwrap())
        .collect();
    assert_eq!(names, [format!("{}.otf", hash())]);
}

#[test]
fn kinds_have_web_extensions_and_types() {
    assert_eq!(BlobKind::Woff2.extension(), "woff2");
    assert_eq!(BlobKind::Woff2.content_type(), "font/woff2");
    assert_eq!(BlobKind::TrueType.content_type(), "font/ttf");
    assert_eq!(BlobKind::OpenType.content_type(), "font/otf");
}
