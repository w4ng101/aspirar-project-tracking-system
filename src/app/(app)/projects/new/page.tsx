'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckSquare, Square, Info, AlertTriangle } from 'lucide-react';
import { DEFAULT_PHASES } from '@/types';

export default function NewProjectPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useDefaultPhases, setUseDefaultPhases] = useState(true);

  // Guard: only superadmins can create projects
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => { if (d.role !== 'superadmin') router.replace('/dashboard'); })
      .catch(() => router.replace('/login'));
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = e.currentTarget;
    const val = (name: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement)?.value || null;

    const name = val('name');
    const data = {
      name: name as string,
      client: val('client'),
      contractor: val('contractor'),
      location: val('location'),
      start_date: val('start_date'),
      projected_end: val('projected_end'),
      actual_completion: val('actual_completion'),
      status: val('status') ?? 'planning',
      budget: val('budget'),
      budget_used: val('budget_used'),
    };

    try {
      if (!name) throw new Error('Project name is required');

      // 1. Create project
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error ?? 'Failed to create project');
      }

      const project = await res.json();

      // 2. Optionally seed default phases
      if (useDefaultPhases) {
        const seedRes = await fetch(`/api/projects/${project.id}/seed-phases`, {
          method: 'POST',
        });
        if (!seedRes.ok) {
          // Non-fatal - navigate anyway
          console.warn('Phase seeding failed');
        }
      }

      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/projects" className="btn-secondary !px-2">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">New Project</h1>
          <p className="text-sm text-gray-500">Fill in the project details below</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* -- Error banner (top) -- */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">Failed to create project</p>
              <p className="text-sm text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* -- Project Info -- */}
        <div className="card p-6 space-y-5">
          <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide border-b border-gray-100 pb-3">
            Project Information
          </h2>

          <div>
            <label htmlFor="name" className="label">Project Name *</label>
            <input
              id="name"
              name="name"
              required
              className="input"
              placeholder="e.g. Tower B - Phase 2"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="client" className="label">Client</label>
              <input id="client" name="client" className="input" placeholder="Client / Owner" />
            </div>
            <div>
              <label htmlFor="contractor" className="label">Contractor</label>
              <input
                id="contractor"
                name="contractor"
                className="input"
                placeholder="Main contractor"
              />
            </div>
          </div>

          <div>
            <label htmlFor="location" className="label">Location / Site</label>
            <input id="location" name="location" className="input" placeholder="Project site address" />
          </div>

          <div>
            <label htmlFor="status" className="label">Status</label>
            <select id="status" name="status" className="input">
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
              <input id="start_date" name="start_date" type="date" className="input" />
            </div>
            <div>
              <label htmlFor="projected_end" className="label">Projected Completion</label>
              <input id="projected_end" name="projected_end" type="date" className="input" />
            </div>
          </div>

          <div>
            <label htmlFor="actual_completion" className="label">
              Actual Completion
              <span className="text-gray-400 font-normal ml-1">(leave blank if ongoing)</span>
            </label>
            <input id="actual_completion" name="actual_completion" type="date" className="input" />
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
                className="input"
                placeholder="e.g. 5000000"
              />
            </div>
            <div>
              <label htmlFor="budget_used" className="label">
                Budget Used (₱)
                <span className="text-gray-400 font-normal ml-1">(optional)</span>
              </label>
              <input
                id="budget_used"
                name="budget_used"
                type="number"
                min="0"
                step="1000"
                className="input"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* -- Default Phases toggle -- */}
        <div className="card p-6">
          <button
            type="button"
            onClick={() => setUseDefaultPhases((v) => !v)}
            className="flex items-start gap-3 w-full text-left"
          >
            {useDefaultPhases ? (
              <CheckSquare className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
            ) : (
              <Square className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
            )}
            <div>
              <p className="font-semibold text-gray-900 text-sm">
                Initialize with standard construction phases
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                Automatically creates the 5 standard phases with pre-seeded tasks - ready to track immediately.
              </p>
            </div>
          </button>

          {useDefaultPhases && (
            <div className="mt-4 border border-blue-100 rounded-xl bg-blue-50 p-4 space-y-2">
              <p className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5" />
                Phases that will be created:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {DEFAULT_PHASES.map((p) => (
                  <div key={p.name} className="rounded-lg bg-white border border-blue-100 p-2.5 text-center">
                    <p className="text-xs font-semibold text-gray-800 mb-0.5">{p.name}</p>
                    <p className="text-blue-600 font-bold text-sm">{p.weight}%</p>
                    <p className="text-gray-400 text-xs">{p.tasks.length} tasks</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading
              ? useDefaultPhases
                ? 'Creating project & phases…'
                : 'Creating…'
              : 'Create Project'}
          </button>
          <Link href="/projects" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
