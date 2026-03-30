-- Add extended login tracking to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS last_login_at timestamptz,
ADD COLUMN IF NOT EXISTS last_login_ip text,
ADD COLUMN IF NOT EXISTS failed_login_attempts int DEFAULT 0;
