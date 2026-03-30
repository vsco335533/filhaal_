-- Migration: Create pending_registrations table for OTP email verification
CREATE TABLE IF NOT EXISTS pending_registrations (
  id           SERIAL PRIMARY KEY,
  email        VARCHAR(255) UNIQUE NOT NULL,
  encrypted_password TEXT NOT NULL,
  full_name    VARCHAR(255) NOT NULL,
  otp          VARCHAR(6)   NOT NULL,
  otp_expires_at TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
