-- Migration: Create user_books table for purchases
CREATE TABLE IF NOT EXISTS user_books (
  id SERIAL PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id integer NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  purchase_date TIMESTAMP NOT NULL DEFAULT NOW(),
  payment_id TEXT,
  amount NUMERIC(10,2) NOT NULL,
  UNIQUE(user_id, book_id)
);
