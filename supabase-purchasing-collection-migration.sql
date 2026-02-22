-- ============================================================
-- PURCHASING MODULE
-- Run this in Supabase Dashboard → SQL Editor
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

-- ============================================================
-- ROW LEVEL SECURITY (allow all for service role)
-- ============================================================

ALTER TABLE suppliers                ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_requests        ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_request_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders          ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries               ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_items           ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts_payable         ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_contracts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_billings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_collections      ENABLE ROW LEVEL SECURITY;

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
