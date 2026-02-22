export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'blocked';

export interface Project {
  id: string;
  name: string;
  client: string | null;
  location: string | null;
  contractor: string | null;
  start_date: string | null;
  projected_end: string | null;
  actual_completion: string | null;
  status: ProjectStatus;
  overall_progress: number;
  budget: number | null;
  budget_used: number | null;
  created_at: string;
}

export interface ProgressSnapshot {
  id: string;
  project_id: string;
  snapshot_date: string;
  progress: number;
  created_at: string;
}

export type DelayStatus = 'on_track' | 'at_risk' | 'delayed';

export interface ForecastResult {
  remainingPct: number;
  avgDailyRate: number;   // % per day
  daysToComplete: number | null;
  forecastDate: Date | null;
  delayStatus: DelayStatus;
}

export interface EVMResult {
  bac: number;        // Budget at Completion
  ev: number;         // Earned Value
  pv: number;         // Planned Value
  ac: number;         // Actual Cost (Spent)
  cpi: number | null; // Cost Performance Index (EV/AC)
  spi: number | null; // Schedule Performance Index (EV/PV)
  eac: number | null; // Estimate at Completion (BAC/CPI)
  etc: number | null; // Estimate to Complete (EAC-AC)
  cv: number;         // Cost Variance (EV-AC)
  sv: number;         // Schedule Variance (EV-PV)
  evPct: number;      // EV as % of BAC
  pvPct: number;      // PV as % of BAC
}

export interface Phase {
  id: string;
  project_id: string;
  name: string;
  weight: number;
  progress: number;
  sort_order: number;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  created_at: string;
  tasks?: Task[];
}

export interface Task {
  id: string;
  phase_id: string;
  name: string;
  weight: number;
  progress: number;
  status: TaskStatus;
  assigned_to: string | null;
  notes: string | null;
  budget: number | null;
  planned_start: string | null;
  planned_end: string | null;
  created_at: string;
}

export interface DailyReport {
  id: string;
  project_id: string;
  weather: string | null;
  manpower: number | null;
  activities: string | null;
  issues: string | null;
  report_date: string;
  created_at: string;
}

export interface ProjectWithPhases extends Project {
  phases: Phase[];
}

// --- Default construction phases ----------------------------------------------
export interface DefaultTask {
  name: string;
  weight: number;
}

export interface DefaultPhase {
  name: string;
  weight: number;
  sort_order: number;
  tasks: DefaultTask[];
}

export const DEFAULT_PHASES: DefaultPhase[] = [
  {
    name: 'Site Preparation',
    weight: 10,
    sort_order: 1,
    tasks: [
      { name: 'Surveying & Layout',   weight: 20 },
      { name: 'Site Clearing',        weight: 30 },
      { name: 'Mobilization',         weight: 20 },
      { name: 'Temporary Facilities', weight: 30 },
    ],
  },
  {
    name: 'Foundation',
    weight: 25,
    sort_order: 2,
    tasks: [
      { name: 'Excavation', weight: 20 },
      { name: 'Footings',   weight: 40 },
      { name: 'Rebar',      weight: 20 },
      { name: 'Concrete',   weight: 20 },
    ],
  },
  {
    name: 'Structural',
    weight: 30,
    sort_order: 3,
    tasks: [
      { name: 'Columns & Beams', weight: 35 },
      { name: 'Slab Work',       weight: 35 },
      { name: 'Masonry Walls',   weight: 30 },
    ],
  },
  {
    name: 'MEP',
    weight: 20,
    sort_order: 4,
    tasks: [
      { name: 'Mechanical', weight: 34 },
      { name: 'Electrical', weight: 33 },
      { name: 'Plumbing',   weight: 33 },
    ],
  },
  {
    name: 'Finishing',
    weight: 15,
    sort_order: 5,
    tasks: [
      { name: 'Tile & Flooring', weight: 25 },
      { name: 'Painting',        weight: 25 },
      { name: 'Doors & Windows', weight: 25 },
      { name: 'Punch List',      weight: 25 },
    ],
  },
];

// ============================================================
// PURCHASING MODULE TYPES
// ============================================================

export interface Supplier {
  id: string;
  name: string;
  contact: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  terms_days: number;
  notes: string | null;
  created_at: string;
}

export type PRStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type POStatus = 'issued' | 'partial' | 'delivered' | 'closed';
export type APStatus = 'unpaid' | 'partial' | 'paid';

export interface PurchaseRequestItem {
  id: string;
  pr_id: string;
  description: string;
  unit: string | null;
  quantity: number;
  unit_price: number;
  created_at: string;
}

export interface PurchaseRequest {
  id: string;
  project_id: string;
  pr_number: string;
  requested_by: string | null;
  needed_date: string | null;
  reason: string | null;
  status: PRStatus;
  approved_by: string | null;
  approved_at: string | null;
  notes: string | null;
  created_at: string;
  purchase_request_items?: PurchaseRequestItem[];
}

export interface PurchaseOrderItem {
  id: string;
  po_id: string;
  description: string;
  unit: string | null;
  quantity: number;
  unit_price: number;
  delivered_qty: number;
  created_at: string;
}

export interface PurchaseOrder {
  id: string;
  project_id: string;
  pr_id: string | null;
  supplier_id: string | null;
  po_number: string;
  issue_date: string | null;
  delivery_date: string | null;
  payment_terms: number;
  status: POStatus;
  notes: string | null;
  created_at: string;
  suppliers?: Supplier;
  purchase_request_items?: PurchaseOrderItem[];
  purchase_order_items?: PurchaseOrderItem[];
}

export interface Delivery {
  id: string;
  po_id: string;
  project_id: string;
  delivery_date: string;
  received_by: string | null;
  notes: string | null;
  created_at: string;
  purchase_orders?: PurchaseOrder;
  delivery_items?: DeliveryItem[];
}

export interface DeliveryItem {
  id: string;
  delivery_id: string;
  poi_id: string | null;
  description: string;
  quantity_received: number;
  quantity_damaged: number;
  created_at: string;
}

export interface AccountsPayable {
  id: string;
  po_id: string;
  project_id: string;
  supplier_id: string | null;
  amount_due: number;
  amount_paid: number;
  due_date: string | null;
  status: APStatus;
  retention_pct: number;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  suppliers?: Supplier;
  purchase_orders?: PurchaseOrder;
}

// ============================================================
// COLLECTION MODULE TYPES
// ============================================================

export type BillingStatus  = 'draft' | 'submitted' | 'approved' | 'rejected';
export type InvoiceStatus  = 'draft' | 'issued' | 'partial' | 'paid' | 'overdue' | 'cancelled';
export type PaymentMethod  = 'bank_transfer' | 'check' | 'cash' | 'online';

export interface BillingContract {
  id: string;
  project_id: string;
  client_name: string | null;
  contract_amount: number;
  retention_pct: number;
  downpayment_pct: number;
  downpayment_paid: number;
  vat_pct: number;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface ProgressBilling {
  id: string;
  project_id: string;
  contract_id: string | null;
  billing_number: string;
  period_desc: string | null;
  billing_date: string | null;
  period_start: string | null;
  period_end: string | null;
  pct_completion: number;
  previous_billed_pct: number;
  gross_billing: number;
  retention_amount: number;
  vat_amount: number;
  net_payable: number;
  submitted_by: string | null;
  status: BillingStatus;
  notes: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  project_id: string;
  billing_id: string | null;
  invoice_number: string;
  issued_at: string | null;
  due_date: string | null;
  amount: number;
  amount_paid: number;
  vat_amount: number;
  total_amount: number;
  status: InvoiceStatus;
  notes: string | null;
  created_at: string;
  progress_billings?: ProgressBilling;
}

export interface PaymentCollection {
  id: string;
  project_id: string;
  invoice_id: string | null;
  payment_date: string | null;
  amount_collected: number;
  payment_method: PaymentMethod;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
  invoices?: Invoice;
}
