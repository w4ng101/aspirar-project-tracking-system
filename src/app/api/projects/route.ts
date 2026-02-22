import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';
import { requireSuperAdmin } from '@/lib/api-auth';

export async function GET() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const denied = requireSuperAdmin(req);
  if (denied) return denied;

  const supabase = createServiceClient();
  const body = await req.json();

  if (!body.name?.trim()) {
    return NextResponse.json({ error: 'Project name is required' }, { status: 400 });
  }

  // Build insert payload - include optional columns only if values provided
  const payload: Record<string, unknown> = {
    name: body.name.trim(),
    status: body.status ?? 'planning',
    overall_progress: 0,
  };

  if (body.client)            payload.client            = body.client;
  if (body.location)          payload.location          = body.location;
  if (body.contractor)        payload.contractor        = body.contractor;
  if (body.start_date)        payload.start_date        = body.start_date;
  if (body.projected_end)     payload.projected_end     = body.projected_end;
  if (body.actual_completion) payload.actual_completion = body.actual_completion;
  if (body.budget     !== undefined && body.budget     !== null && body.budget     !== '') payload.budget      = parseFloat(body.budget);
  if (body.budget_used !== undefined && body.budget_used !== null && body.budget_used !== '') payload.budget_used = parseFloat(body.budget_used);

  const { data, error } = await supabase
    .from('projects')
    .insert(payload)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}
