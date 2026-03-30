
-- Add login_count and current_session_token to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS login_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS current_session_token TEXT;
