import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { requireSuperAdmin } from '@/lib/api-auth';

export async function POST(req: NextRequest) {
  const denied = requireSuperAdmin(req);
  if (denied) return denied;

  const supabase = createServiceClient();
  const body = await req.json();

  const { data, error } = await supabase
    .from('phases')
    .insert({
      project_id: body.project_id,
      name: body.name,
      weight: body.weight ?? 1,
      sort_order: body.sort_order ?? 99,
      progress: 0,
      planned_start: body.planned_start ?? null,
      planned_end: body.planned_end ?? null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}
