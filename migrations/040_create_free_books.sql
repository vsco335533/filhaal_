-- Migration: Create free_books table
CREATE TABLE IF NOT EXISTS free_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255),
  image_url TEXT,
  image_public_id VARCHAR(255),
  pdf_url TEXT NOT NULL,
  pdf_public_id VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_free_books_created_at ON free_books(created_at DESC);
