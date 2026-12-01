//! Character coverage of a font, grouped by Unicode block.

use serde::Serialize;

/// How many characters of one Unicode block the font maps.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub struct BlockCoverage {
    /// Unicode block name, e.g. `Basic Latin`.
    pub name: &'static str,
    /// Characters of the block the font maps to a glyph.
    pub covered: u32,
    /// Size of the block's range. Ranges skip control characters, so Basic
    /// Latin and Latin-1 Supplement can reach 100 %.
    pub total: u32,
}

/// Character coverage of a font.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS), ts(export))]
pub struct Coverage {
    /// Number of Unicode code points mapped by `cmap`.
    pub codepoints: u32,
    /// Blocks with at least one mapped character, in Unicode order.
    pub blocks: Vec<BlockCoverage>,
}

/// The blocks reported, as inclusive ranges. Chosen for type design work:
/// Latin in depth, the major scripts, and the symbol blocks a UI uses.
const BLOCKS: &[(&str, u32, u32)] = &[
    ("Basic Latin", 0x0020, 0x007E),
    ("Latin-1 Supplement", 0x00A0, 0x00FF),
    ("Latin Extended-A", 0x0100, 0x017F),
    ("Latin Extended-B", 0x0180, 0x024F),
    ("IPA Extensions", 0x0250, 0x02AF),
    ("Spacing Modifier Letters", 0x02B0, 0x02FF),
    ("Combining Diacritical Marks", 0x0300, 0x036F),
    ("Greek and Coptic", 0x0370, 0x03FF),
    ("Cyrillic", 0x0400, 0x04FF),
    ("Cyrillic Supplement", 0x0500, 0x052F),
    ("Armenian", 0x0530, 0x058F),
    ("Hebrew", 0x0590, 0x05FF),
    ("Arabic", 0x0600, 0x06FF),
    ("Devanagari", 0x0900, 0x097F),
    ("Bengali", 0x0980, 0x09FF),
    ("Thai", 0x0E00, 0x0E7F),
    ("Georgian", 0x10A0, 0x10FF),
    ("Hangul Jamo", 0x1100, 0x11FF),
    ("Latin Extended Additional", 0x1E00, 0x1EFF),
    ("Greek Extended", 0x1F00, 0x1FFF),
    ("General Punctuation", 0x2000, 0x206F),
    ("Superscripts and Subscripts", 0x2070, 0x209F),
    ("Currency Symbols", 0x20A0, 0x20CF),
    ("Letterlike Symbols", 0x2100, 0x214F),
    ("Number Forms", 0x2150, 0x218F),
    ("Arrows", 0x2190, 0x21FF),
    ("Mathematical Operators", 0x2200, 0x22FF),
    ("Box Drawing", 0x2500, 0x257F),
    ("Geometric Shapes", 0x25A0, 0x25FF),
    ("Latin Extended-C", 0x2C60, 0x2C7F),
    ("Hiragana", 0x3040, 0x309F),
    ("Katakana", 0x30A0, 0x30FF),
    ("CJK Unified Ideographs", 0x4E00, 0x9FFF),
    ("Latin Extended-D", 0xA720, 0xA7FF),
    ("Hangul Syllables", 0xAC00, 0xD7AF),
    ("Private Use Area", 0xE000, 0xF8FF),
    ("Alphabetic Presentation Forms", 0xFB00, 0xFB4F),
];

/// Groups mapped code points by block.
///
/// `codepoints` may be in any order and may repeat (`cmap` subtables overlap).
pub fn measure(codepoints: impl IntoIterator<Item = u32>) -> Coverage {
    let mut unique: Vec<u32> = codepoints.into_iter().collect();
    unique.sort_unstable();
    unique.dedup();

    let blocks = BLOCKS
        .iter()
        .filter_map(|&(name, start, end)| {
            let from = unique.partition_point(|&cp| cp < start);
            let to = unique.partition_point(|&cp| cp <= end);
            let covered = u32::try_from(to - from).unwrap_or(u32::MAX);
            (covered > 0).then_some(BlockCoverage {
                name,
                covered,
                total: end - start + 1,
            })
        })
        .collect();

    Coverage {
        codepoints: u32::try_from(unique.len()).unwrap_or(u32::MAX),
        blocks,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_unique_code_points_and_groups_them() {
        let coverage = measure([0x41, 0x42, 0x41, 0xE9, 0x20AC]);
        assert_eq!(coverage.codepoints, 4);
        let names: Vec<_> = coverage.blocks.iter().map(|block| block.name).collect();
        assert_eq!(
            names,
            ["Basic Latin", "Latin-1 Supplement", "Currency Symbols"]
        );
        assert_eq!(coverage.blocks[0].covered, 2);
        assert_eq!(coverage.blocks[0].total, 95);
    }

    #[test]
    fn ignores_control_characters_in_block_counts() {
        let coverage = measure([0x0000, 0x000D, 0x0020]);
        assert_eq!(coverage.codepoints, 3);
        assert_eq!(coverage.blocks[0].covered, 1);
    }

    #[test]
    fn block_ranges_are_ordered_and_disjoint() {
        assert!(BLOCKS.windows(2).all(|pair| pair[0].2 < pair[1].1));
    }
}
