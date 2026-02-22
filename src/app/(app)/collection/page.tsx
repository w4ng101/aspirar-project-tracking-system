'use client';

import { useState, useEffect } from 'react';
import { Landmark, ChevronDown } from 'lucide-react';
import CollectionPage from '@/components/collection/CollectionPage';
import type { Project } from '@/types';

export default function CollectionIndexPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/projects')
      .then(r => r.json())
      .then(data => {
        const list: Project[] = Array.isArray(data) ? data : [];
        setProjects(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const selected = projects.find(p => p.id === selectedId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Landmark className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Collection</h1>
            <p className="text-sm text-gray-500">Manage billings, invoices &amp; AR collections</p>
          </div>
        </div>

        {/* Project selector dropdown */}
        {!loading && projects.length > 0 && (
          <div className="relative">
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm">
              <div className="min-w-0">
                <p className="text-xs text-gray-400 font-medium">Project</p>
                <p className="text-sm font-semibold text-gray-900 truncate max-w-[220px]">{selected?.name ?? '—'}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
            </div>
            <select
              value={selectedId}
              onChange={e => setSelectedId(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div className="card py-12 text-center">
          <p className="text-sm text-gray-400">Loading projects…</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-sm text-gray-400">No projects found. Create a project first.</p>
        </div>
      ) : selectedId ? (
        <CollectionPage projectId={selectedId} />
      ) : null}
    </div>
  );
}
