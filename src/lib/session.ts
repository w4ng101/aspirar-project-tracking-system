import { headers } from 'next/headers';
import type { SessionUser } from './auth';
import type { UserRole } from './roles';

/** Read the current user injected by middleware into request headers. */
export async function getSession(): Promise<SessionUser | null> {
  const h = await headers();
  const role = h.get('x-user-role') as UserRole | null;
  const userId = h.get('x-user-id');
  const username = h.get('x-username');
  if (!role || !userId || !username) return null;
  return { userId, username, role };
}
