-- Google OAuth account linking.
-- Google-only accounts store '' in password_hash and salt so the existing
-- NOT NULL constraints on USERS remain satisfied without recreating the table.
ALTER TABLE USERS ADD COLUMN google_id TEXT;
ALTER TABLE USERS ADD COLUMN avatar_url TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id
  ON USERS(google_id)
  WHERE google_id IS NOT NULL AND google_id <> '';
