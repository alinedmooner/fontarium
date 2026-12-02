-- Collections: named, ordered groups of an account's fonts.
CREATE TABLE collections (
    id          TEXT PRIMARY KEY NOT NULL,
    owner       TEXT NOT NULL,
    name        TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
    created_at  TEXT NOT NULL
);

CREATE INDEX collections_owner ON collections (owner);

-- Deleting a font or a collection removes its memberships.
CREATE TABLE collection_fonts (
    collection_id  TEXT NOT NULL REFERENCES collections (id) ON DELETE CASCADE,
    font_id        TEXT NOT NULL REFERENCES fonts (id) ON DELETE CASCADE,
    position       INTEGER NOT NULL,
    PRIMARY KEY (collection_id, font_id)
);
