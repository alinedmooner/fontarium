-- Publishing: who declared the right to redistribute a font, and when.
ALTER TABLE fonts ADD COLUMN rights_declared_by TEXT;
ALTER TABLE fonts ADD COLUMN rights_declared_at TEXT;

CREATE INDEX fonts_public ON fonts (visibility, created_at);

-- Files taken down. Their hashes are kept so they cannot be uploaded again.
CREATE TABLE blocked_hashes (
    sha256      TEXT PRIMARY KEY NOT NULL CHECK (length(sha256) = 64),
    reason      TEXT NOT NULL,
    created_at  TEXT NOT NULL
);
