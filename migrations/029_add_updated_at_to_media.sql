-- Add updated_at to media table
ALTER TABLE media ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Update existing rows (if any)
UPDATE media SET updated_at = created_at WHERE updated_at IS NULL;

-- Add trigger for updated_at
DROP TRIGGER IF EXISTS update_media_updated_at ON media;
CREATE TRIGGER update_media_updated_at
  BEFORE UPDATE ON media
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
