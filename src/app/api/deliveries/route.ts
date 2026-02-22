import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

export async function GET(req: NextRequest) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(req.url);
  const project_id = searchParams.get('project_id');

  let q = supabase
    .from('deliveries')
    .select('*, purchase_orders(po_number, suppliers(name)), delivery_items(*)')
    .order('delivery_date', { ascending: false });
  if (project_id) q = q.eq('project_id', project_id);

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = createServiceClient();
  const body = await req.json();
  const { items, ...delivery } = body;

  const { data: delData, error: delErr } = await supabase
    .from('deliveries')
    .insert(delivery)
    .select()
    .single();
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 400 });

  if (items?.length) {
    const itemRows = items.map((i: Record<string, unknown>) => ({ ...i, delivery_id: delData.id }));
    await supabase.from('delivery_items').insert(itemRows);

    // Update delivered_qty on PO items
    for (const item of items as { poi_id?: string; quantity_received?: number }[]) {
      if (item.poi_id && item.quantity_received) {
        await supabase.rpc('increment_delivered_qty', {
          p_poi_id: item.poi_id,
          p_qty: item.quantity_received,
        }).catch(() => null); // ignore if function not available
      }
    }
  }

  const { data } = await supabase
    .from('deliveries')
    .select('*, purchase_orders(po_number, suppliers(name)), delivery_items(*)')
    .eq('id', delData.id)
    .single();
  return NextResponse.json(data);
}
