CREATE TABLE IF NOT EXISTS players (
  id          uuid        PRIMARY KEY,
  token_hash  text        NOT NULL,
  name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 12),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
