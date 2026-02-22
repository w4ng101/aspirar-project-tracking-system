'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, FileText, ReceiptText, Landmark, BarChart3, BookOpen } from 'lucide-react';
import { formatCurrency } from '@/lib/progress';
import type { BillingContract, ProgressBilling, Invoice, PaymentCollection } from '@/types';

// ─── helpers ────────────────────────────────────────────────────────────────

function fmtDate(d: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const BILLING_STATUS: Record<string, string> = {
  draft:    'bg-gray-100 text-gray-600',
  submitted:'bg-yellow-100 text-yellow-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
};

const INVOICE_STATUS: Record<string, string> = {
  draft:    'bg-gray-100 text-gray-600',
  issued:   'bg-blue-100 text-blue-700',
  partial:  'bg-yellow-100 text-yellow-700',
  paid:     'bg-emerald-100 text-emerald-700',
  overdue:  'bg-red-100 text-red-700',
  cancelled:'bg-gray-100 text-gray-500',
};

function StatusBadge({ status, map }: { status: string; map: Record<string, string> }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${map[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

function SubTab({ label, icon: Icon, active, onClick }: { label: string; icon: React.ElementType; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
        active ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

// ─── CONTRACT SETUP TAB ──────────────────────────────────────────────────────

function ContractSetupTab({ projectId }: { projectId: string }) {
  const [contract, setContract] = useState<BillingContract | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form, setForm] = useState({
    client_name: '',
    contract_amount: 0,
    retention_pct: 10,
    downpayment_pct: 15,
    vat_pct: 12,
    start_date: '',
    end_date: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/billing-contracts?project_id=${projectId}`);
    const raw = await res.json();
    const bcList: BillingContract[] = Array.isArray(raw) ? raw : (raw && raw.id ? [raw] : []);
    if (bcList.length > 0) {
      const c = bcList[0];
      setContract(c);
      setForm({
        client_name: c.client_name ?? '',
        contract_amount: c.contract_amount,
        retention_pct: c.retention_pct,
        downpayment_pct: c.downpayment_pct,
        vat_pct: c.vat_pct,
        start_date: c.start_date ?? '',
        end_date: c.end_date ?? '',
      });
    } else {
      setEditing(true);
    }
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/billing-contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: projectId, ...form }),
      });
      if (!res.ok) {
        const err = await res.json();
        setSaveError(err.error ?? `Error ${res.status}`);
        return;
      }
      setEditing(false);
      setSaveError(null);
      load();
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-gray-400 text-center py-8">Loading…</p>;

  if (!editing && contract) {
    const dp = contract.contract_amount * contract.downpayment_pct / 100;
    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900">Contract Setup</h3>
          <button onClick={() => setEditing(true)} className="btn-secondary text-sm">Edit Contract</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="card p-4">
            <p className="text-xs text-gray-400 font-medium">Contract Amount</p>
            <p className="text-lg font-bold text-gray-900 mt-1">{formatCurrency(contract.contract_amount)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-400 font-medium">Down Payment ({contract.downpayment_pct}%)</p>
            <p className="text-lg font-bold text-blue-700 mt-1">{formatCurrency(dp)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-400 font-medium">Retention Rate</p>
            <p className="text-lg font-bold text-orange-600 mt-1">{contract.retention_pct}%</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-400 font-medium">VAT Rate</p>
            <p className="text-lg font-bold text-gray-700 mt-1">{contract.vat_pct}%</p>
          </div>
        </div>
        <div className="card p-4 text-sm">
          <div className="grid grid-cols-2 gap-y-2 text-sm">
            <span className="text-gray-500 text-xs">Client</span>
            <span className="text-gray-900 font-medium">{contract.client_name || '—'}</span>
            <span className="text-gray-500 text-xs">Start Date</span>
            <span className="text-gray-900">{fmtDate(contract.start_date)}</span>
            <span className="text-gray-500 text-xs">End Date</span>
            <span className="text-gray-900">{fmtDate(contract.end_date)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">Contract Setup</h3>
      </div>
      <div className="card p-5 border border-blue-200 bg-blue-50/20">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs text-gray-500 mb-1">Client Name</label>
            <input className="input-field w-full" value={form.client_name} onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))} placeholder="Owner / Developer name" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Contract Amount (₱) *</label>
            <input className="input-field w-full" type="number" value={form.contract_amount || ''} onChange={e => setForm(f => ({ ...f, contract_amount: +e.target.value }))} placeholder="0.00" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Down Payment (%)</label>
            <input className="input-field w-full" type="number" value={form.downpayment_pct} onChange={e => setForm(f => ({ ...f, downpayment_pct: +e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Retention Rate (%)</label>
            <input className="input-field w-full" type="number" value={form.retention_pct} onChange={e => setForm(f => ({ ...f, retention_pct: +e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">VAT Rate (%)</label>
            <input className="input-field w-full" type="number" value={form.vat_pct} onChange={e => setForm(f => ({ ...f, vat_pct: +e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Start Date</label>
            <input className="input-field w-full" type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">End Date</label>
            <input className="input-field w-full" type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
          </div>
        </div>
        {saveError && <div className="mt-3 rounded bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{saveError}</div>}
        <div className="flex gap-2 mt-4">
          <button onClick={save} disabled={!form.contract_amount || saving} className="btn-primary text-sm">{saving ? 'Saving…' : 'Save Contract'}</button>
          {contract && <button onClick={() => setEditing(false)} className="btn-secondary text-sm">Cancel</button>}
        </div>
      </div>
    </div>
  );
}

// ─── PROGRESS BILLING TAB ────────────────────────────────────────────────────

function ProgressBillingTab({ projectId }: { projectId: string }) {
  const [contract, setContract] = useState<BillingContract | null>(null);
  const [billings, setBillings] = useState<ProgressBilling[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ period_desc: '', pct_completion: 0, billing_date: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [bcRes, pbRes] = await Promise.all([
      fetch(`/api/billing-contracts?project_id=${projectId}`),
      fetch(`/api/progress-billings?project_id=${projectId}`),
    ]);
    const bcRaw = await bcRes.json();
    const pbRaw = await pbRes.json();
    const bcData: BillingContract[] = Array.isArray(bcRaw) ? bcRaw : [];
    setContract(bcData[0] ?? null);
    const pbData: ProgressBilling[] = Array.isArray(pbRaw) ? pbRaw : [];
    setBillings(pbData);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const previousBilledPct = billings
    .filter(b => b.status === 'approved')
    .reduce((max, b) => Math.max(max, b.pct_completion), 0);

  const computeAmounts = (pct: number) => {
    if (!contract) return { gross: 0, retention: 0, net: 0, vat: 0 };
    const gross = contract.contract_amount * (pct - previousBilledPct) / 100;
    const retention = gross * contract.retention_pct / 100;
    const vat = gross * contract.vat_pct / 100;
    const net = gross - retention + vat;
    return { gross, retention, net, vat };
  };

  const preview = computeAmounts(form.pct_completion);

  const save = async () => {
    if (!contract) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/progress-billings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: projectId,
          contract_id: contract.id,
          billing_number: `PB-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
          ...form,
          gross_billing: preview.gross,
          retention_amount: preview.retention,
          vat_amount: preview.vat,
          net_payable: preview.net,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setSaveError(err.error ?? `Error ${res.status}`);
        return;
      }
      setShowForm(false);
      setSaveError(null);
      setForm({ period_desc: '', pct_completion: 0, billing_date: '' });
      load();
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/progress-billings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    load();
  };

  if (loading) return <p className="text-sm text-gray-400 text-center py-8">Loading…</p>;

  if (!contract) {
    return (
      <div className="card py-10 text-center">
        <p className="text-gray-400 text-sm">Please set up the billing contract first (Contract Setup tab).</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Progress Billing</h3>
          <p className="text-xs text-gray-400 mt-0.5">Contract: {formatCurrency(contract.contract_amount)} · Previously billed: {previousBilledPct}%</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm flex items-center gap-1.5">
          <Plus className="h-4 w-4" /> New Billing
        </button>
      </div>

      {showForm && (
        <div className="card p-4 mb-4 border border-blue-200 bg-blue-50/20">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">New Progress Billing</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Period Description</label>
              <input className="input-field w-full" value={form.period_desc} onChange={e => setForm(f => ({ ...f, period_desc: e.target.value }))} placeholder="e.g. June 2025 – Structural" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">% Completion (cumulative)</label>
              <input className="input-field w-full" type="number" min={previousBilledPct} max={100} step={0.01} value={form.pct_completion} onChange={e => setForm(f => ({ ...f, pct_completion: +e.target.value }))} />
              <p className="text-xs text-gray-400 mt-0.5">Must be &gt; {previousBilledPct}% (previous cumulative)</p>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Billing Date</label>
              <input className="input-field w-full" type="date" value={form.billing_date} onChange={e => setForm(f => ({ ...f, billing_date: e.target.value }))} />
            </div>
          </div>

          {form.pct_completion > previousBilledPct && (
            <div className="bg-gray-50 rounded-lg p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
              <div>
                <p className="text-xs text-gray-400">This Period %</p>
                <p className="text-sm font-bold text-blue-700">{(form.pct_completion - previousBilledPct).toFixed(2)}%</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Gross Billing</p>
                <p className="text-sm font-bold text-gray-900">{formatCurrency(preview.gross)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Less Retention ({contract.retention_pct}%)</p>
                <p className="text-sm font-bold text-orange-600">-{formatCurrency(preview.retention)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">VAT ({contract.vat_pct}%)</p>
                <p className="text-sm font-bold text-gray-700">+{formatCurrency(preview.vat)}</p>
              </div>
              <div className="sm:col-span-4 pt-2 border-t border-gray-200">
                <p className="text-xs text-gray-400">Net Amount Payable</p>
                <p className="text-lg font-bold text-emerald-700">{formatCurrency(preview.net)}</p>
              </div>
            </div>
          )}

          {saveError && (
            <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{saveError}</div>
          )}
          <div className="flex gap-2">
            <button onClick={save} disabled={form.pct_completion <= previousBilledPct || saving} className="btn-primary text-sm disabled:opacity-50">{saving ? 'Saving…' : 'Submit Billing'}</button>
            <button onClick={() => { setShowForm(false); setSaveError(null); }} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {billings.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No billings submitted yet.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Billing #</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Period</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">% Done</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Gross</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Retention</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">VAT</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Net Payable</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Status</th>
                <th className="py-2 px-3" />
              </tr>
            </thead>
            <tbody>
              {billings.map(b => (
                <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 px-3 font-medium text-gray-900">{b.billing_number}</td>
                  <td className="py-2 px-3 text-gray-600 text-xs">{b.period_desc ?? fmtDate(b.billing_date)}</td>
                  <td className="py-2 px-3 text-right text-gray-900">{b.pct_completion}%</td>
                  <td className="py-2 px-3 text-right text-gray-900">{formatCurrency(b.gross_billing)}</td>
                  <td className="py-2 px-3 text-right text-orange-600">-{formatCurrency(b.retention_amount)}</td>
                  <td className="py-2 px-3 text-right text-gray-700">+{formatCurrency(b.vat_amount)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-700">{formatCurrency(b.net_payable)}</td>
                  <td className="py-2 px-3"><StatusBadge status={b.status} map={BILLING_STATUS} /></td>
                  <td className="py-2 px-3">
                    {b.status === 'draft' && (
                      <button onClick={() => updateStatus(b.id, 'submitted')} className="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-700 px-2 py-1 rounded-lg font-medium">Submit</button>
                    )}
                    {b.status === 'submitted' && (
                      <div className="flex gap-1">
                        <button onClick={() => updateStatus(b.id, 'approved')} className="text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-2 py-1 rounded-lg font-medium">Approve</button>
                        <button onClick={() => updateStatus(b.id, 'rejected')} className="text-xs bg-red-100 hover:bg-red-200 text-red-700 px-2 py-1 rounded-lg font-medium">Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── INVOICES TAB ────────────────────────────────────────────────────────────

function InvoicesTab({ projectId }: { projectId: string }) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [billings, setBillings] = useState<ProgressBilling[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ billing_id: '', due_date: '', notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [invRes, pbRes] = await Promise.all([
      fetch(`/api/invoices?project_id=${projectId}`),
      fetch(`/api/progress-billings?project_id=${projectId}`),
    ]);
    const invRaw = await invRes.json();
    const pbRaw = await pbRes.json();
    setInvoices(Array.isArray(invRaw) ? invRaw : []);
    const pbData: ProgressBilling[] = Array.isArray(pbRaw) ? pbRaw : [];
    setBillings(pbData.filter(b => b.status === 'approved'));
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const selectedBilling = billings.find(b => b.id === form.billing_id);

  // Billings that already have a non-cancelled invoice
  const invoicedBillingIds = new Set(
    invoices.filter(i => i.status !== 'cancelled' && i.billing_id).map(i => i.billing_id!)
  );
  const uninvoicedBillings = billings.filter(b => !invoicedBillingIds.has(b.id));

  // Auto-set due_date to +30 days when billing selected
  const handleBillingChange = (billingId: string) => {
    const defaultDue = new Date();
    defaultDue.setDate(defaultDue.getDate() + 30);
    setForm(f => ({
      ...f,
      billing_id: billingId,
      due_date: f.due_date || defaultDue.toISOString().slice(0, 10),
    }));
  };

  const save = async () => {
    if (!selectedBilling) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: projectId,
          billing_id: form.billing_id,
          invoice_number: `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`,
          issued_at: new Date().toISOString(),
          amount: selectedBilling.net_payable,
          vat_amount: selectedBilling.vat_amount,
          total_amount: selectedBilling.net_payable + selectedBilling.vat_amount,
          due_date: form.due_date || null,
          notes: form.notes,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setSaveError(err.error ?? `Error ${res.status}`);
        return;
      }
      setShowForm(false);
      setSaveError(null);
      setForm({ billing_id: '', due_date: '', notes: '' });
      load();
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/invoices/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    load();
  };

  const today = new Date();

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">Invoices</h3>
        <button
          onClick={() => setShowForm(true)}
          disabled={uninvoicedBillings.length === 0}
          title={uninvoicedBillings.length === 0 ? 'All approved billings already have invoices' : undefined}
          className="btn-primary text-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus className="h-4 w-4" /> Generate Invoice
        </button>
      </div>

      {showForm && (
        <div className="card p-4 mb-4 border border-blue-200 bg-blue-50/20">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Generate Invoice from Progress Billing</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Progress Billing *</label>
              <select className="input-field w-full" value={form.billing_id} onChange={e => handleBillingChange(e.target.value)}>
                <option value="">— Select Approved Billing —</option>
                {uninvoicedBillings.map(b => (
                  <option key={b.id} value={b.id}>{b.billing_number} — {formatCurrency(b.net_payable)}</option>
                ))}
              </select>
              {uninvoicedBillings.length === 0 && (
                <p className="text-xs text-orange-600 mt-1">⚠️ All approved billings have already been invoiced.</p>
              )}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Due Date</label>
              <input className="input-field w-full" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            {selectedBilling && (
              <div className="sm:col-span-2 rounded-lg border border-blue-200 bg-white px-3 py-2 grid grid-cols-3 gap-x-4 gap-y-1 text-xs">
                <span className="text-gray-400">Billing #</span>
                <span className="col-span-2 font-medium text-gray-800">{selectedBilling.billing_number}</span>
                <span className="text-gray-400">Period</span>
                <span className="col-span-2 text-gray-800">{selectedBilling.period_desc || `${fmtDate(selectedBilling.period_start)} – ${fmtDate(selectedBilling.period_end)}`}</span>
                <span className="text-gray-400">Gross Billing</span>
                <span className="col-span-2 text-gray-800">{formatCurrency(selectedBilling.gross_billing)}</span>
                <span className="text-gray-400">Retention</span>
                <span className="col-span-2 text-orange-600">− {formatCurrency(selectedBilling.retention_amount)}</span>
                {selectedBilling.vat_amount > 0 && <>
                  <span className="text-gray-400">VAT</span>
                  <span className="col-span-2 text-gray-800">+ {formatCurrency(selectedBilling.vat_amount)}</span>
                </>}
                <span className="text-gray-400 font-semibold">Net Payable</span>
                <span className="col-span-2 font-bold text-emerald-700 text-sm">{formatCurrency(selectedBilling.net_payable)}</span>
              </div>
            )}
          </div>
          {saveError && (
            <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{saveError}</div>
          )}
          <div className="flex gap-2">
            <button onClick={save} disabled={!form.billing_id || saving} className="btn-primary text-sm disabled:opacity-50">{saving ? 'Saving…' : 'Issue Invoice'}</button>
            <button onClick={() => { setShowForm(false); setSaveError(null); }} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
      ) : invoices.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No invoices yet. Approve a progress billing first.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Invoice #</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Date</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Due</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Amount</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Paid</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Balance</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Status</th>
                <th className="py-2 px-3" />
              </tr>
            </thead>
            <tbody>
              {invoices.map(inv => {
                const balance = inv.amount - inv.amount_paid;
                const daysOverdue = inv.due_date && inv.status !== 'paid'
                  ? Math.floor((today.getTime() - new Date(inv.due_date).getTime()) / 86400000)
                  : 0;
                return (
                  <tr key={inv.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 px-3 font-medium text-gray-900">{inv.invoice_number}</td>
                    <td className="py-2 px-3 text-gray-600">{fmtDate(inv.issued_at)}</td>
                    <td className="py-2 px-3 text-gray-600">
                      {fmtDate(inv.due_date)}
                      {daysOverdue > 0 && <span className="ml-1 text-xs text-red-500">({daysOverdue}d)</span>}
                    </td>
                    <td className="py-2 px-3 text-right text-gray-900">{formatCurrency(inv.amount)}</td>
                    <td className="py-2 px-3 text-right text-emerald-600">{formatCurrency(inv.amount_paid)}</td>
                    <td className="py-2 px-3 text-right font-semibold text-gray-900">{formatCurrency(balance)}</td>
                    <td className="py-2 px-3"><StatusBadge status={inv.status} map={INVOICE_STATUS} /></td>
                    <td className="py-2 px-3">
                      {inv.status === 'draft' && (
                        <button onClick={() => updateStatus(inv.id, 'issued')} className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded-lg font-medium">Issue</button>
                      )}
                      {inv.status === 'issued' && daysOverdue > 0 && (
                        <button onClick={() => updateStatus(inv.id, 'overdue')} className="text-xs bg-red-100 hover:bg-red-200 text-red-700 px-2 py-1 rounded-lg font-medium">Mark Overdue</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-200 bg-gray-50">
                <td colSpan={3} className="py-2 px-3 text-xs font-semibold text-gray-600">Totals</td>
                <td className="py-2 px-3 text-right text-sm font-bold text-gray-900">{formatCurrency(invoices.reduce((s, i) => s + i.amount, 0))}</td>
                <td className="py-2 px-3 text-right text-sm font-bold text-emerald-600">{formatCurrency(invoices.reduce((s, i) => s + i.amount_paid, 0))}</td>
                <td className="py-2 px-3 text-right text-sm font-bold text-gray-900">{formatCurrency(invoices.reduce((s, i) => s + (i.amount - i.amount_paid), 0))}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── PAYMENTS TAB ────────────────────────────────────────────────────────────

function PaymentsTab({ projectId }: { projectId: string }) {
  const [payments, setPayments] = useState<PaymentCollection[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ invoice_id: '', amount_collected: 0, payment_method: 'bank_transfer' as const, reference_number: '', payment_date: '', notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [payRes, invRes] = await Promise.all([
      fetch(`/api/payment-collections?project_id=${projectId}`),
      fetch(`/api/invoices?project_id=${projectId}`),
    ]);
    const payRaw = await payRes.json();
    const invRaw = await invRes.json();
    setPayments(Array.isArray(payRaw) ? payRaw : []);
    const invData: Invoice[] = Array.isArray(invRaw) ? invRaw : [];
    setInvoices(invData.filter(i => i.status !== 'paid' && i.status !== 'cancelled'));
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/payment-collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: projectId, ...form }),
      });
      if (!res.ok) {
        const err = await res.json();
        setSaveError(err.error ?? `Error ${res.status}`);
        return;
      }
      setShowForm(false);
      setSaveError(null);
      setForm({ invoice_id: '', amount_collected: 0, payment_method: 'bank_transfer', reference_number: '', payment_date: '', notes: '' });
      load();
    } finally {
      setSaving(false);
    }
  };

  const totalCollected = payments.reduce((s, p) => s + p.amount_collected, 0);
  const selectedInvoice = invoices.find(i => i.id === form.invoice_id);
  const outstandingForSelected = selectedInvoice ? selectedInvoice.amount - selectedInvoice.amount_paid : 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Payment Collections</h3>
          <p className="text-xs text-gray-400 mt-0.5">Total collected: <strong className="text-emerald-700">{formatCurrency(totalCollected)}</strong></p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm flex items-center gap-1.5">
          <Plus className="h-4 w-4" /> Record Payment
        </button>
      </div>

      {showForm && (
        <div className="card p-4 mb-4 border border-emerald-200 bg-emerald-50/20">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Record Payment Received</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Invoice *</label>
              <select className="input-field w-full" value={form.invoice_id} onChange={e => {
                const invId = e.target.value;
                const inv = invoices.find(i => i.id === invId);
                const outstanding = inv ? inv.amount - inv.amount_paid : 0;
                setForm(f => ({
                  ...f,
                  invoice_id: invId,
                  amount_collected: inv ? outstanding : 0,
                  payment_date: f.payment_date || new Date().toISOString().slice(0, 10),
                }));
              }}>
                <option value="">— Select Invoice —</option>
                {invoices.map(i => <option key={i.id} value={i.id}>{i.invoice_number} — O/S: {formatCurrency(i.amount - i.amount_paid)}{i.due_date ? ` · Due ${fmtDate(i.due_date)}` : ''}</option>)}
              </select>
              {selectedInvoice && (
                <div className="mt-2 rounded-lg bg-white border border-emerald-200 px-3 py-2 grid grid-cols-3 gap-x-4 gap-y-1 text-xs">
                  <span className="text-gray-400">Invoice No.</span>
                  <span className="col-span-2 font-medium text-gray-800">{selectedInvoice.invoice_number}</span>
                  <span className="text-gray-400">Invoice Amount</span>
                  <span className="col-span-2 text-gray-800">{formatCurrency(selectedInvoice.amount)}</span>
                  {selectedInvoice.vat_amount > 0 && <>
                    <span className="text-gray-400">VAT</span>
                    <span className="col-span-2 text-gray-800">{formatCurrency(selectedInvoice.vat_amount)}</span>
                  </>}
                  <span className="text-gray-400">Already Paid</span>
                  <span className="col-span-2 text-emerald-700">{formatCurrency(selectedInvoice.amount_paid)}</span>
                  <span className="text-gray-400 font-semibold">Balance Due</span>
                  <span className="col-span-2 font-bold text-orange-600">{formatCurrency(outstandingForSelected)}</span>
                  {selectedInvoice.due_date && <>
                    <span className="text-gray-400">Due Date</span>
                    <span className="col-span-2 text-gray-800">{fmtDate(selectedInvoice.due_date)}</span>
                  </>}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Amount Collected (₱) *</label>
              <input className="input-field w-full" type="number" max={outstandingForSelected || undefined} value={form.amount_collected || ''} onChange={e => setForm(f => ({ ...f, amount_collected: +e.target.value }))} placeholder="0.00" />
              {selectedInvoice && <p className="text-xs text-gray-400 mt-0.5">Max: {formatCurrency(outstandingForSelected)}</p>}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Payment Method</label>
              <select className="input-field w-full" value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as typeof form.payment_method }))}>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="check">Check</option>
                <option value="cash">Cash</option>
                <option value="online">Online</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Reference / Check #</label>
              <input className="input-field w-full" value={form.reference_number} onChange={e => setForm(f => ({ ...f, reference_number: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Payment Date</label>
              <input className="input-field w-full" type="date" value={form.payment_date} onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} />
            </div>
          </div>
          {saveError && (
            <div className="mb-2 mt-2 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{saveError}</div>
          )}
          <div className="flex gap-2 mt-3">
            <button onClick={save} disabled={!form.invoice_id || !form.amount_collected || saving} className="btn-primary text-sm disabled:opacity-50">{saving ? 'Saving…' : 'Save Payment'}</button>
            <button onClick={() => { setShowForm(false); setSaveError(null); }} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
      ) : payments.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No payments recorded yet.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Date</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Invoice</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Amount</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Method</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Reference</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-700">{fmtDate(p.payment_date)}</td>
                  <td className="py-2 px-3 font-medium text-gray-900">
                    {(p.invoices as unknown as { invoice_number: string } | undefined)?.invoice_number ?? '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-700">{formatCurrency(p.amount_collected)}</td>
                  <td className="py-2 px-3 text-gray-600 capitalize">{p.payment_method.replace('_', ' ')}</td>
                  <td className="py-2 px-3 text-gray-600">{p.reference_number || '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-200 bg-gray-50">
                <td colSpan={2} className="py-2 px-3 text-xs font-semibold text-gray-600">Total Collected</td>
                <td className="py-2 px-3 text-right text-sm font-bold text-emerald-700">{formatCurrency(totalCollected)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── AR AGING TAB ────────────────────────────────────────────────────────────

function ARAgingTab({ projectId }: { projectId: string }) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/invoices?project_id=${projectId}`)
      .then(r => r.json())
      .then((data: Invoice[] | unknown) => {
        const arr: Invoice[] = Array.isArray(data) ? data : [];
        setInvoices(arr.filter(i => i.status !== 'paid' && i.status !== 'cancelled'));
        setLoading(false);
      });
  }, [projectId]);

  if (loading) return <p className="text-sm text-gray-400 text-center py-8">Loading…</p>;

  const today = new Date();

  const bucket = (inv: Invoice) => {
    if (!inv.due_date) return 'Not Due';
    const days = Math.floor((today.getTime() - new Date(inv.due_date).getTime()) / 86400000);
    if (days < 0) return 'Not Due';
    if (days <= 30) return '1-30 days';
    if (days <= 60) return '31-60 days';
    if (days <= 90) return '61-90 days';
    return 'Over 90 days';
  };

  const BUCKET_ORDER = ['Not Due', '1-30 days', '31-60 days', '61-90 days', 'Over 90 days'];
  const BUCKET_STYLE: Record<string, string> = {
    'Not Due': 'bg-gray-50',
    '1-30 days': 'bg-yellow-50/60',
    '31-60 days': 'bg-orange-50/60',
    '61-90 days': 'bg-red-50/40',
    'Over 90 days': 'bg-red-100/60',
  };

  const grouped = BUCKET_ORDER.reduce<Record<string, Invoice[]>>((acc, b) => ({ ...acc, [b]: [] }), {});
  invoices.forEach(inv => {
    const b = bucket(inv);
    grouped[b].push(inv);
  });

  const bucketTotals = BUCKET_ORDER.map(b => ({
    label: b,
    total: grouped[b].reduce((s, i) => s + (i.amount - i.amount_paid), 0),
    count: grouped[b].length,
  }));
  const grandTotal = bucketTotals.reduce((s, b) => s + b.total, 0);

  const BUCKET_BADGE: Record<string, string> = {
    'Not Due': 'bg-gray-100 text-gray-600',
    '1-30 days': 'bg-yellow-100 text-yellow-700',
    '31-60 days': 'bg-orange-100 text-orange-700',
    '61-90 days': 'bg-red-100 text-red-700',
    'Over 90 days': 'bg-red-200 text-red-800',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">AR Aging Report</h3>
        <span className="text-xs text-gray-400">As of {today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
      </div>

      {/* Aging summary bands */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
        {bucketTotals.map(b => (
          <div key={b.label} className={`card p-3 text-center ${b.total > 0 && b.label !== 'Not Due' ? 'border border-orange-200' : ''}`}>
            <p className="text-xs text-gray-400 font-medium">{b.label}</p>
            <p className={`text-sm font-bold mt-1 ${b.label === 'Over 90 days' && b.total > 0 ? 'text-red-600' : b.label !== 'Not Due' && b.total > 0 ? 'text-orange-600' : 'text-gray-900'}`}>{formatCurrency(b.total)}</p>
            <p className="text-xs text-gray-400">{b.count} invoice{b.count !== 1 ? 's' : ''}</p>
          </div>
        ))}
      </div>

      {invoices.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No outstanding receivables. Great job! 🎉</p></div>
      ) : (
        <>
          {BUCKET_ORDER.filter(b => grouped[b].length > 0).map(b => (
            <div key={b} className="mb-4">
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg mb-2 ${BUCKET_STYLE[b]}`}>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${BUCKET_BADGE[b]}`}>{b}</span>
                <span className="text-sm font-semibold text-gray-900">{formatCurrency(grouped[b].reduce((s, i) => s + (i.amount - i.amount_paid), 0))}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-1.5 px-3 text-xs text-gray-400 font-medium">Invoice #</th>
                      <th className="text-left py-1.5 px-3 text-xs text-gray-400 font-medium">Issued</th>
                      <th className="text-left py-1.5 px-3 text-xs text-gray-400 font-medium">Due</th>
                      <th className="text-right py-1.5 px-3 text-xs text-gray-400 font-medium">Amount</th>
                      <th className="text-right py-1.5 px-3 text-xs text-gray-400 font-medium">Collected</th>
                      <th className="text-right py-1.5 px-3 text-xs text-gray-400 font-medium">Outstanding</th>
                      <th className="text-left py-1.5 px-3 text-xs text-gray-400 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grouped[b].map(inv => (
                      <tr key={inv.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-1.5 px-3 font-medium text-gray-900">{inv.invoice_number}</td>
                        <td className="py-1.5 px-3 text-gray-600">{fmtDate(inv.issued_at)}</td>
                        <td className="py-1.5 px-3 text-gray-600">{fmtDate(inv.due_date)}</td>
                        <td className="py-1.5 px-3 text-right text-gray-900">{formatCurrency(inv.amount)}</td>
                        <td className="py-1.5 px-3 text-right text-emerald-600">{formatCurrency(inv.amount_paid)}</td>
                        <td className="py-1.5 px-3 text-right font-semibold text-gray-900">{formatCurrency(inv.amount - inv.amount_paid)}</td>
                        <td className="py-1.5 px-3">
                          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                            inv.status === 'partial' ? 'bg-yellow-100 text-yellow-700' :
                            inv.status === 'issued' ? 'bg-blue-100 text-blue-700' :
                            inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-600'
                          }`}>{inv.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <div className="card p-3 flex justify-between items-center bg-gray-50">
            <span className="text-sm font-semibold text-gray-700">Total Outstanding AR</span>
            <span className="text-lg font-bold text-gray-900">{formatCurrency(grandTotal)}</span>
          </div>
        </>
      )}
    </div>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

type CollectionTab = 'contract' | 'billing' | 'invoices' | 'payments' | 'aging';

export default function CollectionPage({ projectId }: { projectId: string }) {
  const [tab, setTab] = useState<CollectionTab>('contract');

  const tabs: { id: CollectionTab; label: string; icon: React.ElementType }[] = [
    { id: 'contract',  label: 'Contract Setup',  icon: BookOpen },
    { id: 'billing',  label: 'Progress Billing', icon: FileText },
    { id: 'invoices', label: 'Invoices',          icon: ReceiptText },
    { id: 'payments', label: 'Payments',          icon: Landmark },
    { id: 'aging',    label: 'AR Aging',          icon: BarChart3 },
  ];

  return (
    <div className="space-y-5">
      {/* Sub-tab nav */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-gray-100/70 rounded-xl">
        {tabs.map(t => (
          <SubTab key={t.id} label={t.label} icon={t.icon} active={tab === t.id} onClick={() => setTab(t.id)} />
        ))}
      </div>

      {/* Content */}
      <div className="card p-5">
        {tab === 'contract'  && <ContractSetupTab projectId={projectId} />}
        {tab === 'billing'   && <ProgressBillingTab projectId={projectId} />}
        {tab === 'invoices'  && <InvoicesTab projectId={projectId} />}
        {tab === 'payments'  && <PaymentsTab projectId={projectId} />}
        {tab === 'aging'     && <ARAgingTab projectId={projectId} />}
      </div>
    </div>
  );
}
