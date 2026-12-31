import { isOwnerPanel, type UserRole } from '@rentflow/shared';

export function homePath(
  role: UserRole,
  agencyId: string | null,
): '/owner' | '/dashboard' {
  if (isOwnerPanel(role, agencyId)) return '/owner';
  return '/dashboard';
}

const officePaths = [
  '/dashboard',
  '/vehicles',
  '/categories',
  '/reservations',
  '/contracts',
  '/clients',
  '/users',
  '/deals',
  '/campaigns',
  '/plan',
] as const;

export function isOfficePath(pathname: string): boolean {
  return officePaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function isOwnerPath(pathname: string): boolean {
  return pathname === '/owner' || pathname.startsWith('/owner/');
}
