import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

export async function POST() {
  try {
    const supabase = createServiceClient();

    // Step 1: Drop old constraint
    const { error: e1 } = await supabase.rpc('run_sql', {
      sql: `ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;`,
    });

    // Step 2: Add updated constraint
    const { error: e2 } = await supabase.rpc('run_sql', {
      sql: `ALTER TABLE public.users ADD CONSTRAINT users_role_check CHECK (role IN ('admin','project_manager','planner','cost_engineer','qa_qc','site_engineer','client','accounting'));`,
    });

    // Step 3: Insert accounting user
    const { error: e3 } = await supabase.rpc('run_sql', {
      sql: `INSERT INTO public.users (username, password_hash, role) VALUES ('accounting','$2b$10$6AQfmGenyvz9Hwli7wVib.9G2737ny6iq7FN/1Yuq5BmiLKDV6Ba.','accounting') ON CONFLICT (username) DO NOTHING;`,
    });

    return NextResponse.json({ e1: e1?.message, e2: e2?.message, e3: e3?.message });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
