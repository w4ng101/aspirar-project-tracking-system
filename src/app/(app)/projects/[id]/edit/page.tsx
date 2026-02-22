import { notFound, redirect } from 'next/navigation';
import { createServiceClient } from '@/lib/supabase-server';
import { getSession } from '@/lib/session';
import { canEditProjects } from '@/lib/roles';
import type { Project } from '@/types';
import { EditProjectForm } from '@/components/projects/EditProjectForm';

async function getProject(id: string): Promise<Project | null> {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase.from('projects').select('*').eq('id', id).single();
    return data;
  } catch {
    return null;
  }
}

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!canEditProjects(session?.role)) redirect('/dashboard');

  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();
  return <EditProjectForm project={project} />;
}
