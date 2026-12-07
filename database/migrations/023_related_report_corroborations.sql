ALTER TABLE corroborations
  ADD COLUMN IF NOT EXISTS related_report_id UUID
  REFERENCES reports(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_corroborations_related_report_id
  ON corroborations(related_report_id)
  WHERE related_report_id IS NOT NULL;
