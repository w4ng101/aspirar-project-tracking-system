import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { recalculateFromPhase, recalculateProject } from '@/lib/recalculate';
import { requireSuperAdmin } from '@/lib/api-auth';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const denied = requireSuperAdmin(req);
  if (denied) return denied;

  const { id } = await params;
  const supabase = createServiceClient();
  const body = await req.json();

  const { data, error } = await supabase
    .from('phases')
    .update(body)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Recalculate phase progress from tasks and then project progress
  await recalculateFromPhase(id);

  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const denied = requireSuperAdmin(_req);
  if (denied) return denied;

  const { id } = await params;
  const supabase = createServiceClient();

  // Get project_id before deleting
  const { data: phase } = await supabase
    .from('phases')
    .select('project_id')
    .eq('id', id)
    .single();

  const { error } = await supabase.from('phases').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  if (phase) await recalculateProject(phase.project_id);

  return NextResponse.json({ success: true });
}
