//! Content hashes: the identity of a stored font.

use std::fmt;

use sha2::{Digest, Sha256};

/// SHA-256 of a file as 64 lowercase hex digits.
///
/// A newtype so that only validated hashes reach file paths and SQL: a value
/// of this type can never contain `/`, `.` or anything but `[0-9a-f]`.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct ContentHash(String);

impl ContentHash {
    /// Hashes some bytes.
    pub fn of(bytes: &[u8]) -> Self {
        Self(hex::encode(Sha256::digest(bytes)))
    }

    /// Accepts a hash from untrusted input (a URL, a database row).
    ///
    /// Returns `None` unless it is exactly 64 lowercase hex digits.
    pub fn parse(value: &str) -> Option<Self> {
        let valid = value.len() == 64
            && value
                .bytes()
                .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte));
        valid.then(|| Self(value.to_owned()))
    }

    /// The hex digits.
    pub fn as_str(&self) -> &str {
        &self.0
    }

    /// The first two hex digits, used to shard files into directories.
    pub fn shard(&self) -> &str {
        &self.0[..2]
    }
}

impl fmt::Display for ContentHash {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(&self.0)
    }
}
