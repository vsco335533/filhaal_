-- =============================================
-- Create Post Types Table and Alter Posts Type
-- =============================================

CREATE TABLE IF NOT EXISTS post_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now()
);

-- Seed initial values
INSERT INTO post_types (name, slug) VALUES
  ('Research', 'research'),
  ('Field Study', 'field-study'),
  ('Opinion', 'opinion')
ON CONFLICT (slug) DO NOTHING;

-- Alter posts table: change type from ENUM to TEXT
-- We need to handle the conversion. Since post_type is an enum, casting to text works directly.
ALTER TABLE posts ALTER COLUMN type TYPE TEXT;
