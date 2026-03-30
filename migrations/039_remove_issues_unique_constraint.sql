-- Remove unique constraint to allow multiple issues per month
ALTER TABLE issues DROP CONSTRAINT IF EXISTS issues_year_month_key;

-- Ensure indexes still exist for performance but without uniqueness
DROP INDEX IF EXISTS idx_issues_year_month;
CREATE INDEX idx_issues_year_month ON issues(year, month);
