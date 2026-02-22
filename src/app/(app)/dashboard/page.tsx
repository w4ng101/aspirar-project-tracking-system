import Link from 'next/link';
import { createServiceClient } from '@/lib/supabase-server';
import { getSession } from '@/lib/session';
import { canEditProjects } from '@/lib/roles';

export const revalidate = 30;

import { progressColor, computePlannedPct, computeEVM, evmIndicatorColor } from '@/lib/progress';
import type { Project, Phase } from '@/types';
import { Plus, TrendingUp, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import SetupBanner from '@/components/SetupBanner';

function isSupabaseConfigured() {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

async function getProjects(): Promise<(Project & { phases: Phase[] })[]> {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('projects')
      .select('*, phases(*)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as (Project & { phases: Phase[] })[];
  } catch {
    return [];
  }
}

function KpiCard({
  label,
  value,
  icon: Icon,
  iconBg,
  iconColor,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center gap-4 shadow-sm">
      <div className={`rounded-xl p-3 shrink-0 ${iconBg}`}>
        <Icon className={`h-5 w-5 ${iconColor}`} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-sm text-gray-400 mt-1">{label}</p>
      </div>
    </div>
  );
}

function statusBadge(status: string) {
  const cls: Record<string, string> = {
    active:    'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    on_hold:   'bg-yellow-100 text-yellow-700',
    planning:  'bg-gray-100 text-gray-600',
  };
  const text: Record<string, string> = {
    active: 'Active', completed: 'Done', on_hold: 'On Hold', planning: 'Planning',
  };
  return {
    cls:  cls[status]  ?? 'bg-gray-100 text-gray-600',
    text: text[status] ?? status,
  };
}

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <SetupBanner />
      </div>
    );
  }

  const [projects, session] = await Promise.all([getProjects(), getSession()]);
  const isSuperAdmin = canEditProjects(session?.role);

  const stats = {
    total:     projects.length,
    active:    projects.filter((p) => p.status === 'active').length,
    completed: projects.filter((p) => p.status === 'completed').length,
    onHold:    projects.filter((p) => p.status === 'on_hold').length,
  };

  const sorted = [...projects].sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (b.status === 'active' && a.status !== 'active') return 1;
    return b.overall_progress - a.overall_progress;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        {isSuperAdmin && (
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" /> + New Project
          </Link>
        )}
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Total"   value={stats.total}     icon={TrendingUp}   iconBg="bg-blue-100"   iconColor="text-blue-600"   />
        <KpiCard label="Active"  value={stats.active}    icon={Clock}        iconBg="bg-purple-100" iconColor="text-purple-600" />
        <KpiCard label="Done"    value={stats.completed} icon={CheckCircle}  iconBg="bg-green-100"  iconColor="text-green-600"  />
        <KpiCard label="On Hold" value={stats.onHold}    icon={AlertCircle}  iconBg="bg-yellow-100" iconColor="text-yellow-600" />
      </div>

      {/* All Projects */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">All Projects</h2>
        </div>

        {projects.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-400 text-sm">No projects yet.</p>
            <Link
              href="/projects/new"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 transition-colors"
            >
              <Plus className="h-4 w-4" /> Create your first project
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sorted.map((project) => {
              const badge = statusBadge(project.status);
              const pct   = Math.round(project.overall_progress);
              const bac   = project.budget ?? 0;
              const ac    = project.budget_used ?? 0;
              const plannedPct = computePlannedPct(project.start_date, project.projected_end);
              const evm = bac > 0 ? computeEVM(bac, ac, project.overall_progress, plannedPct) : null;
              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50/60 transition-colors"
                >
                  {/* Name + client */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm leading-tight truncate">
                      {project.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">
                      {project.client ?? project.location ?? ''}
                    </p>
                  </div>

                  {/* Status badge */}
                  <span className={`shrink-0 text-xs font-medium px-3 py-1 rounded-full ${badge.cls}`}>
                    {badge.text}
                  </span>

                  {/* EVM badges */}
                  {evm && (evm.spi != null || evm.cpi != null) && (
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                      {evm.spi != null && (
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${evm.spi >= 1 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : evm.spi >= 0.9 ? 'bg-yellow-50 border-yellow-200 text-yellow-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                          SPI {evm.spi.toFixed(2)}
                        </span>
                      )}
                      {evm.cpi != null && (
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${evm.cpi >= 1 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : evm.cpi >= 0.9 ? 'bg-yellow-50 border-yellow-200 text-yellow-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                          CPI {evm.cpi.toFixed(2)}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Progress */}
                  <div className="shrink-0 w-40">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-400">Progress</span>
                      <span className="text-xs font-bold text-gray-700">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${progressColor(pct)}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

