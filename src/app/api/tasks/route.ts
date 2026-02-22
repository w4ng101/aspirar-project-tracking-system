import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { requireSuperAdmin } from '@/lib/api-auth';

export async function POST(req: NextRequest) {
  const denied = requireSuperAdmin(req);
  if (denied) return denied;

  const supabase = createServiceClient();
  const body = await req.json();

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      phase_id:     body.phase_id,
      name:         body.name,
      weight:       body.weight ?? 1,
      progress:     0,
      status:       body.status ?? 'not_started',
      assigned_to:  body.assigned_to ?? null,
      notes:        body.notes ?? null,
      budget:       body.budget ? parseFloat(body.budget) : null,
      planned_start: body.planned_start ?? null,
      planned_end:   body.planned_end ?? null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // After adding a task, recalculate phase + project progress
  const { recalculateFromPhase } = await import('@/lib/recalculate');
  await recalculateFromPhase(body.phase_id);

  return NextResponse.json(data, { status: 201 });
}
