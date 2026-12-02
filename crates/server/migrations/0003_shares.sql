-- Private share links: a secret slug opens a read-only pairing or comparison.
CREATE TABLE shares (
    slug          TEXT PRIMARY KEY NOT NULL CHECK (length(slug) = 32),
    owner         TEXT NOT NULL,
    kind          TEXT NOT NULL CHECK (kind IN ('pairing', 'comparison')),
    payload_json  TEXT NOT NULL,
    created_at    TEXT NOT NULL
);

CREATE INDEX shares_owner ON shares (owner, created_at);
