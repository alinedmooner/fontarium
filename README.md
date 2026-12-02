# Fontarium

Preview your own fonts in real interface layouts, compare them side by side and pair them, then export production-ready CSS and WOFF2.

Status: proof of concept, in development. Not deployed.

## What it does

- Drop TTF, OTF, WOFF or WOFF2 files and preview them instantly. Nothing leaves your browser until you choose to save.
- See each font in real layouts: hero, headings h1–h6, body text, cards and a carousel.
- Move variable axes and switch named instances and OpenType features.
- Compare several fonts with the same text and the same axes.
- Pair a heading, body and accent font.

## Stack

- `web/`: Solid 2 single-page app built with Vite, styled with the Alined Labs design system.
- `crates/`: Rust. Font metadata shared between the browser (WebAssembly) and the server, the font pipeline (sanitize, convert to WOFF2, subset) and an Axum server with SQLite.

## Development

Requirements: Node 24+, pnpm 12+, Rust stable.

Install `wasm-bindgen-cli` once, at the version pinned in `Cargo.toml`:
`cargo install wasm-bindgen-cli --version 0.2.130 --locked`.

```sh
pnpm install
pnpm build:wasm # compile font-meta to WebAssembly (needed before dev, tests and builds)
pnpm dev        # web app on http://localhost:5173
pnpm test       # unit and component tests in a real Chromium
pnpm lint
pnpm typecheck
pnpm build
pnpm start      # build everything and run the server on http://localhost:3000
pnpm test:rust  # Rust tests
pnpm lint:rust  # rustfmt and clippy
pnpm gen:types  # regenerate TypeScript types from the Rust structs
```

Contribution rules are in [AGENTS.md](AGENTS.md).
