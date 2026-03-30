-- Migration: Add is_popular column to books table
ALTER TABLE books ADD COLUMN is_popular BOOLEAN DEFAULT false;
