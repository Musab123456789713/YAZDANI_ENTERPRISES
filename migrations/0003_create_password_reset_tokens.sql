-- One-time password reset tokens. Only SHA-256 hashes are stored; the raw
-- token is emailed to the user and never persisted.
CREATE TABLE IF NOT EXISTS PASSWORD_RESET_TOKENS (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES USERS(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token_hash
  ON PASSWORD_RESET_TOKENS(token_hash);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id
  ON PASSWORD_RESET_TOKENS(user_id);
