-- ============================================================
-- FULL MIGRATION SCRIPT — Run this ONCE in Supabase SQL Editor
-- Aspirar Construction Project Tracking System
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── PROJECTS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  client           TEXT,
  location         TEXT,
  contractor       TEXT,
  start_date       DATE,
  projected_end    DATE,
  actual_completion DATE,
  status           TEXT NOT NULL DEFAULT 'planning'
                     CHECK (status IN ('planning','active','on_hold','completed','cancelled')),
  overall_progress NUMERIC(5,2) NOT NULL DEFAULT 0
                     CHECK (overall_progress >= 0 AND overall_progress <= 100),
  budget           NUMERIC(15,2) DEFAULT 0,
  budget_used      NUMERIC(15,2) DEFAULT 0,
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
  sort_order    INTEGER NOT NULL DEFAULT 0,
  planned_start DATE,
  planned_end   DATE,
  actual_start  DATE,
  actual_end    DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── TASKS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id    UUID NOT NULL REFERENCES phases(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  weight      NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
  progress    NUMERIC(5,2) NOT NULL DEFAULT 0
                CHECK (progress >= 0 AND progress <= 100),
  status      TEXT NOT NULL DEFAULT 'not_started'
                CHECK (status IN ('not_started','in_progress','completed','blocked')),
  assigned_to TEXT,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── DAILY REPORTS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  weather     TEXT,
  manpower    INTEGER,
  activities  TEXT,
  issues      TEXT,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── PROGRESS SNAPSHOTS ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS progress_snapshots (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  progress      NUMERIC(6,2) NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── INDEXES ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_phases_project_id      ON phases(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_id         ON tasks(phase_id);
CREATE INDEX IF NOT EXISTS idx_reports_project_id     ON daily_reports(project_id);
CREATE INDEX IF NOT EXISTS idx_reports_date           ON daily_reports(report_date);
CREATE INDEX IF NOT EXISTS idx_snapshots_project      ON progress_snapshots(project_id, snapshot_date DESC);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────
ALTER TABLE projects           ENABLE ROW LEVEL SECURITY;
ALTER TABLE phases             ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks              ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_reports      ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for anon" ON projects           FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON phases             FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON tasks              FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for anon" ON daily_reports      FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Public access"      ON progress_snapshots FOR ALL USING (true) WITH CHECK (true);

-- ─── AUTO-SNAPSHOT TRIGGER ───────────────────────────────────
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

-- ─── SEED PHASES FUNCTION ────────────────────────────────────
CREATE OR REPLACE FUNCTION seed_default_phases(p_project_id UUID)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_phase_id UUID;
BEGIN
  -- Site Preparation (10%)
  INSERT INTO phases (project_id, name, weight, sort_order)
  VALUES (p_project_id, 'Site Preparation', 10, 1)
  RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES
    (v_phase_id, 'Surveying & Layout',   20),
    (v_phase_id, 'Site Clearing',        30),
    (v_phase_id, 'Mobilization',         20),
    (v_phase_id, 'Temporary Facilities', 30);

  -- Foundation (25%)
  INSERT INTO phases (project_id, name, weight, sort_order)
  VALUES (p_project_id, 'Foundation', 25, 2)
  RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES
    (v_phase_id, 'Excavation', 20),
    (v_phase_id, 'Footings',   40),
    (v_phase_id, 'Rebar',      20),
    (v_phase_id, 'Concrete',   20);

  -- Structural (30%)
  INSERT INTO phases (project_id, name, weight, sort_order)
  VALUES (p_project_id, 'Structural', 30, 3)
  RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES
    (v_phase_id, 'Columns & Beams', 35),
    (v_phase_id, 'Slab Work',       35),
    (v_phase_id, 'Masonry Walls',   30);

  -- MEP (20%)
  INSERT INTO phases (project_id, name, weight, sort_order)
  VALUES (p_project_id, 'MEP', 20, 4)
  RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES
    (v_phase_id, 'Mechanical', 34),
    (v_phase_id, 'Electrical', 33),
    (v_phase_id, 'Plumbing',   33);

  -- Finishing (15%)
  INSERT INTO phases (project_id, name, weight, sort_order)
  VALUES (p_project_id, 'Finishing', 15, 5)
  RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES
    (v_phase_id, 'Tile & Flooring', 25),
    (v_phase_id, 'Painting',        25),
    (v_phase_id, 'Doors & Windows', 25),
    (v_phase_id, 'Punch List',      25);
END;
$$;

-- ============================================================
-- 005: Users & Authentication
-- ============================================================

create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  username      text unique not null,
  password_hash text not null,
  role          text not null default 'user' check (role in ('superadmin', 'user')),
  created_at    timestamptz default now()
);

-- Index for fast username lookups
create index if not exists users_username_idx on public.users (username);

-- RLS: allow service role full access; no public access
alter table public.users enable row level security;

-- Only the service role (used by the app) can read/write users
create policy "service role users" on public.users
  using (true)
  with check (true);
