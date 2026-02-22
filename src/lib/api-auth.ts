import { NextRequest, NextResponse } from 'next/server';
import type { UserRole } from './roles';
import { canEditProjects, canDeleteProjects } from './roles';

/** Extract the role injected by middleware from request headers. */
export function getRequestRole(req: NextRequest): UserRole | null {
  return (req.headers.get('x-user-role') as UserRole) ?? null;
}

/**
 * Returns a 403 response if the requester cannot edit projects.
 * Allowed: admin, project_manager
 * Legacy name kept for backward compatibility.
 */
export function requireSuperAdmin(req: NextRequest): NextResponse | null {
  const role = getRequestRole(req);
  if (!canEditProjects(role)) {
    return NextResponse.json(
      { error: 'Forbidden: insufficient permissions' },
      { status: 403 },
    );
  }
  return null;
}

/** Returns a 403 response if the requester is not an admin (role=1). */
export function requireAdmin(req: NextRequest): NextResponse | null {
  const role = getRequestRole(req);
  if (!canDeleteProjects(role)) {
    return NextResponse.json(
      { error: 'Forbidden: admin access required' },
      { status: 403 },
    );
  }
  return null;
}
