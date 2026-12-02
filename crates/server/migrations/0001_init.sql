-- Fontarium schema, version 1.
-- Timestamps are ISO-8601 text in UTC; JSON lives in TEXT columns. Both keep
-- a later move to Postgres simple.

-- One row per stored file, addressed by the SHA-256 of the original upload.
-- The same file uploaded twice is stored once.
CREATE TABLE font_files (
    sha256       TEXT PRIMARY KEY NOT NULL CHECK (length(sha256) = 64),
    size         INTEGER NOT NULL CHECK (size > 0),
    format       TEXT NOT NULL CHECK (format IN ('ttf', 'otf', 'woff', 'woff2')),
    woff2_size   INTEGER NOT NULL CHECK (woff2_size > 0),
    created_at   TEXT NOT NULL
);

-- A font as someone owns it: metadata read on the server and its visibility.
CREATE TABLE fonts (
    id           TEXT PRIMARY KEY NOT NULL,
    sha256       TEXT NOT NULL REFERENCES font_files (sha256),
    owner        TEXT NOT NULL,
    family       TEXT NOT NULL,
    style        TEXT NOT NULL,
    info_json    TEXT NOT NULL,
    visibility   TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
    created_at   TEXT NOT NULL,
    UNIQUE (owner, sha256)
);

CREATE INDEX fonts_owner ON fonts (owner, created_at);
