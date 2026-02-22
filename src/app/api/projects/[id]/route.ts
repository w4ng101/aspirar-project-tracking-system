import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { requireAdmin, getRequestRole } from '@/lib/api-auth';
import { canEditProjects, canEditTaskProgress, canEditBudget, canEditSchedule } from '@/lib/roles';

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('projects')
    .select('*, phases(*, tasks(*))')
    .eq('id', id)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const role = getRequestRole(req);
  const supabase = createServiceClient();
  const body = await req.json();

  // Enforce field-level access per role
  if (!canEditProjects(role)) {
    // Site Engineer: progress/status only
    if (canEditTaskProgress(role)) {
      const allowedKeys = ['status'];
      const forbidden = Object.keys(body).filter((k) => !allowedKeys.includes(k));
      if (forbidden.length > 0) {
        return NextResponse.json(
          { error: 'Forbidden: you can only update project status' },
          { status: 403 },
        );
      }
    } else if (canEditBudget(role)) {
      // Cost Engineer: budget fields only
      const allowedKeys = ['budget', 'actual_cost', 'projected_cost'];
      const forbidden = Object.keys(body).filter((k) => !allowedKeys.includes(k));
      if (forbidden.length > 0) {
        return NextResponse.json(
          { error: 'Forbidden: you can only update budget fields' },
          { status: 403 },
        );
      }
    } else if (canEditSchedule(role)) {
      // Planner: schedule fields only
      const allowedKeys = ['start_date', 'end_date', 'projected_end_date'];
      const forbidden = Object.keys(body).filter((k) => !allowedKeys.includes(k));
      if (forbidden.length > 0) {
        return NextResponse.json(
          { error: 'Forbidden: you can only update schedule fields' },
          { status: 403 },
        );
      }
    } else {
      return NextResponse.json({ error: 'Forbidden: insufficient permissions' }, { status: 403 });
    }
  }

  const { data, error } = await supabase
    .from('projects')
    .update(body)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const denied = requireAdmin(_req);
  if (denied) return denied;

  const { id } = await params;
  const supabase = createServiceClient();

  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
