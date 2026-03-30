-- Migration: Create books table
CREATE TABLE IF NOT EXISTS books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  img TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
