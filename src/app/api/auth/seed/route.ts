import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createServiceClient } from '@/lib/supabase-server';

/**
 * POST /api/auth/seed
 * Creates default users if the users table is empty.
 * Only works when users table exists and is empty - safe to run multiple times.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = createServiceClient();

    // Check if users already exist
    const { count } = await supabase
      .from('users')
      .select('id', { count: 'exact', head: true });

    if ((count ?? 0) > 0) {
      return NextResponse.json({ message: 'Users already exist — skipping seed' });
    }

    const USERS = [
      { username: 'admin',        password: 'admin123',        role: 'admin'           },
      { username: 'pm',           password: 'pm123',           role: 'project_manager' },
      { username: 'planner',      password: 'planner123',      role: 'planner'         },
      { username: 'costengineer', password: 'costengineer123', role: 'cost_engineer'   },
      { username: 'qaqc',         password: 'qaqc123',         role: 'qa_qc'           },
      { username: 'siteengineer', password: 'siteengineer123', role: 'site_engineer'   },
      { username: 'client1',      password: 'client123',       role: 'client'          },
      { username: 'accounting',   password: 'accounting123',   role: 'accounting'      },
    ];

    const hashes = await Promise.all(USERS.map((u) => bcrypt.hash(u.password, 10)));
    const rows = USERS.map((u, i) => ({
      username:      u.username,
      password_hash: hashes[i],
      role:          u.role,
    }));

    const { error } = await supabase.from('users').insert(rows);
    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: 'Default users created',
      accounts: USERS.map((u) => ({ username: u.username, password: u.password, role: u.role })),
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
