-- Add quantity column to cart_items table
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1;

-- To handle existing items and ensure future ones have at least 1
UPDATE cart_items SET quantity = 1 WHERE quantity IS NULL;

-- Remove the unique constraint on (user_id, book_id) so we can handle it via quantity column UPDATES
-- Wait, actually keep it but use it for ON CONFLICT logic in the controller.
-- The unique constraint already exists from migration 025.
