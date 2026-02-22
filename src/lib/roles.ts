/** Central role definitions and permission helpers. */

export type UserRole =
  | 'admin'
  | 'project_manager'
  | 'planner'
  | 'cost_engineer'
  | 'qa_qc'
  | 'site_engineer'
  | 'client'
  | 'accounting';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin:           'Admin',
  project_manager: 'Project Manager',
  planner:         'Planner',
  cost_engineer:   'Cost Engineer',
  qa_qc:           'QA/QC',
  site_engineer:   'Site Engineer',
  client:          'Client',
  accounting:      'Accounting',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  admin:           'text-orange-600',
  project_manager: 'text-blue-600',
  planner:         'text-violet-600',
  cost_engineer:   'text-emerald-600',
  qa_qc:           'text-rose-600',
  site_engineer:   'text-sky-600',
  client:          'text-gray-500',
  accounting:      'text-teal-600',
};

/** Admin + Project Manager: full project control */
export function canEditProjects(role: string | undefined | null): boolean {
  return role === 'admin' || role === 'project_manager';
}

/** Admin only: delete projects */
export function canDeleteProjects(role: string | undefined | null): boolean {
  return role === 'admin';
}

/** Admin, PM, Site Engineer: update task status/progress */
export function canEditTaskProgress(role: string | undefined | null): boolean {
  return role === 'admin' || role === 'project_manager' || role === 'site_engineer';
}

/** Admin, PM, Site Engineer: add/edit daily reports */
export function canAddReports(role: string | undefined | null): boolean {
  return role === 'admin' || role === 'project_manager' || role === 'site_engineer';
}

/** Admin, Planner: edit phase/task schedules */
export function canEditSchedule(role: string | undefined | null): boolean {
  return role === 'admin' || role === 'planner';
}

/** Admin, Cost Engineer: edit budget and cost fields */
export function canEditBudget(role: string | undefined | null): boolean {
  return role === 'admin' || role === 'cost_engineer';
}

/** Client: read-only access */
export function isReadOnly(role: string | undefined | null): boolean {
  return role === 'client' || !role;
}

/** Accounting: access limited to purchasing and collection pages */
export function isAccounting(role: string | undefined | null): boolean {
  return role === 'accounting';
}

/** Paths accounting role can access */
export const ACCOUNTING_ALLOWED_PATHS = ['/purchasing', '/collection'];

/** Helper: get label for any role string */
export function getRoleLabel(role: string | undefined | null): string {
  if (!role) return 'Unknown';
  return ROLE_LABELS[role as UserRole] ?? role;
}

/** Helper: get color class for any role string */
export function getRoleColor(role: string | undefined | null): string {
  if (!role) return 'text-gray-400';
  return ROLE_COLORS[role as UserRole] ?? 'text-gray-600';
}
