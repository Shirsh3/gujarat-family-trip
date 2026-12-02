-- Add immutable identity to the shared authentication service.
ALTER TABLE trip_users ADD COLUMN user_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_trip_users_user_id ON trip_users(user_id);
