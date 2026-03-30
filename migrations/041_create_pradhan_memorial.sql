-- Migration: 041_create_pradhan_memorial
-- Description: Create separate table for Pradhan Memorial issues

CREATE TABLE IF NOT EXISTS pradhan_memorial (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    pdf_url TEXT NOT NULL,
    cloudinary_id VARCHAR(255) NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster filtering by year/month
CREATE INDEX IF NOT EXISTS idx_pradhan_memorial_year_month ON pradhan_memorial(year, month);
