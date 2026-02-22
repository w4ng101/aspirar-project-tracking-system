import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

export async function GET(req: NextRequest) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(req.url);
  const project_id = searchParams.get('project_id');

  let q = supabase
    .from('purchase_orders')
    .select('*, suppliers(*), purchase_order_items(*)')
    .order('created_at', { ascending: false });
  if (project_id) q = q.eq('project_id', project_id);

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = createServiceClient();
  const body = await req.json();
  const { items, ...po } = body;

  const { data: poData, error: poErr } = await supabase
    .from('purchase_orders')
    .insert(po)
    .select()
    .single();
  if (poErr) return NextResponse.json({ error: poErr.message }, { status: 400 });

  if (items?.length) {
    const itemRows = items.map((i: Record<string, unknown>) => ({ ...i, po_id: poData.id }));
    await supabase.from('purchase_order_items').insert(itemRows);
  }

  // Auto-create AP record
  const totalAmt = (items ?? []).reduce(
    (s: number, i: { quantity: number; unit_price: number }) => s + (i.quantity ?? 0) * (i.unit_price ?? 0),
    0
  );
  if (totalAmt > 0) {
    const dueDate = po.issue_date
      ? new Date(new Date(po.issue_date).getTime() + (po.payment_terms ?? 30) * 86400000)
          .toISOString()
          .split('T')[0]
      : null;
    await supabase.from('accounts_payable').insert({
      po_id: poData.id,
      project_id: po.project_id,
      supplier_id: po.supplier_id ?? null,
      amount_due: totalAmt,
      amount_paid: 0,
      due_date: dueDate,
    });
  }

  const { data } = await supabase
    .from('purchase_orders')
    .select('*, suppliers(*), purchase_order_items(*)')
    .eq('id', poData.id)
    .single();
  return NextResponse.json(data);
}
