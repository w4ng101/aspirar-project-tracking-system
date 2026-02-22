import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const supabase = createServiceClient();
  const body = await req.json();

  // Auto-set paid_at and status when fully paid
  if (body.amount_paid !== undefined) {
    const { data: existing } = await supabase
      .from('accounts_payable')
      .select('amount_due')
      .eq('id', id)
      .single();
    if (existing) {
      if (body.amount_paid >= existing.amount_due) {
        body.status = 'paid';
        body.paid_at = new Date().toISOString();
      } else if (body.amount_paid > 0) {
        body.status = 'partial';
      }
    }
  }

  const { data, error } = await supabase
    .from('accounts_payable')
    .update(body)
    .eq('id', id)
    .select('*, suppliers(name), purchase_orders(po_number)')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}
