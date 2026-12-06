-- Let report creators hide their public profile while retaining ownership
-- and moderation attribution internally.
ALTER TABLE reports
    ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT FALSE;
