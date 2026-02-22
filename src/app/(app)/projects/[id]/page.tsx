import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServiceClient } from '@/lib/supabase-server';
import { getSession } from '@/lib/session';
import { canEditProjects } from '@/lib/roles';

export const revalidate = 0;
import { calculateProjectProgress, progressColor, statusColor, phaseDelayStatus } from '@/lib/progress';
import type { Project, Phase, ProgressSnapshot } from '@/types';
import { ArrowLeft, Edit2, TrendingUp, FileText, ShoppingCart, Landmark } from 'lucide-react';
import PhaseSection from '@/components/projects/PhaseSection';
import SetupBanner from '@/components/SetupBanner';
import BudgetCard from '@/components/projects/BudgetCard';
import ForecastCard from '@/components/projects/ForecastCard';
import GanttChart from '@/components/projects/GanttChart';
import DelayBadge from '@/components/projects/DelayBadge';

function isSupabaseConfigured() {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

async function getProject(id: string): Promise<Project | null> {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase.from('projects').select('*').eq('id', id).single();
    return data;
  } catch {
    return null;
  }
}

async function getPhasesWithTasks(projectId: string): Promise<Phase[]> {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from('phases')
      .select('*, tasks(*)')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

async function getSnapshots(projectId: string): Promise<ProgressSnapshot[]> {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from('progress_snapshots')
      .select('*')
      .eq('project_id', projectId)
      .order('snapshot_date', { ascending: true })
      .limit(90);
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Project Detail</h1>
        <SetupBanner />
      </div>
    );
  }

  const [project, phases, snapshots, session] = await Promise.all([
    getProject(id),
    getPhasesWithTasks(id),
    getSnapshots(id),
    getSession(),
  ]);

  if (!project) notFound();

  const isSuperAdmin = canEditProjects(session?.role);
  const overallProgress = calculateProjectProgress(phases);

  return (
    <div className="space-y-6">
      {/* ------ Breadcrumb / header --------------------------------------------------------------------------------------------------------------------------------------------- */}
      <div className="flex items-start gap-3">
        <Link href="/projects" className="btn-secondary !px-2 mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            <span className={`badge ${statusColor(project.status)}`}>
              {project.status.replace('_', ' ')}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            {[project.client, project.contractor, project.location].filter(Boolean).join(' Â· ') || 'No details'}
          </p>
        </div>
        {isSuperAdmin && (
          <Link href={`/projects/${project.id}/edit`} className="btn-secondary text-xs shrink-0 hidden sm:flex items-center gap-1">
            <Edit2 className="h-3.5 w-3.5" /> Edit
          </Link>
        )}
        <Link href={`/projects/${project.id}/reports`} className="btn-secondary text-xs shrink-0 hidden sm:flex items-center gap-1 text-indigo-600 border-indigo-200 hover:bg-indigo-50">
          <TrendingUp className="h-3.5 w-3.5" /> Reports
        </Link>
      </div>

      {/* -- Nav tabs -- */}
      <div className="flex gap-1 border-b border-gray-200">
        <span className="px-4 py-2 text-sm font-semibold text-blue-700 border-b-2 border-blue-600 -mb-px flex items-center gap-1.5">
          Overview
        </span>
        <Link
          href={`/projects/${project.id}/reports`}
          className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t-lg transition-colors flex items-center gap-1.5"
        >
          <TrendingUp className="h-4 w-4" /> Reports &amp; Progress
        </Link>
        <Link
          href={`/projects/${project.id}/reports`}
          className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t-lg transition-colors flex items-center gap-1.5"
        >
          <FileText className="h-4 w-4" /> Field Log
        </Link>
        <Link
          href={`/projects/${project.id}/purchasing`}
          className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t-lg transition-colors flex items-center gap-1.5"
        >
          <ShoppingCart className="h-4 w-4" /> Purchasing
        </Link>
        <Link
          href={`/projects/${project.id}/collection`}
          className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t-lg transition-colors flex items-center gap-1.5"
        >
          <Landmark className="h-4 w-4" /> Collection
        </Link>
      </div>

      {/* ------ Project metadata ------------------------------------------------------------------------------------------------------------------------------------------------------ */}
      <div className="card p-5 grid grid-cols-2 gap-y-5 gap-x-6 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Client',            value: project.client ?? '-' },
          { label: 'Contractor',        value: project.contractor ?? '-' },
          { label: 'Start Date',        value: project.start_date ? new Date(project.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-' },
          { label: 'Projected End',     value: project.projected_end ? new Date(project.projected_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-' },
          { label: 'Actual Completion', value: project.actual_completion ? new Date(project.actual_completion).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Ongoing' },
          { label: 'Overall Progress',  value: `${Math.round(overallProgress)}%` },
        ].map(({ label, value }) => (
          <div key={label}>
            <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
            <p className={`mt-1 font-semibold text-sm ${label === 'Overall Progress' ? 'text-xl font-bold text-gray-900' : 'text-gray-800'}`}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* ------ Overall progress bar --------------------------------------------------------------------------------------------------------------------------------------------- */}
      <div className="card p-5">
        <div className="flex justify-between text-sm mb-2 font-medium text-gray-700">
          <span>Overall Project Completion</span>
          <span>{Math.round(overallProgress)}%</span>
        </div>
        <div className="h-4 rounded-full bg-gray-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${progressColor(overallProgress)}`}
            style={{ width: `${overallProgress}%` }}
          />
        </div>

        {/* Phase mini-bars */}
        {phases.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {phases.map((ph) => {
              const delay = phaseDelayStatus(ph.progress, ph.planned_start, ph.planned_end);
              return (
                <div key={ph.id} className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-xs font-semibold text-gray-700 truncate">{ph.name}</p>
                    <DelayBadge status={delay} size="sm" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${progressColor(ph.progress)}`}
                        style={{ width: `${ph.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-gray-700 shrink-0">{Math.round(ph.progress)}%</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Weight: {ph.weight}%</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ------ Budget + Forecast row ------------------------------------------------------------------------------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BudgetCard project={project} phases={phases} />
        <ForecastCard project={project} snapshots={snapshots} />
      </div>

      {/* ------ Gantt Chart --------------------------------------------------------------------------------------------------------------------------------------------------------------------- */}
      <GanttChart
        phases={phases}
        projectStart={project.start_date}
        projectEnd={project.projected_end}
      />

      {/* ------ Phases & Tasks ------------------------------------------------------------------------------------------------------------------------------------------------------------ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Phases & Tasks</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Click a task row to edit progress and status inline
            </p>
          </div>
          <PhaseSection projectId={project.id} phases={phases} showAddForm={isSuperAdmin} role={session?.role ?? 'user'} />
        </div>

        {phases.length === 0 ? (
          <div className="card py-12 text-center">
            <p className="text-gray-400 text-sm">No phases yet - add one above to get started.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {phases.map((phase) => (
              <PhaseSection key={phase.id} projectId={project.id} phases={phases} phase={phase} role={session?.role ?? 'user'} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


