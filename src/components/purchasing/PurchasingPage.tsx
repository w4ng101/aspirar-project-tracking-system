'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, ChevronDown, ChevronUp, Truck, ShoppingCart, ClipboardList, Building2, CreditCard } from 'lucide-react';
import { formatCurrency } from '@/lib/progress';
import type {
  Supplier, PurchaseRequest, PurchaseOrder, Delivery, AccountsPayable, PurchaseRequestItem,
} from '@/types';

// ─── helpers ────────────────────────────────────────────────────────────────

function fmtDate(d: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const PR_STATUS: Record<string, string> = {
  draft:    'bg-gray-100 text-gray-600',
  pending:  'bg-yellow-100 text-yellow-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
};

const PO_STATUS: Record<string, string> = {
  issued:    'bg-blue-100 text-blue-700',
  partial:   'bg-yellow-100 text-yellow-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  closed:    'bg-gray-100 text-gray-600',
};

const AP_STATUS: Record<string, string> = {
  unpaid:  'bg-red-100 text-red-700',
  partial: 'bg-yellow-100 text-yellow-700',
  paid:    'bg-emerald-100 text-emerald-700',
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

function SectionHeader({ title, onAdd }: { title: string; onAdd: () => void }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      <button onClick={onAdd} className="btn-primary text-sm flex items-center gap-1.5">
        <Plus className="h-4 w-4" /> Add New
      </button>
    </div>
  );
}

// ─── SUPPLIERS TAB ───────────────────────────────────────────────────────────

function SuppliersTab() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', contact: '', email: '', phone: '', address: '', terms_days: 30, notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/suppliers');
    const data = await res.json();
    setSuppliers(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    await fetch('/api/suppliers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    setShowForm(false);
    setForm({ name: '', contact: '', email: '', phone: '', address: '', terms_days: 30, notes: '' });
    load();
  };

  return (
    <div>
      <SectionHeader title="Suppliers" onAdd={() => setShowForm(true)} />

      {showForm && (
        <div className="card p-4 mb-4 border border-blue-200 bg-blue-50/30">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">New Supplier</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Company Name *</label>
              <input className="input-field w-full" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="ABC Construction Supplies" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Contact Person</label>
              <input className="input-field w-full" value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Email</label>
              <input className="input-field w-full" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Phone</label>
              <input className="input-field w-full" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Payment Terms (days)</label>
              <input className="input-field w-full" type="number" value={form.terms_days} onChange={e => setForm(f => ({ ...f, terms_days: +e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Address</label>
              <input className="input-field w-full" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={save} disabled={!form.name} className="btn-primary text-sm">Save Supplier</button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
      ) : suppliers.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No suppliers yet.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Name</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Contact</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Phone</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Email</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Terms</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map(s => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-2 px-3 font-medium text-gray-900">{s.name}</td>
                  <td className="py-2 px-3 text-gray-600">{s.contact ?? '—'}</td>
                  <td className="py-2 px-3 text-gray-600">{s.phone ?? '—'}</td>
                  <td className="py-2 px-3 text-gray-600">{s.email ?? '—'}</td>
                  <td className="py-2 px-3 text-right text-gray-600">{s.terms_days} days</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── PURCHASE REQUESTS TAB ───────────────────────────────────────────────────

function PurchaseRequestsTab({ projectId }: { projectId: string }) {
  const [prs, setPrs] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [form, setForm] = useState({ requested_by: '', needed_date: '', reason: '', notes: '' });
  const [items, setItems] = useState<{ description: string; unit: string; quantity: number; unit_price: number }[]>([
    { description: '', unit: '', quantity: 1, unit_price: 0 },
  ]);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/purchase-requests?project_id=${projectId}`);
    const data = await res.json();
    setPrs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const genPRNumber = () => `PR-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/purchase-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: projectId, pr_number: genPRNumber(), ...form, items }),
      });
      if (!res.ok) {
        const err = await res.json();
        setSaveError(err.error ?? `Error ${res.status}`);
        return;
      }
      setShowForm(false);
      setSaveError(null);
      setForm({ requested_by: '', needed_date: '', reason: '', notes: '' });
      setItems([{ description: '', unit: '', quantity: 1, unit_price: 0 }]);
      load();
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/purchase-requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    load();
  };

  const addItem = () => setItems(i => [...i, { description: '', unit: '', quantity: 1, unit_price: 0 }]);
  const removeItem = (idx: number) => setItems(i => i.filter((_, j) => j !== idx));

  return (
    <div>
      <SectionHeader title="Purchase Requests" onAdd={() => setShowForm(true)} />

      {showForm && (
        <div className="card p-4 mb-4 border border-blue-200 bg-blue-50/30">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">New Purchase Request</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Requested By</label>
              <input className="input-field w-full" value={form.requested_by} onChange={e => setForm(f => ({ ...f, requested_by: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Needed Date</label>
              <input className="input-field w-full" type="date" value={form.needed_date} onChange={e => setForm(f => ({ ...f, needed_date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Reason / Purpose</label>
              <input className="input-field w-full" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="e.g. Slab Pouring" />
            </div>
          </div>

          <p className="text-xs font-semibold text-gray-600 mb-2">Items</p>
          <div className="overflow-x-auto mb-2">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium">Description</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-20">Unit</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-20">Qty</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-28">Unit Price (₱)</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" value={item.description} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} placeholder="500 bags Cement" /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" value={item.unit} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, unit: e.target.value } : x))} placeholder="bags" /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" type="number" value={item.quantity} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, quantity: +e.target.value } : x))} /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" type="number" value={item.unit_price} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, unit_price: +e.target.value } : x))} /></td>
                    <td><button onClick={() => removeItem(idx)} className="text-red-400 hover:text-red-600 text-xs px-1">✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={addItem} className="text-xs text-blue-600 hover:underline mb-3">+ Add Item</button>

          {saveError && (
            <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{saveError}</div>
          )}
          <div className="flex gap-2">
            <button onClick={save} disabled={saving} className="btn-primary text-sm disabled:opacity-50">
              {saving ? 'Saving…' : 'Submit PR'}
            </button>
            <button onClick={() => { setShowForm(false); setSaveError(null); }} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
      ) : prs.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No purchase requests yet.</p></div>
      ) : (
        <div className="space-y-2">
          {prs.map(pr => (
            <div key={pr.id} className="card p-0 overflow-hidden">
              <div
                className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpanded(e => e === pr.id ? null : pr.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-gray-900">{pr.pr_number}</span>
                    <StatusBadge status={pr.status} map={PR_STATUS} />
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Requested by: {pr.requested_by ?? '—'} &nbsp;·&nbsp; Needed: {fmtDate(pr.needed_date)}
                    {pr.reason ? ` · ${pr.reason}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {pr.status === 'pending' && (
                    <>
                      <button onClick={e => { e.stopPropagation(); updateStatus(pr.id, 'approved'); }} className="text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-2 py-1 rounded-lg font-medium">Approve</button>
                      <button onClick={e => { e.stopPropagation(); updateStatus(pr.id, 'rejected'); }} className="text-xs bg-red-100 hover:bg-red-200 text-red-700 px-2 py-1 rounded-lg font-medium">Reject</button>
                    </>
                  )}
                  {pr.status === 'draft' && (
                    <button onClick={e => { e.stopPropagation(); updateStatus(pr.id, 'pending'); }} className="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-700 px-2 py-1 rounded-lg font-medium">Submit for Approval</button>
                  )}
                  {expanded === pr.id ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                </div>
              </div>

              {expanded === pr.id && (pr.purchase_request_items?.length ?? 0) > 0 && (
                <div className="border-t border-gray-100 px-4 pb-3">
                  <table className="w-full text-xs mt-2">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left py-1 text-gray-400 font-medium">Item</th>
                        <th className="text-right py-1 text-gray-400 font-medium">Qty</th>
                        <th className="text-left py-1 pl-2 text-gray-400 font-medium">Unit</th>
                        <th className="text-right py-1 text-gray-400 font-medium">Unit Price</th>
                        <th className="text-right py-1 text-gray-400 font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pr.purchase_request_items?.map((it: PurchaseRequestItem) => (
                        <tr key={it.id} className="border-b border-gray-50">
                          <td className="py-1 text-gray-800">{it.description}</td>
                          <td className="py-1 text-right text-gray-700">{it.quantity}</td>
                          <td className="py-1 pl-2 text-gray-600">{it.unit ?? '—'}</td>
                          <td className="py-1 text-right text-gray-700">{formatCurrency(it.unit_price)}</td>
                          <td className="py-1 text-right font-semibold text-gray-900">{formatCurrency(it.quantity * it.unit_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── PURCHASE ORDERS TAB ─────────────────────────────────────────────────────

function PurchaseOrdersTab({ projectId }: { projectId: string }) {
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [prs, setPrs] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [form, setForm] = useState({ supplier_id: '', pr_id: '', issue_date: '', delivery_date: '', payment_terms: 30, notes: '' });
  const [items, setItems] = useState([{ description: '', unit: '', quantity: 1, unit_price: 0 }]);

  const load = useCallback(async () => {
    setLoading(true);
    const [posRes, supRes, prRes] = await Promise.all([
      fetch(`/api/purchase-orders?project_id=${projectId}`),
      fetch('/api/suppliers'),
      fetch(`/api/purchase-requests?project_id=${projectId}`),
    ]);
    const posData = await posRes.json();
    const supData = await supRes.json();
    const prData = await prRes.json();
    setPos(Array.isArray(posData) ? posData : []);
    setSuppliers(Array.isArray(supData) ? supData : []);
    setPrs(Array.isArray(prData) ? prData.filter((p: PurchaseRequest) => p.status === 'approved') : []);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const genPONumber = () => `PO-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: projectId,
          po_number: genPONumber(),
          ...form,
          supplier_id: form.supplier_id || null,
          pr_id: form.pr_id || null,
          items,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setSaveError(err.error ?? `Error ${res.status}`);
        return;
      }
      setShowForm(false);
      setSaveError(null);
      setForm({ supplier_id: '', pr_id: '', issue_date: '', delivery_date: '', payment_terms: 30, notes: '' });
      setItems([{ description: '', unit: '', quantity: 1, unit_price: 0 }]);
      load();
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/purchase-orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div>
      <SectionHeader title="Purchase Orders" onAdd={() => setShowForm(true)} />

      {showForm && (
        <div className="card p-4 mb-4 border border-blue-200 bg-blue-50/30">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">New Purchase Order</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Supplier</label>
              <select className="input-field w-full" value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))}>
                <option value="">— Select Supplier —</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">From PR (optional)</label>
              <select
                className="input-field w-full"
                value={form.pr_id}
                onChange={e => {
                  const prId = e.target.value;
                  setForm(f => ({ ...f, pr_id: prId }));
                  if (prId) {
                    const selectedPr = prs.find(p => p.id === prId);
                    if (selectedPr?.purchase_request_items?.length) {
                      setItems(selectedPr.purchase_request_items.map(i => ({
                        description: i.description,
                        unit: i.unit ?? '',
                        quantity: i.quantity,
                        unit_price: i.unit_price ?? 0,
                      })));
                    }
                  } else {
                    setItems([{ description: '', unit: '', quantity: 1, unit_price: 0 }]);
                  }
                }}
              >
                <option value="">— None —</option>
                {prs.map(p => <option key={p.id} value={p.id}>{p.pr_number}{p.reason ? ` — ${p.reason}` : ''}</option>)}
              </select>
              {form.pr_id && prs.find(p => p.id === form.pr_id)?.purchase_request_items?.length ? (
                <p className="text-xs text-emerald-600 mt-0.5">✓ {prs.find(p => p.id === form.pr_id)!.purchase_request_items!.length} line item(s) pulled from PR</p>
              ) : null}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Payment Terms (days)</label>
              <input className="input-field w-full" type="number" value={form.payment_terms} onChange={e => setForm(f => ({ ...f, payment_terms: +e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Issue Date</label>
              <input className="input-field w-full" type="date" value={form.issue_date} onChange={e => setForm(f => ({ ...f, issue_date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Expected Delivery</label>
              <input className="input-field w-full" type="date" value={form.delivery_date} onChange={e => setForm(f => ({ ...f, delivery_date: e.target.value }))} />
            </div>
          </div>

          <p className="text-xs font-semibold text-gray-600 mb-2">Line Items</p>
          <div className="overflow-x-auto mb-2">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium">Description</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-16">Unit</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-20">Qty</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-28">Unit Price (₱)</th>
                  <th className="text-right py-1 pr-2 text-gray-400 font-medium w-28">Total</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" value={item.description} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" value={item.unit} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, unit: e.target.value } : x))} /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" type="number" value={item.quantity} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, quantity: +e.target.value } : x))} /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" type="number" value={item.unit_price} onChange={e => setItems(it => it.map((x, i) => i === idx ? { ...x, unit_price: +e.target.value } : x))} /></td>
                    <td className="pr-2 py-1 text-right font-semibold text-xs">{formatCurrency(item.quantity * item.unit_price)}</td>
                    <td><button onClick={() => setItems(i => i.filter((_, j) => j !== idx))} className="text-red-400 hover:text-red-600 text-xs px-1">✕</button></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} />
                  <td className="text-right text-xs font-semibold text-gray-700 py-1 pr-2">Grand Total:</td>
                  <td className="text-right text-sm font-bold text-gray-900 pr-2">{formatCurrency(items.reduce((s, i) => s + i.quantity * i.unit_price, 0))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <button onClick={() => setItems(i => [...i, { description: '', unit: '', quantity: 1, unit_price: 0 }])} className="text-xs text-blue-600 hover:underline mb-3">+ Add Line Item</button>

          {saveError && (
            <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{saveError}</div>
          )}
          <div className="flex gap-2">
            <button onClick={save} disabled={saving} className="btn-primary text-sm disabled:opacity-50">{saving ? 'Saving…' : 'Issue PO'}</button>
            <button onClick={() => { setShowForm(false); setSaveError(null); }} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
      ) : pos.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No purchase orders yet.</p></div>
      ) : (
        <div className="space-y-2">
          {pos.map(po => {
            const total = (po.purchase_order_items ?? []).reduce(
              (s, i) => s + (i.quantity ?? 0) * (i.unit_price ?? 0), 0
            );
            return (
              <div key={po.id} className="card p-0 overflow-hidden">
                <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpanded(e => e === po.id ? null : po.id)}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-gray-900">{po.po_number}</span>
                      <StatusBadge status={po.status} map={PO_STATUS} />
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Supplier: {po.suppliers?.name ?? '—'} &nbsp;·&nbsp; Terms: {po.payment_terms} days &nbsp;·&nbsp; Total: <strong>{formatCurrency(total)}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {po.status === 'issued' && (
                      <button onClick={e => { e.stopPropagation(); updateStatus(po.id, 'partial'); }} className="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-700 px-2 py-1 rounded-lg font-medium">Mark Partial</button>
                    )}
                    {(po.status === 'issued' || po.status === 'partial') && (
                      <button onClick={e => { e.stopPropagation(); updateStatus(po.id, 'delivered'); }} className="text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-2 py-1 rounded-lg font-medium">Delivered</button>
                    )}
                    {expanded === po.id ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                  </div>
                </div>

                {expanded === po.id && (po.purchase_order_items?.length ?? 0) > 0 && (
                  <div className="border-t border-gray-100 px-4 pb-3">
                    <table className="w-full text-xs mt-2">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left py-1 text-gray-400 font-medium">Item</th>
                          <th className="text-right py-1 text-gray-400 font-medium">Qty</th>
                          <th className="text-left py-1 pl-2 text-gray-400 font-medium">Unit</th>
                          <th className="text-right py-1 text-gray-400 font-medium">Price</th>
                          <th className="text-right py-1 text-gray-400 font-medium">Total</th>
                          <th className="text-right py-1 text-gray-400 font-medium">Delivered</th>
                        </tr>
                      </thead>
                      <tbody>
                        {po.purchase_order_items?.map(it => (
                          <tr key={it.id} className="border-b border-gray-50">
                            <td className="py-1 text-gray-800">{it.description}</td>
                            <td className="py-1 text-right">{it.quantity}</td>
                            <td className="py-1 pl-2 text-gray-600">{it.unit ?? '—'}</td>
                            <td className="py-1 text-right">{formatCurrency(it.unit_price)}</td>
                            <td className="py-1 text-right font-semibold">{formatCurrency(it.quantity * it.unit_price)}</td>
                            <td className="py-1 text-right text-emerald-600">{it.delivered_qty ?? 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── DELIVERIES TAB ───────────────────────────────────────────────────────────

function DeliveriesTab({ projectId }: { projectId: string }) {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ po_id: '', delivery_date: '', received_by: '', notes: '' });
  const [dItems, setDItems] = useState([{ description: '', quantity_received: 0, quantity_damaged: 0 }]);
  const [poConfirm, setPoConfirm] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [delRes, poRes] = await Promise.all([
      fetch(`/api/deliveries?project_id=${projectId}`),
      fetch(`/api/purchase-orders?project_id=${projectId}`),
    ]);
    const [delData, poData] = await Promise.all([
      delRes.json(),
      poRes.json(),
    ]);
    setDeliveries(Array.isArray(delData) ? delData : []);
    const poArr: PurchaseOrder[] = Array.isArray(poData) ? poData : [];
    setPos(poArr.filter(p => p.status !== 'closed'));
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true); setSaveError(null);
    try {
      const res = await fetch('/api/deliveries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: projectId, ...form, items: dItems }),
      });
      if (!res.ok) { const err = await res.json(); setSaveError(err.error ?? `Error ${res.status}`); return; }
      setShowForm(false);
      setForm({ po_id: '', delivery_date: '', received_by: '', notes: '' });
      setDItems([{ description: '', quantity_received: 0, quantity_damaged: 0 }]);
      setPoConfirm(null);
      load();
    } finally { setSaving(false); }
  };

  return (
    <div>
      <SectionHeader title="Deliveries & Receiving" onAdd={() => setShowForm(true)} />

      {showForm && (
        <div className="card p-4 mb-4 border border-blue-200 bg-blue-50/30">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Record Delivery</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Purchase Order *</label>
              <select className="input-field w-full" value={form.po_id} onChange={e => {
                const poId = e.target.value;
                setForm(f => ({ ...f, po_id: poId }));
                if (poId) {
                  const selectedPo = pos.find(p => p.id === poId);
                  if (selectedPo?.purchase_order_items?.length) {
                    const mapped = selectedPo.purchase_order_items.map(i => ({
                      description: i.description,
                      quantity_received: i.quantity,
                      quantity_damaged: 0,
                    }));
                    setDItems(mapped);
                    setPoConfirm(mapped.length);
                  } else {
                    setDItems([{ description: '', quantity_received: 0, quantity_damaged: 0 }]);
                    setPoConfirm(null);
                  }
                } else {
                  setDItems([{ description: '', quantity_received: 0, quantity_damaged: 0 }]);
                  setPoConfirm(null);
                }
              }}>
                <option value="">— Select PO —</option>
                {pos.map(p => <option key={p.id} value={p.id}>{p.po_number}{p.suppliers?.name ? ` — ${p.suppliers.name}` : ''}</option>)}
              </select>
              {poConfirm !== null && (
                <p className="text-xs text-green-600 mt-1">✓ {poConfirm} line item(s) pulled from PO</p>
              )}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Delivery Date</label>
              <input className="input-field w-full" type="date" value={form.delivery_date} onChange={e => setForm(f => ({ ...f, delivery_date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Received By</label>
              <input className="input-field w-full" value={form.received_by} onChange={e => setForm(f => ({ ...f, received_by: e.target.value }))} />
            </div>
          </div>
          <p className="text-xs font-semibold text-gray-600 mb-2">Items Received</p>
          <div className="overflow-x-auto mb-2">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium">Description</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-24">Qty Received</th>
                  <th className="text-left py-1 pr-2 text-gray-400 font-medium w-24">Qty Damaged</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {dItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" value={item.description} onChange={e => setDItems(it => it.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} placeholder="Item description" /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" type="number" value={item.quantity_received} onChange={e => setDItems(it => it.map((x, i) => i === idx ? { ...x, quantity_received: +e.target.value } : x))} /></td>
                    <td className="pr-2 py-1"><input className="input-field w-full text-xs" type="number" value={item.quantity_damaged} onChange={e => setDItems(it => it.map((x, i) => i === idx ? { ...x, quantity_damaged: +e.target.value } : x))} /></td>
                    <td><button onClick={() => setDItems(i => i.filter((_, j) => j !== idx))} className="text-red-400 hover:text-red-600 text-xs px-1">✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={() => setDItems(i => [...i, { description: '', quantity_received: 0, quantity_damaged: 0 }])} className="text-xs text-blue-600 hover:underline mb-3">+ Add Item</button>
          {saveError && <div className="mb-2 rounded bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{saveError}</div>}
          <div className="flex gap-2">
            <button onClick={save} disabled={!form.po_id || saving} className="btn-primary text-sm">{saving ? 'Saving…' : 'Record Delivery'}</button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
      ) : deliveries.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No deliveries recorded yet.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Date</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">PO</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Supplier</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Received By</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Items</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map(d => (
                <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-700">{fmtDate(d.delivery_date)}</td>
                  <td className="py-2 px-3 font-medium text-gray-900">
                    {(d.purchase_orders as unknown as { po_number: string })?.po_number ?? '—'}
                  </td>
                  <td className="py-2 px-3 text-gray-600">
                    {(d.purchase_orders as unknown as { suppliers?: { name: string } })?.suppliers?.name ?? '—'}
                  </td>
                  <td className="py-2 px-3 text-gray-600">{d.received_by ?? '—'}</td>
                  <td className="py-2 px-3 text-right text-gray-700">{d.delivery_items?.length ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── ACCOUNTS PAYABLE TAB ─────────────────────────────────────────────────────

function AccountsPayableTab({ projectId }: { projectId: string }) {
  const [aps, setAps] = useState<AccountsPayable[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState<string | null>(null);
  const [payAmt, setPayAmt] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/accounts-payable?project_id=${projectId}`);
    const data = await res.json();
    setAps(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const recordPayment = async (id: string, currentPaid: number) => {
    const newPaid = currentPaid + parseFloat(payAmt || '0');
    await fetch(`/api/accounts-payable/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount_paid: newPaid }),
    });
    setPaying(null);
    setPayAmt('');
    load();
  };

  const today = new Date();
  const agingBuckets = { current: 0, '1-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
  aps.filter(ap => ap.status !== 'paid').forEach(ap => {
    const due = ap.due_date ? (today.getTime() - new Date(ap.due_date).getTime()) / 86400000 : 0;
    const remaining = ap.amount_due - ap.amount_paid;
    if (due <= 0) agingBuckets.current += remaining;
    else if (due <= 30) agingBuckets['1-30'] += remaining;
    else if (due <= 60) agingBuckets['31-60'] += remaining;
    else if (due <= 90) agingBuckets['61-90'] += remaining;
    else agingBuckets['90+'] += remaining;
  });
  const totalOutstanding = Object.values(agingBuckets).reduce((s, v) => s + v, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">Accounts Payable</h3>
      </div>

      {/* Aging summary */}
      {totalOutstanding > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
          {Object.entries(agingBuckets).map(([label, amt]) => (
            <div key={label} className={`card p-3 text-center ${label === '90+' && amt > 0 ? 'border border-red-200 bg-red-50/30' : label === '61-90' && amt > 0 ? 'border border-orange-200' : ''}`}>
              <p className="text-xs text-gray-400 font-medium">{label === 'current' ? 'Not Due' : `${label} days`}</p>
              <p className={`text-sm font-bold mt-1 ${label === '90+' && amt > 0 ? 'text-red-600' : label === '61-90' && amt > 0 ? 'text-orange-600' : 'text-gray-900'}`}>{formatCurrency(amt)}</p>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
      ) : aps.length === 0 ? (
        <div className="card py-10 text-center"><p className="text-gray-400 text-sm">No payables yet. Create a Purchase Order to generate AP entries.</p></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Supplier</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">PO</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Amount Due</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Paid</th>
                <th className="text-right py-2 px-3 text-xs text-gray-400 font-medium">Balance</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Due Date</th>
                <th className="text-left py-2 px-3 text-xs text-gray-400 font-medium">Status</th>
                <th className="py-2 px-3" />
              </tr>
            </thead>
            <tbody>
              {aps.map(ap => {
                const balance = ap.amount_due - ap.amount_paid;
                const daysOverdue = ap.due_date ? Math.floor((today.getTime() - new Date(ap.due_date).getTime()) / 86400000) : 0;
                return (
                  <tr key={ap.id} className={`border-b border-gray-50 hover:bg-gray-50 ${daysOverdue > 30 && ap.status !== 'paid' ? 'bg-red-50/30' : ''}`}>
                    <td className="py-2 px-3 font-medium text-gray-900">{(ap.suppliers as unknown as { name: string } | undefined)?.name ?? '—'}</td>
                    <td className="py-2 px-3 text-gray-600">{(ap.purchase_orders as unknown as { po_number: string } | undefined)?.po_number ?? '—'}</td>
                    <td className="py-2 px-3 text-right text-gray-900">{formatCurrency(ap.amount_due)}</td>
                    <td className="py-2 px-3 text-right text-emerald-600">{formatCurrency(ap.amount_paid)}</td>
                    <td className="py-2 px-3 text-right font-semibold text-gray-900">{formatCurrency(balance)}</td>
                    <td className="py-2 px-3 text-gray-600">
                      {fmtDate(ap.due_date)}
                      {daysOverdue > 0 && ap.status !== 'paid' && (
                        <span className="ml-1 text-xs text-red-500">({daysOverdue}d overdue)</span>
                      )}
                    </td>
                    <td className="py-2 px-3"><StatusBadge status={ap.status} map={AP_STATUS} /></td>
                    <td className="py-2 px-3">
                      {ap.status !== 'paid' && (
                        paying === ap.id ? (
                          <div className="flex items-center gap-1">
                            <input
                              className="input-field w-24 text-xs"
                              type="number"
                              placeholder="Amount"
                              value={payAmt}
                              onChange={e => setPayAmt(e.target.value)}
                            />
                            <button onClick={() => recordPayment(ap.id, ap.amount_paid)} className="text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-2 py-1 rounded-lg font-medium">Pay</button>
                            <button onClick={() => setPaying(null)} className="text-xs text-gray-400 hover:text-gray-600">✕</button>
                          </div>
                        ) : (
                          <button onClick={() => { setPaying(ap.id); setPayAmt(''); }} className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded-lg font-medium">Record Payment</button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-200 bg-gray-50">
                <td colSpan={2} className="py-2 px-3 text-xs font-semibold text-gray-600">Totals</td>
                <td className="py-2 px-3 text-right text-sm font-bold text-gray-900">{formatCurrency(aps.reduce((s, ap) => s + ap.amount_due, 0))}</td>
                <td className="py-2 px-3 text-right text-sm font-bold text-emerald-600">{formatCurrency(aps.reduce((s, ap) => s + ap.amount_paid, 0))}</td>
                <td className="py-2 px-3 text-right text-sm font-bold text-gray-900">{formatCurrency(aps.reduce((s, ap) => s + (ap.amount_due - ap.amount_paid), 0))}</td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

type PurchasingTab = 'requests' | 'orders' | 'deliveries' | 'payables' | 'suppliers';

export default function PurchasingPage({ projectId }: { projectId: string }) {
  const [tab, setTab] = useState<PurchasingTab>('requests');

  const tabs: { id: PurchasingTab; label: string; icon: React.ElementType }[] = [
    { id: 'requests',   label: 'Purchase Requests', icon: ClipboardList },
    { id: 'orders',     label: 'Purchase Orders',   icon: ShoppingCart },
    { id: 'deliveries', label: 'Deliveries',        icon: Truck },
    { id: 'payables',   label: 'Accounts Payable',  icon: CreditCard },
    { id: 'suppliers',  label: 'Suppliers',         icon: Building2 },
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
        {tab === 'requests'   && <PurchaseRequestsTab projectId={projectId} />}
        {tab === 'orders'     && <PurchaseOrdersTab projectId={projectId} />}
        {tab === 'deliveries' && <DeliveriesTab projectId={projectId} />}
        {tab === 'payables'   && <AccountsPayableTab projectId={projectId} />}
        {tab === 'suppliers'  && <SuppliersTab />}
      </div>
    </div>
  );
}
