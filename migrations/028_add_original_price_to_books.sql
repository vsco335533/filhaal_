-- Migration: Add original_price column to books table
ALTER TABLE books ADD COLUMN IF NOT EXISTS original_price NUMERIC(10,2);

-- Update existing books to have an original_price (1.5x of price as fallback)
UPDATE books SET original_price = ROUND(price * 1.5, 2) WHERE original_price IS NULL;
