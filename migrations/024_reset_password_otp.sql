-- Add OTP fields to users table for password reset
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS reset_otp TEXT,
ADD COLUMN IF NOT EXISTS reset_otp_expires_at TIMESTAMPTZ;
