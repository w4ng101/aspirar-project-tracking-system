import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServiceClient } from '@/lib/supabase-server';
import { getSession } from '@/lib/session';
import { canEditProjects } from '@/lib/roles';
import type { Project, Phase, ProgressSnapshot } from '@/types';
import { ArrowLeft, TrendingUp, FileText } from 'lucide-react';
import ActualVsProjection from '@/components/projects/ActualVsProjection';
import DailyReportsClient from '@/components/projects/DailyReportsClient';
import { statusColor } from '@/lib/progress';

export const revalidate = 30;

async function getProject(id: string): Promise<Project | null> {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase.from('projects').select('*').eq('id', id).single();
    return data;
  } catch {
    return null;
  }
}

async function getPhases(projectId: string): Promise<Phase[]> {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from('phases')
      .select('*, tasks(*)')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true });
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
      .limit(180);
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function ProjectReportsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const isSuperAdmin = canEditProjects(session?.role);

  const [project, phases, snapshots] = await Promise.all([
    getProject(id),
    getPhases(id),
    getSnapshots(id),
  ]);

  if (!project) notFound();

  return (
    <div className="space-y-6">
      {/* -- Header -- */}
      <div className="flex items-start gap-3">
        <Link href={`/projects/${id}`} className="btn-secondary !px-2 mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            <span className={`badge ${statusColor(project.status)}`}>
              {project.status.replace('_', ' ')}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">Progress Reports &amp; Field Log</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href={`/projects/${id}`} className="btn-secondary text-xs hidden sm:flex items-center gap-1">
            Overview
          </Link>
          {isSuperAdmin && (
            <Link href={`/projects/${id}/edit`} className="btn-secondary text-xs hidden sm:flex items-center gap-1">
              Edit
            </Link>
          )}
        </div>
      </div>

      {/* -- Nav tabs -- */}
      <div className="flex gap-1 border-b border-gray-200">
        <Link
          href={`/projects/${id}`}
          className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t-lg transition-colors"
        >
          Overview
        </Link>
        <span className="px-4 py-2 text-sm font-semibold text-blue-700 border-b-2 border-blue-600 -mb-px flex items-center gap-1.5">
          <TrendingUp className="h-4 w-4" /> Reports
        </span>
      </div>

      {/* -- Actual vs Projection -- */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Actual vs Planned Progress</h2>
        </div>
        <ActualVsProjection project={project} phases={phases} snapshots={snapshots} />
      </div>

      {/* -- Daily Reports -- */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-5 w-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Daily Field Reports</h2>
        </div>
        <DailyReportsClient projectId={id} role={session?.role ?? 'user'} />
      </div>
    </div>
  );
}
