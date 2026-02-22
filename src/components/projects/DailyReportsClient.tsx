'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, ChevronDown, ChevronUp, Edit2, Check, X, AlertTriangle } from 'lucide-react';
import type { DailyReport } from '@/types';
import { canAddReports } from '@/lib/roles';

interface Props {
  projectId: string;
  role?: string;
}

const WEATHER_OPTIONS = ['Sunny', 'Cloudy', 'Partly Cloudy', 'Rainy', 'Stormy', 'Windy', 'Hot', 'Humid'];

const EMPTY_FORM = {
  report_date: new Date().toISOString().slice(0, 10),
  weather: '',
  manpower: '',
  activities: '',
  issues: '',
};

export default function DailyReportsClient({ projectId, role = 'user' }: Props) {
  const isSuperAdmin = canAddReports(role);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<DailyReport>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?project_id=${projectId}`);
      if (!res.ok) throw new Error('Failed to load reports');
      setReports(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: projectId, ...form, manpower: form.manpower ? Number(form.manpower) : null }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error ?? 'Failed to create report');
      }
      setForm(EMPTY_FORM);
      setShowForm(false);
      await fetchReports();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/reports/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete report');
      setDeleteId(null);
      await fetchReports();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleEdit(id: string) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          manpower: editForm.manpower != null ? Number(editForm.manpower) : null,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error ?? 'Failed to update report');
      }
      setEditId(null);
      await fetchReports();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-700">Daily Field Reports</h3>
          <p className="text-xs text-gray-400 mt-0.5">{reports.length} report{reports.length !== 1 ? 's' : ''} logged</p>
        </div>
        <button
          onClick={() => { setShowForm((v) => !v); setError(null); }}
          className="btn-primary text-sm"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Cancel' : 'Add Report'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* -- Add Form -- */}
      {showForm && (
        <form onSubmit={handleAdd} className="card p-5 space-y-4 border-2 border-blue-100">
          <h4 className="font-semibold text-gray-800 text-sm">New Day Report</h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Date *</label>
              <input
                type="date"
                required
                className="input"
                value={form.report_date}
                onChange={(e) => setForm({ ...form, report_date: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Weather</label>
              <select
                className="input"
                value={form.weather}
                onChange={(e) => setForm({ ...form, weather: e.target.value })}
              >
                <option value="">Select weather…</option>
                {WEATHER_OPTIONS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Manpower (workers on site)</label>
              <input
                type="number"
                min="0"
                className="input"
                placeholder="e.g. 25"
                value={form.manpower}
                onChange={(e) => setForm({ ...form, manpower: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">Activities / Work Done</label>
            <textarea
              className="input resize-none"
              rows={2}
              placeholder="Describe work completed today…"
              value={form.activities}
              onChange={(e) => setForm({ ...form, activities: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Issues / Observations</label>
            <textarea
              className="input resize-none"
              rows={2}
              placeholder="Any delays, safety incidents, RFIs…"
              value={form.issues}
              onChange={(e) => setForm({ ...form, issues: e.target.value })}
            />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save Report'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      {/* -- Reports List -- */}
      {loading ? (
        <div className="card py-10 text-center text-sm text-gray-400">Loading reports…</div>
      ) : reports.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-grey-400 text-sm text-gray-400 mb-3">No field reports logged yet.</p>
          <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
            <Plus className="h-4 w-4" /> Log First Report
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-left font-semibold">Weather</th>
                <th className="px-4 py-3 text-right font-semibold">Manpower</th>
                <th className="px-4 py-3 text-left font-semibold hidden sm:table-cell">Activities</th>
                <th className="px-4 py-3 text-left font-semibold hidden md:table-cell">Issues</th>
                <th className="px-4 py-3 w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {reports.map((r) => (
                <>
                  <tr
                    key={r.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                  >
                    {editId === r.id ? (
                      /* Inline edit row */
                      <>
                        <td className="px-4 py-2">
                          <input
                            type="date"
                            className="input text-xs py-1"
                            value={editForm.report_date ?? r.report_date}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditForm({ ...editForm, report_date: e.target.value })}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <select
                            className="input text-xs py-1"
                            value={editForm.weather ?? r.weather ?? ''}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditForm({ ...editForm, weather: e.target.value })}
                          >
                            <option value="">- Select -</option>
                            {WEATHER_OPTIONS.map((w) => <option key={w} value={w}>{w}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            className="input text-xs py-1 w-20 text-right"
                            value={editForm.manpower ?? r.manpower ?? ''}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditForm({ ...editForm, manpower: Number(e.target.value) })}
                          />
                        </td>
                        <td className="px-4 py-2 hidden sm:table-cell">
                          <input
                            className="input text-xs py-1"
                            value={editForm.activities ?? r.activities ?? ''}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditForm({ ...editForm, activities: e.target.value })}
                          />
                        </td>
                        <td className="px-4 py-2 hidden md:table-cell">
                          <input
                            className="input text-xs py-1"
                            value={editForm.issues ?? r.issues ?? ''}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditForm({ ...editForm, issues: e.target.value })}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <button onClick={() => handleEdit(r.id)} disabled={saving} className="p-1 text-green-600 hover:bg-green-50 rounded">
                              <Check className="h-4 w-4" />
                            </button>
                            <button onClick={() => setEditId(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded">
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      /* Normal row */
                      <>
                        <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            {expandedId === r.id ? <ChevronUp className="h-3.5 w-3.5 text-gray-400" /> : <ChevronDown className="h-3.5 w-3.5 text-gray-400" />}
                            {new Date(r.report_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{r.weather ?? '-'}</td>
                        <td className="px-4 py-3 text-right text-gray-700 font-medium">{r.manpower ?? '-'}</td>
                        <td className="px-4 py-3 text-gray-500 hidden sm:table-cell max-w-xs truncate">
                          {r.activities ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-500 hidden md:table-cell max-w-xs truncate">{r.issues ?? '-'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            {isSuperAdmin && (
                              <button
                                onClick={() => { setEditId(r.id); setEditForm({ report_date: r.report_date, weather: r.weather ?? '', manpower: r.manpower ?? undefined, activities: r.activities ?? '', issues: r.issues ?? '' }); }}
                                className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {deleteId === r.id ? (
                              <>
                                <button onClick={() => handleDelete(r.id)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button onClick={() => setDeleteId(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded">
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <button onClick={() => setDeleteId(r.id)} className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                  {expandedId === r.id && editId !== r.id && (
                    <tr key={`${r.id}-expand`} className="bg-blue-50/40">
                      <td colSpan={6} className="px-6 py-3">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm">
                          {r.activities && (
                            <div>
                              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Activities</p>
                              <p className="text-gray-700">{r.activities}</p>
                            </div>
                          )}
                          {r.issues && (
                            <div>
                              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Issues / Notes</p>
                              <p className="text-gray-700">{r.issues}</p>
                            </div>
                          )}
                          {!r.activities && !r.issues && (
                            <p className="text-gray-400 text-xs col-span-2">No additional notes for this report.</p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
