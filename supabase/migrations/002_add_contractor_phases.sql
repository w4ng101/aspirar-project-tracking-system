-- ============================================================
-- Migration 002 — Add contractor, actual_completion to projects
--                 Add sort_order to phases
--                 Add assigned_to, notes to tasks
-- ============================================================

-- Add contractor column to projects
ALTER TABLE projects ADD COLUMN IF NOT EXISTS contractor TEXT;

-- Add actual completion date to projects
ALTER TABLE projects ADD COLUMN IF NOT EXISTS actual_completion DATE;

-- Add sort_order so phases render in the defined construction order
ALTER TABLE phases ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

-- Add optional assignee + notes to tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS notes TEXT;

-- ─── SEED HELPER FUNCTION ─────────────────────────────────────────────────────
-- Call this after creating a project to get the 5 standard construction phases
-- Usage: SELECT seed_default_phases('<project_uuid>');

CREATE OR REPLACE FUNCTION seed_default_phases(p_project_id UUID)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  phase_data RECORD;
  new_phase_id UUID;
BEGIN
  FOR phase_data IN
    SELECT *
    FROM (VALUES
      ('Site Preparation', 10::NUMERIC, 1, ARRAY[
        ROW('Surveying & Layout',    20::NUMERIC)::RECORD,
        ROW('Site Clearing',         30::NUMERIC)::RECORD,
        ROW('Mobilization',          20::NUMERIC)::RECORD,
        ROW('Temporary Facilities',  30::NUMERIC)::RECORD
      ]),
      ('Foundation',       25::NUMERIC, 2, ARRAY[
        ROW('Excavation',   20::NUMERIC)::RECORD,
        ROW('Footings',     40::NUMERIC)::RECORD,
        ROW('Rebar',        20::NUMERIC)::RECORD,
        ROW('Concrete',     20::NUMERIC)::RECORD
      ]),
      ('Structural',       30::NUMERIC, 3, ARRAY[
        ROW('Columns & Beams',   35::NUMERIC)::RECORD,
        ROW('Slab Work',         35::NUMERIC)::RECORD,
        ROW('Masonry Walls',     30::NUMERIC)::RECORD
      ]),
      ('MEP',              20::NUMERIC, 4, ARRAY[
        ROW('Mechanical',    34::NUMERIC)::RECORD,
        ROW('Electrical',    33::NUMERIC)::RECORD,
        ROW('Plumbing',      33::NUMERIC)::RECORD
      ]),
      ('Finishing',        15::NUMERIC, 5, ARRAY[
        ROW('Tile & Flooring',  25::NUMERIC)::RECORD,
        ROW('Painting',         25::NUMERIC)::RECORD,
        ROW('Doors & Windows',  25::NUMERIC)::RECORD,
        ROW('Punch List',       25::NUMERIC)::RECORD
      ])
    ) AS t(phase_name, phase_weight, phase_sort, task_list)
  LOOP
    INSERT INTO phases (project_id, name, weight, sort_order)
    VALUES (p_project_id, phase_data.phase_name, phase_data.phase_weight, phase_data.phase_sort)
    RETURNING id INTO new_phase_id;
  END LOOP;
END;
$$;
