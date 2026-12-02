# AGENTS.md

Rules for anyone, human or AI agent, who changes this repository. Read this file before you write code.

## Workflow

- **Never push to `main`.** Every change goes through a pull request. `main` is protected: pull request required, CI checks required, linear history, squash merge only.
- **Conventional Commits** for every commit and every pull request title: `feat(scope): …`, `fix: …`, `test: …`, `refactor: …`, `docs: …`, `chore: …`, `ci: …`. commitlint enforces it locally (lefthook) and CI checks the PR title.
- **One feature per pull request.** Branch names: `feat/<scope>`, `fix/<scope>`, `chore/<scope>`.
- **No assistant attribution.** No `Co-Authored-By` lines for AI assistants and no "Generated with" footers in commits or pull requests.
- Merge with squash once CI is green.

## Test-driven development

Every pull request follows red, green, refactor, and its commits show it:

1. `test(scope): …`: the failing tests that describe the behaviour.
2. `feat(scope): …` or `fix(scope): …`: the smallest change that makes them pass.
3. `refactor(scope): …`: optional clean-up with the tests still green.

Do not write production code without a failing test that requires it. A red commit imports code that does not exist yet, so it cannot pass type-aware lint: commit it with `LEFTHOOK_EXCLUDE=eslint git commit …`. Every other hook still runs, and CI checks the pull request head. Tests describe behaviour, not implementation details.

- Web: Vitest in browser mode (real Chromium, so `FontFace` and `document.fonts` are real) with `@solidjs/testing-library`.
- End-to-end: Playwright specs in `web/e2e/` run against the release binary with development sign-in (`pnpm test:e2e`). Add a flow there when a feature crosses the browser and the server.
- Rust: `cargo test`, with small OFL-licensed font fixtures under `crates/*/tests/fixtures/`.

## Documentation comments

Everything exported carries a doc comment in the JavaDoc family. Lint fails without it.

- TypeScript: JSDoc (`/** … */`) with a summary sentence, `@param`, `@returns` and `@example` where it helps. Do not repeat TypeScript types inside JSDoc.
- Rust: rustdoc (`///` and `//!`). Crates set `#![deny(missing_docs)]`.
- Comments explain _why_. The code already says _what_.

## Design patterns

Pick the simplest pattern that fits the feature, following [patterns.dev](https://www.patterns.dev) for the web side.

| Where                              | Pattern                                                                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `web/src/platform/`                | Adapter: ports (`FontLoader`, `FontParser`, `WorkspaceStore`, `ApiClient`) with a real implementation and an in-memory fake for tests |
| `web/src/features/*`               | Provider pattern + primitives (Solid's equivalent of hooks): `createFontLibrary()`, `createAxisState()`                               |
| `web/src/features/*`               | Container/presentational: views receive values; state lives in primitives                                                             |
| `web/src/ui/`                      | Compound components: `Tabs`, `Dialog`                                                                                                 |
| `web/src/features/scenarios`       | Strategy + registry: each preview scenario is a pluggable entry                                                                       |
| Routes, WebAssembly, heavy exports | Dynamic import and import on interaction                                                                                              |
| Rust pipeline                      | Typestate: `Unverified → Sanitized → Converted`                                                                                       |
| Rust server                        | Repository for data access; Strategy traits for `BlobStore`, `OAuthProvider`, `LicensePolicy`; newtypes for ids and hashes            |

## Solid 2

Solid 2 is not React and not Solid 1. Before writing components, read `node_modules/solid-js/CHEATSHEET.md` (installed in `web/`). The three rules:

1. Read props, never destructure them; pass values, not accessors.
2. `createEffect(compute, apply)` takes two functions.
3. Write stores through the draft: `setStore(s => { s.x = 1; })`.

Imports: `render`, `Portal`, `dynamic` from `@solidjs/web`; everything else from `solid-js`. In tests, call `flush()` after a write before asserting.

## Design system

The UI uses the Alined Labs design system, vendored in `web/src/design-system/`. Do not edit those files; they are copied from the design system's `dist/` build.

- Use the semantic tokens (`--bg`, `--text-body`, `--border-hairline`, `--space-*`, `--type-*`, `--radius-*`, `--duration-*`, `--ease-*`) and the `.al-*` component classes. Never hard-code a hex value, font size or duration.
- Black and white, no accent colour, no gradients. Structure with 1px hairlines; shadows only on floating layers.
- Onest for text, JetBrains Mono for eyebrows, indices and data.
- Motion: no bounce, reveals travel the diagonal from bottom-left, honour `prefers-reduced-motion`.
- Brand: Fontarium has its own mark (a geometric f with a dot), defined once in `web/src/brand/mark.ts` and used by `BrandMark`, `Wordmark`, the `Loader` and the favicons. Never use the Alined Labs mark, lockup or favicons. After changing the mark, run `pnpm --filter @fontarium/web brand:favicons`.
- Icons: Lucide at 1.5px stroke. No emoji.
- Copy: English, sentence case, full stops, no exclamation marks, no superlatives. The middle dot (·) separates metadata.
- Accessibility: visible focus, targets of at least 24px, labels on every input, contrast of at least 4.5:1 in both themes.
- Check every page at 375, 768, 1024 and 1440 px, in light and dark themes.

## Code style

- TypeScript strict mode. No `any`; no non-null assertions without a comment saying why.
- Rust: `cargo fmt`, `cargo clippy -- -D warnings`. No `unwrap()` outside tests.
- Pin dependency versions exactly. Check the registry before adding one; prefer the platform and the standard library.
- Fonts are untrusted input: always enforce size limits, and never persist or serve a font that has not been sanitized on the server.
