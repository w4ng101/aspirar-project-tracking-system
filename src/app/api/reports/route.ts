import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get('project_id');
  if (!projectId) return NextResponse.json({ error: 'project_id is required' }, { status: 400 });

  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('daily_reports')
      .select('*')
      .eq('project_id', projectId)
      .order('report_date', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data ?? []);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = createServiceClient();
    const body = await req.json();

    if (!body.project_id) return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
    if (!body.report_date) return NextResponse.json({ error: 'report_date is required' }, { status: 400 });

    const payload: Record<string, unknown> = {
      project_id: body.project_id,
      report_date: body.report_date,
    };
    if (body.weather)           payload.weather    = body.weather;
    if (body.manpower != null)  payload.manpower   = Number(body.manpower);
    if (body.issues)            payload.issues     = body.issues;
    if (body.activities)        payload.activities = body.activities;

    const { data, error } = await supabase
      .from('daily_reports')
      .insert(payload)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
