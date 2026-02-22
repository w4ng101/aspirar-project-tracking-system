import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const role = req.headers.get('x-user-role');
  const userId = req.headers.get('x-user-id');
  const username = req.headers.get('x-username');

  if (!role) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  return NextResponse.json({ userId, username, role });
}
