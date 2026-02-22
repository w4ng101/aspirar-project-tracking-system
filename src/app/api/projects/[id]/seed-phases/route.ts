import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { DEFAULT_PHASES } from '@/types';

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/projects/:id/seed-phases
 * Seeds the 5 standard construction phases with their default tasks.
 */
export async function POST(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const supabase = createServiceClient();

  for (const phase of DEFAULT_PHASES) {
    // Insert phase
    const { data: newPhase, error: phaseErr } = await supabase
      .from('phases')
      .insert({
        project_id: id,
        name: phase.name,
        weight: phase.weight,
        sort_order: phase.sort_order,
        progress: 0,
      })
      .select('id')
      .single();

    if (phaseErr || !newPhase) {
      return NextResponse.json({ error: phaseErr?.message ?? 'Phase insert failed' }, { status: 400 });
    }

    // Insert tasks for this phase
    const taskRows = phase.tasks.map((t) => ({
      phase_id: newPhase.id,
      name: t.name,
      weight: t.weight,
      progress: 0,
      status: 'not_started',
    }));

    const { error: taskErr } = await supabase.from('tasks').insert(taskRows);
    if (taskErr) {
      return NextResponse.json({ error: taskErr.message }, { status: 400 });
    }
  }

  return NextResponse.json({ success: true }, { status: 201 });
}
