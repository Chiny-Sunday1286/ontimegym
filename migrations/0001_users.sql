-- 0001_users.sql — member accounts for OnTime Gym
-- Apply: npx wrangler d1 execute ontimegym-leads --remote --file=migrations/0001_users.sql

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,          -- pbkdf2$sha256$<iterations>$<salt-b64>$<hash-b64>
  display_name  TEXT,
  tier          TEXT NOT NULL DEFAULT 'trial',
  created_at    TEXT NOT NULL,
  last_login    TEXT
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- lightweight brute-force / signup-abuse throttle
CREATE TABLE IF NOT EXISTS auth_events (
  ip   TEXT NOT NULL,
  kind TEXT NOT NULL,
  at   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_events ON auth_events(ip, kind, at);
