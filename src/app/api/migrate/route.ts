import { NextRequest, NextResponse } from 'next/server';

const MIGRATION_SQL = `
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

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

CREATE TABLE IF NOT EXISTS phases (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  weight        NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
  progress      NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  planned_start DATE,
  planned_end   DATE,
  actual_start  DATE,
  actual_end    DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tasks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id      UUID NOT NULL REFERENCES phases(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  weight        NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
  progress      NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status        TEXT NOT NULL DEFAULT 'not_started'
                  CHECK (status IN ('not_started','in_progress','completed','blocked')),
  assigned_to   TEXT,
  notes         TEXT,
  budget        NUMERIC(15,2) DEFAULT NULL,
  planned_start DATE DEFAULT NULL,
  planned_end   DATE DEFAULT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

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

CREATE TABLE IF NOT EXISTS progress_snapshots (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  progress      NUMERIC(6,2) NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_phases_project_id  ON phases(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_id     ON tasks(phase_id);
CREATE INDEX IF NOT EXISTS idx_reports_project_id ON daily_reports(project_id);
CREATE INDEX IF NOT EXISTS idx_snapshots_project  ON progress_snapshots(project_id, snapshot_date DESC);

ALTER TABLE projects           ENABLE ROW LEVEL SECURITY;
ALTER TABLE phases             ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks              ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_reports      ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_snapshots ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='projects' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON projects FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='phases' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON phases FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tasks' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON tasks FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='daily_reports' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON daily_reports FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='progress_snapshots' AND policyname='Public access') THEN
    CREATE POLICY "Public access" ON progress_snapshots FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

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

CREATE TABLE IF NOT EXISTS public.users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin','project_manager','planner','cost_engineer','qa_qc','site_engineer','client')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- EVM columns for existing DBs (idempotent)
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS budget        NUMERIC(15,2) DEFAULT NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS planned_start DATE DEFAULT NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS planned_end   DATE DEFAULT NULL;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DO $users_policy$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='users' AND policyname='Service role full access on users') THEN
    CREATE POLICY "Service role full access on users" ON public.users FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $users_policy$;

-- ============================================================
-- PURCHASING MODULE
-- ============================================================

CREATE TABLE IF NOT EXISTS suppliers (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  contact    TEXT,
  email      TEXT,
  phone      TEXT,
  address    TEXT,
  terms_days INTEGER DEFAULT 30,
  notes      TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_requests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  pr_number    TEXT NOT NULL,
  requested_by TEXT,
  needed_date  DATE,
  reason       TEXT,
  status       TEXT NOT NULL DEFAULT 'draft'
                 CHECK (status IN ('draft','pending','approved','rejected')),
  approved_by  TEXT,
  approved_at  TIMESTAMPTZ,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_request_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pr_id       UUID NOT NULL REFERENCES purchase_requests(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  unit        TEXT,
  quantity    NUMERIC(15,3) NOT NULL DEFAULT 0,
  unit_price  NUMERIC(15,2) DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  pr_id         UUID REFERENCES purchase_requests(id),
  supplier_id   UUID REFERENCES suppliers(id),
  po_number     TEXT NOT NULL,
  issue_date    DATE DEFAULT CURRENT_DATE,
  delivery_date DATE,
  payment_terms INTEGER DEFAULT 30,
  status        TEXT NOT NULL DEFAULT 'issued'
                  CHECK (status IN ('issued','partial','delivered','closed')),
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_order_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id         UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  description   TEXT NOT NULL,
  unit          TEXT,
  quantity      NUMERIC(15,3) NOT NULL DEFAULT 0,
  unit_price    NUMERIC(15,2) NOT NULL DEFAULT 0,
  delivered_qty NUMERIC(15,3) DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deliveries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id         UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  delivery_date DATE DEFAULT CURRENT_DATE,
  received_by   TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS delivery_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id       UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  poi_id            UUID REFERENCES purchase_order_items(id),
  description       TEXT NOT NULL,
  quantity_received NUMERIC(15,3) NOT NULL DEFAULT 0,
  quantity_damaged  NUMERIC(15,3) DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accounts_payable (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id         UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  supplier_id   UUID REFERENCES suppliers(id),
  amount_due    NUMERIC(15,2) NOT NULL DEFAULT 0,
  amount_paid   NUMERIC(15,2) NOT NULL DEFAULT 0,
  due_date      DATE,
  status        TEXT NOT NULL DEFAULT 'unpaid'
                  CHECK (status IN ('unpaid','partial','paid')),
  retention_pct NUMERIC(5,2) DEFAULT 0,
  paid_at       TIMESTAMPTZ,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- COLLECTION MODULE
-- ============================================================

CREATE TABLE IF NOT EXISTS billing_contracts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE UNIQUE,
  client_name      TEXT,
  contract_amount  NUMERIC(15,2) NOT NULL DEFAULT 0,
  retention_pct    NUMERIC(5,2) DEFAULT 10,
  downpayment_pct  NUMERIC(5,2) DEFAULT 0,
  downpayment_paid NUMERIC(15,2) DEFAULT 0,
  vat_pct          NUMERIC(5,2) DEFAULT 0,
  start_date       DATE,
  end_date         DATE,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE billing_contracts ADD COLUMN IF NOT EXISTS client_name TEXT;
ALTER TABLE billing_contracts ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE billing_contracts ADD COLUMN IF NOT EXISTS end_date DATE;

CREATE TABLE IF NOT EXISTS progress_billings (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  contract_id         UUID REFERENCES billing_contracts(id),
  billing_number      TEXT NOT NULL,
  period_desc         TEXT,
  billing_date        DATE,
  period_start        DATE,
  period_end          DATE,
  pct_completion      NUMERIC(5,2) NOT NULL DEFAULT 0,
  previous_billed_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  gross_billing       NUMERIC(15,2) NOT NULL DEFAULT 0,
  retention_amount    NUMERIC(15,2) NOT NULL DEFAULT 0,
  vat_amount          NUMERIC(15,2) DEFAULT 0,
  net_payable         NUMERIC(15,2) NOT NULL DEFAULT 0,
  submitted_by        TEXT,
  status              TEXT NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','submitted','approved','rejected')),
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE progress_billings ADD COLUMN IF NOT EXISTS period_desc TEXT;
ALTER TABLE progress_billings ADD COLUMN IF NOT EXISTS billing_date DATE;
ALTER TABLE progress_billings ADD COLUMN IF NOT EXISTS vat_amount NUMERIC(15,2) DEFAULT 0;

CREATE TABLE IF NOT EXISTS invoices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id     UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  billing_id     UUID REFERENCES progress_billings(id),
  invoice_number TEXT NOT NULL,
  issued_at      TIMESTAMPTZ DEFAULT now(),
  due_date       DATE,
  amount         NUMERIC(15,2) NOT NULL DEFAULT 0,
  amount_paid    NUMERIC(15,2) NOT NULL DEFAULT 0,
  vat_amount     NUMERIC(15,2) DEFAULT 0,
  total_amount   NUMERIC(15,2) NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'draft'
                   CHECK (status IN ('draft','issued','partial','paid','overdue','cancelled')),
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS issued_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(15,2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS payment_collections (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  invoice_id       UUID REFERENCES invoices(id),
  payment_date     DATE DEFAULT CURRENT_DATE,
  amount_collected NUMERIC(15,2) NOT NULL DEFAULT 0,
  payment_method   TEXT DEFAULT 'bank_transfer'
                     CHECK (payment_method IN ('bank_transfer','check','cash','online')),
  reference_number TEXT,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE payment_collections ADD COLUMN IF NOT EXISTS amount_collected NUMERIC(15,2) NOT NULL DEFAULT 0;

-- RLS for new tables
ALTER TABLE suppliers           ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_requests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_request_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders     ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries          ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts_payable    ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_contracts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_billings   ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices            ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_collections ENABLE ROW LEVEL SECURITY;

DO $pcol_policy$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='suppliers' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON suppliers FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_requests' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON purchase_requests FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_request_items' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON purchase_request_items FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_orders' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON purchase_orders FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_order_items' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON purchase_order_items FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='deliveries' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON deliveries FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='delivery_items' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON delivery_items FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='accounts_payable' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON accounts_payable FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='billing_contracts' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON billing_contracts FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='progress_billings' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON progress_billings FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='invoices' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON invoices FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='payment_collections' AND policyname='Allow all for anon') THEN
    CREATE POLICY "Allow all for anon" ON payment_collections FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
END $pcol_policy$;

CREATE OR REPLACE FUNCTION seed_default_phases(p_project_id UUID)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_phase_id UUID;
BEGIN
  INSERT INTO phases (project_id, name, weight, sort_order) VALUES (p_project_id, 'Site Preparation', 10, 1) RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES (v_phase_id,'Surveying & Layout',20),(v_phase_id,'Site Clearing',30),(v_phase_id,'Mobilization',20),(v_phase_id,'Temporary Facilities',30);
  INSERT INTO phases (project_id, name, weight, sort_order) VALUES (p_project_id, 'Foundation', 25, 2) RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES (v_phase_id,'Excavation',20),(v_phase_id,'Footings',40),(v_phase_id,'Rebar',20),(v_phase_id,'Concrete',20);
  INSERT INTO phases (project_id, name, weight, sort_order) VALUES (p_project_id, 'Structural', 30, 3) RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES (v_phase_id,'Columns & Beams',35),(v_phase_id,'Slab Work',35),(v_phase_id,'Masonry Walls',30);
  INSERT INTO phases (project_id, name, weight, sort_order) VALUES (p_project_id, 'MEP', 20, 4) RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES (v_phase_id,'Mechanical',34),(v_phase_id,'Electrical',33),(v_phase_id,'Plumbing',33);
  INSERT INTO phases (project_id, name, weight, sort_order) VALUES (p_project_id, 'Finishing', 15, 5) RETURNING id INTO v_phase_id;
  INSERT INTO tasks (phase_id, name, weight) VALUES (v_phase_id,'Tile & Flooring',25),(v_phase_id,'Painting',25),(v_phase_id,'Doors & Windows',25),(v_phase_id,'Punch List',25);
END;
$$;
`;

export async function POST(req: NextRequest) {
  try {
    // Parse optional body
    let token: string | undefined;
    try { const b = await req.json(); token = b?.token; } catch { /* empty ok */ }

    // 1️⃣ Try direct Postgres connection (DATABASE_URL in .env.local)
    const dbUrl = process.env.DATABASE_URL;
    if (dbUrl) {
      const { Client } = await import('pg');
      const client = new Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
      try {
        await client.connect();
        await client.query(MIGRATION_SQL);
        await client.end();
        return NextResponse.json({ success: true, message: 'All tables created via direct DB connection!' });
      } catch (pgErr) {
        await client.end().catch(() => {});
        return NextResponse.json({ error: (pgErr as Error).message }, { status: 500 });
      }
    }

    // 2️⃣ Fallback: Supabase Management API (requires Personal Access Token)
    const authToken = token ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!authToken) return NextResponse.json({ error: 'Set DATABASE_URL in .env.local to run migration automatically.' }, { status: 400 });

    const projectRef = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('https://', '').replace('.supabase.co', '');
    if (!projectRef) return NextResponse.json({ error: 'NEXT_PUBLIC_SUPABASE_URL not configured' }, { status: 500 });

    const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: MIGRATION_SQL }),
    });

    if (!res.ok) {
      return NextResponse.json({
        error: 'Management API requires a Personal Access Token. Add DATABASE_URL to .env.local instead.',
        hint: 'Supabase Dashboard → Settings → Database → Connection string → URI',
      }, { status: 403 });
    }

    return NextResponse.json({ success: true, message: 'All tables created successfully!' });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function GET() {
  // Verify tables exist
  try {
    const { createServiceClient } = await import('@/lib/supabase-server');
    const supabase = createServiceClient();
    const checks = await Promise.all([
      supabase.from('projects').select('id').limit(1),
      supabase.from('phases').select('id').limit(1),
      supabase.from('tasks').select('id').limit(1),
      supabase.from('daily_reports').select('id').limit(1),
      supabase.from('progress_snapshots').select('id').limit(1),
      supabase.from('users').select('id').limit(1),
      supabase.from('suppliers').select('id').limit(1),
      supabase.from('purchase_requests').select('id').limit(1),
      supabase.from('purchase_orders').select('id').limit(1),
      supabase.from('billing_contracts').select('id').limit(1),
      supabase.from('progress_billings').select('id').limit(1),
      supabase.from('invoices').select('id').limit(1),
      supabase.from('payment_collections').select('id').limit(1),
    ]);
    const tables = ['projects','phases','tasks','daily_reports','progress_snapshots','users','suppliers','purchase_requests','purchase_orders','billing_contracts','progress_billings','invoices','payment_collections'];
    const results = checks.map((c, i) => ({ table: tables[i], exists: !c.error, error: c.error?.message }));
    const allOk = results.every((r) => r.exists);
    return NextResponse.json({ allOk, tables: results });
  } catch (err) {
    return NextResponse.json({ allOk: false, error: (err as Error).message });
  }
}
