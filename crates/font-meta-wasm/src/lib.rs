//! WebAssembly bindings of [`font_meta`] for the browser.
//!
//! Built with `pnpm build:wasm`, which runs `wasm-bindgen --target web`. The
//! web app loads the module on first use and wraps it in its `FontParser`
//! adapter (`web/src/platform/font-meta/parser.ts`).

use serde::Serialize;
use wasm_bindgen::prelude::*;

/// Error payload thrown to JavaScript: a stable code and a readable message.
#[derive(Serialize)]
struct JsFontError {
    code: &'static str,
    message: String,
}

/// Serialises a value to plain JavaScript objects (maps become objects).
fn to_js<T: Serialize>(value: &T) -> Result<JsValue, JsValue> {
    value
        .serialize(&serde_wasm_bindgen::Serializer::json_compatible())
        .map_err(|error| JsValue::from_str(&error.to_string()))
}

/// Inspects a font file and returns its `FontInfo` as a plain object.
///
/// # Errors
///
/// Throws `{ code, message }` when the file is not a readable single font;
/// see `font_meta::FontError` for the codes.
#[wasm_bindgen]
pub fn inspect(bytes: &[u8]) -> Result<JsValue, JsValue> {
    match font_meta::inspect(bytes) {
        Ok(info) => to_js(&info),
        Err(error) => Err(to_js(&JsFontError {
            code: error.code(),
            message: error.to_string(),
        })?),
    }
}

/// The largest font file accepted, in bytes.
#[wasm_bindgen(js_name = maxFontBytes)]
pub fn max_font_bytes() -> u32 {
    u32::try_from(font_meta::MAX_FONT_BYTES).unwrap_or(u32::MAX)
}
