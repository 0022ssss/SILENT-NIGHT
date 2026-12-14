CREATE TABLE IF NOT EXISTS scores (
  run         uuid        PRIMARY KEY,
  player_id   uuid        NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  role        text        NOT NULL CHECK (role IN ('santa', 'dad')),
  time_ms     integer     NOT NULL CHECK (time_ms BETWEEN 1000 AND 3600000),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS scores_role_time ON scores (role, time_ms);
