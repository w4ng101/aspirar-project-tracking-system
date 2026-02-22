-- ─── Migration 004: Add activities column to daily_reports ───────────────────
-- Adds a free-text field for describing work performed each day.

ALTER TABLE daily_reports
  ADD COLUMN IF NOT EXISTS activities TEXT;
