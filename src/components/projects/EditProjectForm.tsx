'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Trash2, Check, X, AlertTriangle } from 'lucide-react';
import type { Project } from '@/types';

interface Props {
  project: Project;
}

export function EditProjectForm({ project }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = e.currentTarget;
    const val = (name: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement)?.value || null;

    const name = val('name');
    if (!name) { setError('Project name is required'); setLoading(false); return; }

    const payload: Record<string, unknown> = { name };
    const client = val('client');       if (client)      payload.client      = client;
    const contractor = val('contractor'); if (contractor)  payload.contractor  = contractor;
    const location = val('location');   if (location)    payload.location    = location;
    const start_date = val('start_date'); if (start_date) payload.start_date  = start_date;
    const projected_end = val('projected_end'); if (projected_end) payload.projected_end = projected_end;
    const actual_completion = val('actual_completion'); if (actual_completion) payload.actual_completion = actual_completion;
    payload.status = val('status') ?? 'planning';
    const budget = val('budget');
    payload.budget      = budget     !== null && budget     !== '' ? parseFloat(budget)     : null;
    const budget_used = val('budget_used');
    payload.budget_used = budget_used !== null && budget_used !== '' ? parseFloat(budget_used) : null;

    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error ?? 'Failed to update project');
      }
      router.push(`/projects/${project.id}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error ?? 'Failed to delete project');
      }
      router.push('/projects');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setDeleting(false);
      setShowDelete(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href={`/projects/${project.id}`} className="btn-secondary !px-2">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">Edit Project</h1>
          <p className="text-sm text-gray-500 truncate">{project.name}</p>
        </div>
        {/* Delete button */}
        {showDelete ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm text-red-600 font-medium">Delete?</span>
            <button onClick={handleDelete} disabled={deleting} className="p-2 rounded-lg bg-red-600 text-white hover:bg-red-700">
              <Check className="h-4 w-4" />
            </button>
            <button onClick={() => setShowDelete(false)} className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button onClick={() => setShowDelete(true)} className="btn-secondary text-red-600 hover:bg-red-50 shrink-0">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Error banner */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">Update failed</p>
              <p className="text-sm text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* -- Project Information -- */}
        <div className="card p-6 space-y-5">
          <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide border-b border-gray-100 pb-3">
            Project Information
          </h2>
          <div>
            <label htmlFor="name" className="label">Project Name *</label>
            <input id="name" name="name" required defaultValue={project.name} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="client" className="label">Client</label>
              <input id="client" name="client" defaultValue={project.client ?? ''} className="input" placeholder="Client / Owner" />
            </div>
            <div>
              <label htmlFor="contractor" className="label">Contractor</label>
              <input id="contractor" name="contractor" defaultValue={project.contractor ?? ''} className="input" placeholder="Main contractor" />
            </div>
          </div>
          <div>
            <label htmlFor="location" className="label">Location / Site</label>
            <input id="location" name="location" defaultValue={project.location ?? ''} className="input" placeholder="Project site address" />
          </div>
          <div>
            <label htmlFor="status" className="label">Status</label>
            <select id="status" name="status" defaultValue={project.status} className="input">
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* -- Dates -- */}
        <div className="card p-6 space-y-5">
          <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide border-b border-gray-100 pb-3">
            Dates
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="start_date" className="label">Start Date</label>
              <input id="start_date" name="start_date" type="date" defaultValue={project.start_date ?? ''} className="input" />
            </div>
            <div>
              <label htmlFor="projected_end" className="label">Projected Completion</label>
              <input id="projected_end" name="projected_end" type="date" defaultValue={project.projected_end ?? ''} className="input" />
            </div>
          </div>
          <div>
            <label htmlFor="actual_completion" className="label">
              Actual Completion
              <span className="text-gray-400 font-normal ml-1">(leave blank if ongoing)</span>
            </label>
            <input id="actual_completion" name="actual_completion" type="date" defaultValue={project.actual_completion ?? ''} className="input" />
          </div>
        </div>

        {/* -- Budget -- */}
        <div className="card p-6 space-y-5">
          <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide border-b border-gray-100 pb-3">
            Budget
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="budget" className="label">Total Budget (₱)</label>
              <input
                id="budget"
                name="budget"
                type="number"
                min="0"
                step="1000"
                defaultValue={project.budget ?? ''}
                className="input"
                placeholder="e.g. 5000000"
              />
            </div>
            <div>
              <label htmlFor="budget_used" className="label">Budget Used (₱)</label>
              <input
                id="budget_used"
                name="budget_used"
                type="number"
                min="0"
                step="1000"
                defaultValue={project.budget_used ?? ''}
                className="input"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
          <Link href={`/projects/${project.id}`} className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
