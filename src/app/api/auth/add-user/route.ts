import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createServiceClient } from '@/lib/supabase-server';

/**
 * POST /api/auth/add-user
 * Inserts a single user if the username doesn't already exist.
 * Body: { username, password, role }
 */
export async function POST(req: NextRequest) {
  try {
    const { username, password, role } = await req.json();

    if (!username || !password || !role) {
      return NextResponse.json({ error: 'username, password, and role are required' }, { status: 400 });
    }

    const supabase = createServiceClient();

    // Check if user already exists
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ message: `User "${username}" already exists` });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const { error } = await supabase.from('users').insert({ username, password_hash, role });
    if (error) throw error;

    return NextResponse.json({ success: true, message: `User "${username}" created with role "${role}"` });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
