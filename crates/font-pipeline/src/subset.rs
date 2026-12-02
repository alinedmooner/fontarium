//! Subsetting a sanitized font to the characters a site needs, with `skera`
//! (the fontations port of the HarfBuzz subsetter, pure Rust).
//!
//! Subsets keep layout features, variation axes and the licence records, so
//! an OFL font stays compliant after subsetting.

use font_meta::FontInfo;
use read_fonts::FontRef;
use read_fonts::collections::IntSet;
use read_fonts::types::{GlyphId, NameId, Tag};
use skera::{DEFAULT_DROP_TABLES, DEFAULT_LAYOUT_FEATURES, Plan, SubsetFlags, subset_font};

use crate::{PipelineError, to_woff2};

/// Named Unicode ranges, as Google Fonts splits its CSS.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum UnicodePreset {
    /// Western European.
    Latin,
    /// Central and Eastern European Latin, and more.
    LatinExt,
    /// Russian, Ukrainian and other Cyrillic languages.
    Cyrillic,
    /// Modern Greek.
    Greek,
    /// Vietnamese.
    Vietnamese,
}

impl UnicodePreset {
    /// Every preset, in display order.
    pub const ALL: [Self; 5] = [
        Self::Latin,
        Self::LatinExt,
        Self::Cyrillic,
        Self::Greek,
        Self::Vietnamese,
    ];

    /// Stable id used by the API.
    pub fn id(self) -> &'static str {
        match self {
            Self::Latin => "latin",
            Self::LatinExt => "latin-ext",
            Self::Cyrillic => "cyrillic",
            Self::Greek => "greek",
            Self::Vietnamese => "vietnamese",
        }
    }

    /// The preset with this id.
    pub fn from_id(id: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|preset| preset.id() == id)
    }

    /// Inclusive code point ranges.
    fn ranges(self) -> &'static [(u32, u32)] {
        match self {
            Self::Latin => &[
                (0x0000, 0x00FF),
                (0x0131, 0x0131),
                (0x0152, 0x0153),
                (0x02BB, 0x02BC),
                (0x02C6, 0x02C6),
                (0x02DA, 0x02DA),
                (0x02DC, 0x02DC),
                (0x0304, 0x0304),
                (0x0308, 0x0308),
                (0x0329, 0x0329),
                (0x2000, 0x206F),
                (0x20AC, 0x20AC),
                (0x2122, 0x2122),
                (0x2191, 0x2191),
                (0x2193, 0x2193),
                (0x2212, 0x2212),
                (0x2215, 0x2215),
                (0xFEFF, 0xFEFF),
                (0xFFFD, 0xFFFD),
            ],
            Self::LatinExt => &[
                (0x0100, 0x02BA),
                (0x02BD, 0x02C5),
                (0x02C7, 0x02CC),
                (0x02CE, 0x02D7),
                (0x02DD, 0x02FF),
                (0x0304, 0x0304),
                (0x0308, 0x0308),
                (0x0329, 0x0329),
                (0x1D00, 0x1DBF),
                (0x1E00, 0x1E9F),
                (0x1EF2, 0x1EFF),
                (0x2020, 0x2020),
                (0x20A0, 0x20AB),
                (0x20AD, 0x20C0),
                (0x2113, 0x2113),
                (0x2C60, 0x2C7F),
                (0xA720, 0xA7FF),
            ],
            Self::Cyrillic => &[
                (0x0301, 0x0301),
                (0x0400, 0x045F),
                (0x0490, 0x0491),
                (0x04B0, 0x04B1),
                (0x2116, 0x2116),
            ],
            Self::Greek => &[
                (0x0370, 0x0377),
                (0x037A, 0x037F),
                (0x0384, 0x038A),
                (0x038C, 0x038C),
                (0x038E, 0x03A1),
                (0x03A3, 0x03FF),
            ],
            Self::Vietnamese => &[
                (0x0102, 0x0103),
                (0x0110, 0x0111),
                (0x0128, 0x0129),
                (0x0168, 0x0169),
                (0x01A0, 0x01A1),
                (0x01AF, 0x01B0),
                (0x0300, 0x0301),
                (0x0303, 0x0304),
                (0x0308, 0x0309),
                (0x0323, 0x0323),
                (0x0329, 0x0329),
                (0x1EA0, 0x1EF9),
                (0x20AB, 0x20AB),
            ],
        }
    }
}

/// What to keep: the union of the presets and the characters of `text`.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct SubsetRequest {
    /// Unicode ranges to keep.
    pub presets: Vec<UnicodePreset>,
    /// Extra characters to keep.
    pub text: String,
}

/// A subset, ready to serve.
#[derive(Debug, Clone)]
pub struct SubsetFont {
    /// The subset as WOFF2.
    pub woff2: Vec<u8>,
    /// Metadata of the subset.
    pub info: FontInfo,
}

/// `name` IDs to keep: the HarfBuzz defaults (0–6) plus licence (13, 14).
const NAME_IDS: [u16; 9] = [0, 1, 2, 3, 4, 5, 6, 13, 14];

/// English (United States), the HarfBuzz default for `name` records.
const NAME_LANGUAGE: u16 = 0x0409;

/// Subsets a sanitized SFNT (TrueType or OpenType) and compresses it to WOFF2.
///
/// # Errors
///
/// [`PipelineError::EmptySubset`] when the request keeps no characters, and
/// [`PipelineError::Unprocessable`] when the font cannot be subset.
pub fn subset(sfnt: &[u8], request: &SubsetRequest) -> Result<SubsetFont, PipelineError> {
    let mut unicodes = IntSet::<u32>::empty();
    for preset in &request.presets {
        for &(start, end) in preset.ranges() {
            unicodes.insert_range(start..=end);
        }
    }
    for character in request.text.chars() {
        unicodes.insert(u32::from(character));
    }
    if unicodes.is_empty() {
        return Err(PipelineError::EmptySubset);
    }

    let font =
        FontRef::new(sfnt).map_err(|error| PipelineError::Unprocessable(error.to_string()))?;
    let mut name_ids = IntSet::<NameId>::empty();
    for id in NAME_IDS {
        name_ids.insert(NameId::new(id));
    }
    let mut name_languages = IntSet::<u16>::empty();
    name_languages.insert(NAME_LANGUAGE);
    let mut scripts = IntSet::<Tag>::empty();
    scripts.invert();
    let plan = Plan::new(
        &IntSet::<GlyphId>::empty(),
        &unicodes,
        &font,
        SubsetFlags::SUBSET_FLAGS_DEFAULT,
        &DEFAULT_DROP_TABLES.iter().copied().collect(),
        &scripts,
        &DEFAULT_LAYOUT_FEATURES.iter().copied().collect(),
        &name_ids,
        &name_languages,
    );
    let subset = subset_font(&font, &plan)
        .map_err(|error| PipelineError::Unprocessable(error.to_string()))?;
    let info = font_meta::inspect(&subset)
        .map_err(|error| PipelineError::Unprocessable(error.to_string()))?;
    Ok(SubsetFont {
        woff2: to_woff2(&subset)?,
        info,
    })
}
