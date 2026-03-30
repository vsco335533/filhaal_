-- =============================================
-- Create saved_articles table
-- =============================================

CREATE TABLE IF NOT EXISTS saved_articles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    created_at timestamptz DEFAULT now(),
    UNIQUE(user_id, post_id)
);

-- Index for faster lookup by user
CREATE INDEX IF NOT EXISTS idx_saved_articles_user_id ON saved_articles(user_id);
