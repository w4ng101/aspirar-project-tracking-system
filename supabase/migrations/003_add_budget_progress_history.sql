-- ─── Migration 003: Budget fields + progress_snapshots ──────────────────────

-- Add budget fields to projects
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS budget        NUMERIC(15, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS budget_used   NUMERIC(15, 2) DEFAULT 0;

-- Progress snapshots for forecast / trend charts
CREATE TABLE IF NOT EXISTS progress_snapshots (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  progress    NUMERIC(6,2) NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_snapshots_project ON progress_snapshots(project_id, snapshot_date DESC);

-- RLS on new table
ALTER TABLE progress_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public access for progress_snapshots" ON progress_snapshots
  FOR ALL USING (true) WITH CHECK (true);

-- ─── Helper: auto-snapshot project progress when it changes ──────────────────
CREATE OR REPLACE FUNCTION record_progress_snapshot()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO progress_snapshots (project_id, snapshot_date, progress)
  VALUES (NEW.id, CURRENT_DATE, NEW.overall_progress)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_project_progress_snapshot ON projects;
CREATE TRIGGER trg_project_progress_snapshot
  AFTER UPDATE OF overall_progress ON projects
  FOR EACH ROW
  WHEN (OLD.overall_progress IS DISTINCT FROM NEW.overall_progress)
  EXECUTE FUNCTION record_progress_snapshot();
