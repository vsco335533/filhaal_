-- Add phone_number to users and pending_registrations
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number text UNIQUE;
ALTER TABLE pending_registrations ADD COLUMN IF NOT EXISTS phone_number text;
