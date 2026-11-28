-- SQLite cannot alter a CHECK constraint in place, so rebuild USERS with the
-- new role vocabulary. Existing non-admin roles become 'user'.
CREATE TABLE IF NOT EXISTS USERS_NEW (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  google_id TEXT,
  avatar_url TEXT
);

INSERT INTO USERS_NEW (
  id, full_name, email, password_hash, salt, role, is_active,
  created_at, updated_at, google_id, avatar_url
)
SELECT
  id, full_name, email, password_hash, salt,
  CASE WHEN role = 'admin' THEN 'admin' ELSE 'user' END,
  is_active, created_at, updated_at, google_id, avatar_url
FROM USERS;

DROP TABLE USERS;
ALTER TABLE USERS_NEW RENAME TO USERS;

-- Recreate the partial unique index from 0002 after the table swap.
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
  ON USERS(google_id)
  WHERE google_id IS NOT NULL AND google_id <> '';
