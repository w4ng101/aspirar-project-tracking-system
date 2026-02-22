import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

export async function GET(req: NextRequest) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(req.url);
  const project_id = searchParams.get('project_id');

  let q = supabase
    .from('purchase_requests')
    .select('*, purchase_request_items(*)')
    .order('created_at', { ascending: false });
  if (project_id) q = q.eq('project_id', project_id);

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = createServiceClient();
  const body = await req.json();
  const { items, ...pr } = body;

  const { data: prData, error: prErr } = await supabase
    .from('purchase_requests')
    .insert(pr)
    .select()
    .single();
  if (prErr) return NextResponse.json({ error: prErr.message }, { status: 400 });

  if (items?.length) {
    const itemRows = items.map((i: Record<string, unknown>) => ({ ...i, pr_id: prData.id }));
    await supabase.from('purchase_request_items').insert(itemRows);
  }

  const { data } = await supabase
    .from('purchase_requests')
    .select('*, purchase_request_items(*)')
    .eq('id', prData.id)
    .single();
  return NextResponse.json(data);
}
