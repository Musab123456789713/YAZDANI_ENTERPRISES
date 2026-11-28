-- Google OAuth account linking.
-- Columns google_id and avatar_url already exist on remote USERS.
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
  ON USERS(google_id)
  WHERE google_id IS NOT NULL AND google_id <> '';