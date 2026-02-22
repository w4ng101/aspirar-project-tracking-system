import { createServiceClient } from '@/lib/supabase-server';
import { calculatePhaseProgress, calculateProjectProgress } from '@/lib/progress';
import type { Task, Phase } from '@/types';

/**
 * Recalculate phase progress from its tasks, then update project overall_progress.
 */
export async function recalculateFromPhase(phaseId: string) {
  const supabase = createServiceClient();

  // 1) Get the phase + its project id
  const { data: phase } = await supabase
    .from('phases')
    .select('project_id')
    .eq('id', phaseId)
    .single();

  if (!phase) return;

  // 2) Recalculate phase progress from tasks
  const { data: tasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('phase_id', phaseId);

  const phaseProgress = calculatePhaseProgress((tasks ?? []) as Task[]);

  await supabase
    .from('phases')
    .update({ progress: phaseProgress })
    .eq('id', phaseId);

  // 3) Recalculate project overall progress from all phases
  const { data: allPhases } = await supabase
    .from('phases')
    .select('*, tasks(*)')
    .eq('project_id', phase.project_id);

  const projectProgress = calculateProjectProgress((allPhases ?? []) as Phase[]);

  await supabase
    .from('projects')
    .update({ overall_progress: projectProgress })
    .eq('id', phase.project_id);
}

/**
 * Recalculate only the project overall_progress from its phases.
 */
export async function recalculateProject(projectId: string) {
  const supabase = createServiceClient();

  const { data: phases } = await supabase
    .from('phases')
    .select('*, tasks(*)')
    .eq('project_id', projectId);

  const overall = calculateProjectProgress((phases ?? []) as Phase[]);

  await supabase
    .from('projects')
    .update({ overall_progress: overall })
    .eq('id', projectId);
}
