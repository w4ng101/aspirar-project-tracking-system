import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

export async function GET(req: NextRequest) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(req.url);
  const project_id = searchParams.get('project_id');

  let q = supabase
    .from('payment_collections')
    .select('*, invoices(invoice_number)')
    .order('payment_date', { ascending: false });
  if (project_id) q = q.eq('project_id', project_id);

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = createServiceClient();
  const body = await req.json();
  const { data, error } = await supabase.from('payment_collections').insert(body).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Mark invoice as paid if linked
  if (body.invoice_id) {
    const { data: inv } = await supabase
      .from('invoices')
      .select('amount, amount_paid')
      .eq('id', body.invoice_id)
      .single();

    const { data: prevPayments } = await supabase
      .from('payment_collections')
      .select('amount_collected')
      .eq('invoice_id', body.invoice_id);

    const totalPaid = (prevPayments ?? []).reduce((s: number, p: { amount_collected: number }) => s + (p.amount_collected ?? 0), 0);
    if (inv) {
      const newStatus = totalPaid >= inv.amount ? 'paid' : totalPaid > 0 ? 'partial' : 'issued';
      await supabase.from('invoices').update({ status: newStatus, amount_paid: totalPaid }).eq('id', body.invoice_id);
    }
  }

  return NextResponse.json(data);
}
