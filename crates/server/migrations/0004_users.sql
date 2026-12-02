-- Accounts, created on first sign-in with an OAuth provider.
CREATE TABLE users (
    id              TEXT PRIMARY KEY NOT NULL,
    provider        TEXT NOT NULL,
    provider_id     TEXT NOT NULL,
    login           TEXT NOT NULL,
    name            TEXT,
    avatar_url      TEXT,
    -- Random per user; rotating it signs the user out everywhere.
    session_secret  TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    UNIQUE (provider, provider_id)
);
