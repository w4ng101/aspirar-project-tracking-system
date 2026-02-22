'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus, Search, Trash2, Edit2, Eye, Check, X,
  LayoutGrid, List, TrendingUp, AlertTriangle,
} from 'lucide-react';
import type { Project } from '@/types';
import { progressColor, statusColor, formatCurrency } from '@/lib/progress';
import { canEditProjects, canDeleteProjects } from '@/lib/roles';

const ALL_STATUSES = ['all', 'planning', 'active', 'on_hold', 'completed', 'cancelled'] as const;

export default function ProjectsClient({ role = 'user' }: { role?: string }) {
  const isSuperAdmin = canEditProjects(role);
  const canDelete = canDeleteProjects(role);
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/projects')
      .then((r) => r.ok ? r.json() : r.json().then((j: { error?: string }) => Promise.reject(j.error ?? 'Failed to load')))
      .then((data: Project[]) => setProjects(data))
      .catch((err: unknown) => setFetchError(String(err)))
      .finally(() => setFetching(false));
  }, []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filtered = projects.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.client ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.location ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.contractor ?? '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  async function confirmDelete(id: string) {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error ?? 'Failed to delete project');
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setDeleteId(null);
      router.refresh();
    } catch (err) {
      setDeleteError((err as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  const statusCounts = ALL_STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = s === 'all' ? projects.length : projects.filter((p) => p.status === s).length;
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      {/* -- Page header -- */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {fetching ? 'Loading…' : `${filtered.length} of ${projects.length} project${projects.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        {isSuperAdmin && (
          <Link href="/projects/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            New Project
          </Link>
        )}
      </div>

      {/* -- Fetch error -- */}
      {fetchError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" /> Could not load projects: {fetchError}
        </div>
      )}

      {/* -- Loading skeleton -- */}
      {fetching && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="h-5 w-40 rounded bg-gray-200" />
                <div className="h-5 w-16 rounded-full bg-gray-100" />
              </div>
              <div className="space-y-1.5">
                <div className="h-4 w-32 rounded bg-gray-100" />
                <div className="h-3 w-24 rounded bg-gray-100" />
              </div>
              <div className="space-y-1.5">
                <div className="h-2.5 w-full rounded-full bg-gray-100" />
              </div>
              <div className="flex gap-2 pt-3 border-t border-gray-100">
                <div className="h-8 flex-1 rounded-lg bg-gray-100" />
                <div className="h-8 flex-1 rounded-lg bg-gray-100" />
                <div className="h-8 flex-1 rounded-lg bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* -- Delete error -- */}
      {!fetching && deleteError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {deleteError}
          <button onClick={() => setDeleteError(null)} className="ml-auto text-xs font-medium text-red-600 hover:text-red-800">Cancel</button>
        </div>
      )}

      {/* -- Filters + grid (only after data loads) -- */}
      {!fetching && (
      <>
      {/* -- Filters row -- */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="search"
            placeholder="Search by name, client, location…"
            className="input pl-9 py-2 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* View toggle */}
        <div className="flex rounded-lg border border-gray-200 overflow-hidden">
          <button
            onClick={() => setView('grid')}
            className={`px-3 py-2 text-sm ${view === 'grid' ? 'bg-gray-900 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setView('table')}
            className={`px-3 py-2 text-sm ${view === 'table' ? 'bg-gray-900 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* -- Status filter pills -- */}
      <div className="flex flex-wrap gap-2">
        {ALL_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-all
              ${statusFilter === s
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
            }`}
          >
            {s === 'all' ? 'All' : s.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            <span className={`ml-1.5 px-1 rounded text-xs ${statusFilter === s ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
              {statusCounts[s]}
            </span>
          </button>
        ))}
      </div>

      {/* -- Grid view -- */}
      {view === 'grid' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <div key={project.id} className="card p-5 hover:shadow-md transition-shadow flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <h2 className="font-semibold text-gray-900 truncate flex-1">{project.name}</h2>
                <span className={`badge ml-2 flex-shrink-0 ${statusColor(project.status)}`}>
                  {project.status.replace('_', ' ')}
                </span>
              </div>

              <p className="text-sm text-gray-500 mb-0.5">{project.client ?? '-'}</p>
              <p className="text-xs text-gray-400 mb-4">{project.location ?? '-'}</p>

              {project.budget != null && (
                <p className="text-xs text-gray-500 mb-3">
                  Budget: <span className="font-semibold text-gray-700">{formatCurrency(project.budget)}</span>
                  {project.budget_used != null && (
                    <> · Used: <span className={`font-semibold ${project.budget_used / project.budget > 0.9 ? 'text-red-600' : 'text-gray-700'}`}>{formatCurrency(project.budget_used)}</span></>
                  )}
                </p>
              )}

              <div className="mt-auto">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Progress</span>
                  <span className="font-medium">{project.overall_progress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${progressColor(project.overall_progress)}`}
                    style={{ width: `${project.overall_progress}%` }}
                  />
                </div>
              </div>

              {project.projected_end && (
                <p className="text-xs text-gray-400 mt-2">
                  Due: {new Date(project.projected_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                <Link href={`/projects/${project.id}`} className="btn-secondary text-xs flex-1 justify-center">
                  <Eye className="h-3.5 w-3.5" /> View
                </Link>
                {isSuperAdmin && (
                  <Link href={`/projects/${project.id}/edit`} className="btn-secondary text-xs flex-1 justify-center">
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </Link>
                )}
                <Link href={`/projects/${project.id}/reports`} className="btn-secondary text-xs flex-1 justify-center">
                  <TrendingUp className="h-3.5 w-3.5" /> Reports
                </Link>
                {canDelete && (deleteId === project.id ? (
                  <div className="flex gap-1">
                    <button onClick={() => confirmDelete(project.id)} disabled={deleting} className="p-1.5 rounded bg-red-100 text-red-700 hover:bg-red-200">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setDeleteId(null)} className="p-1.5 rounded bg-gray-100 text-gray-500 hover:bg-gray-200">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setDeleteId(project.id)} className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-3 card py-16 text-center">
              <p className="text-gray-400 text-sm">
                {search || statusFilter !== 'all' ? 'No projects match your filter.' : 'No projects found.'}
              </p>
              {isSuperAdmin && (
                <Link href="/projects/new" className="btn-primary mt-4 inline-flex">
                  <Plus className="h-4 w-4" /> Create your first project
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* -- Table view -- */}
      {view === 'table' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                <th className="px-4 py-3 text-left font-semibold">Project</th>
                <th className="px-4 py-3 text-left font-semibold hidden sm:table-cell">Client</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Progress</th>
                <th className="px-4 py-3 text-right font-semibold hidden md:table-cell">Budget</th>
                <th className="px-4 py-3 text-left font-semibold hidden lg:table-cell">Due Date</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((project) => (
                <tr key={project.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-900">{project.name}</p>
                    <p className="text-xs text-gray-400">{project.location ?? '-'}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">{project.client ?? '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${statusColor(project.status)}`}>
                      {project.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 min-w-[140px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${progressColor(project.overall_progress)}`}
                          style={{ width: `${project.overall_progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-700 w-8 text-right">{project.overall_progress}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right hidden md:table-cell text-gray-600">
                    {project.budget != null ? formatCurrency(project.budget) : '-'}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-gray-500">
                    {project.projected_end
                      ? new Date(project.projected_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                      : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <Link href={`/projects/${project.id}`} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="View">
                        <Eye className="h-4 w-4" />
                      </Link>
                      {isSuperAdmin && (
                        <Link href={`/projects/${project.id}/edit`} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Edit">
                          <Edit2 className="h-4 w-4" />
                        </Link>
                      )}
                      <Link href={`/projects/${project.id}/reports`} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors" title="Reports">
                        <TrendingUp className="h-4 w-4" />
                      </Link>
                      {canDelete && (deleteId === project.id ? (
                        <>
                          <button onClick={() => confirmDelete(project.id)} disabled={deleting} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
                            <Check className="h-4 w-4" />
                          </button>
                          <button onClick={() => setDeleteId(null)} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded">
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <button onClick={() => setDeleteId(project.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-400">
                    {search || statusFilter !== 'all' ? 'No projects match your filter.' : 'No projects yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      </>
      )}
    </div>
  );
}
