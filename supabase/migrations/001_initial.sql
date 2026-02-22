-- ============================================================
-- Aspirar Construction Project Tracking System
-- Initial migration — run this in your Supabase SQL editor
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── PROJECTS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  client           TEXT,
  location         TEXT,
  start_date       DATE,
  projected_end    DATE,
  status           TEXT NOT NULL DEFAULT 'planning'
                     CHECK (status IN ('planning','active','on_hold','completed','cancelled')),
  overall_progress NUMERIC(5,2) NOT NULL DEFAULT 0
                     CHECK (overall_progress >= 0 AND overall_progress <= 100),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── PHASES ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS phases (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  weight        NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
  progress      NUMERIC(5,2) NOT NULL DEFAULT 0
                  CHECK (progress >= 0 AND progress <= 100),
  planned_start DATE,
  planned_end   DATE,
  actual_start  DATE,
  actual_end    DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── TASKS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id   UUID NOT NULL REFERENCES phases(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  weight     NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
  progress   NUMERIC(5,2) NOT NULL DEFAULT 0
               CHECK (progress >= 0 AND progress <= 100),
  status     TEXT NOT NULL DEFAULT 'not_started'
               CHECK (status IN ('not_started','in_progress','completed','blocked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── DAILY REPORTS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  weather     TEXT,
  manpower    INTEGER,
  issues      TEXT,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── INDEXES ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_phases_project_id    ON phases(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_id       ON tasks(phase_id);
CREATE INDEX IF NOT EXISTS idx_reports_project_id   ON daily_reports(project_id);
CREATE INDEX IF NOT EXISTS idx_reports_date         ON daily_reports(report_date);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────
-- Enable RLS on all tables
ALTER TABLE projects      ENABLE ROW LEVEL SECURITY;
ALTER TABLE phases        ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks         ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY;

-- Allow all operations for authenticated users
-- (Adjust these policies when you add authentication)
CREATE POLICY "Allow all for anon" ON projects      FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON phases        FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON tasks         FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON daily_reports FOR ALL TO anon USING (true) WITH CHECK (true);

-- ─── SAMPLE DATA (optional — delete if not needed) ───────────
-- INSERT INTO projects (name, client, location, status)
-- VALUES ('Building A', 'ABC Corp', 'Manila', 'active');
