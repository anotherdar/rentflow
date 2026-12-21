import type { UserRole } from '@rentflow/shared';

export function routeAccess(hasToken: boolean) {
  return {
    app: hasToken,
    auth: !hasToken,
    appRedirect: '/login' as const,
    authRedirect: '/explore' as const,
  };
}

export function sessionGate(
  hasToken: boolean,
  role: UserRole | undefined,
  pending: boolean,
) {
  if (!hasToken) return 'signed-out' as const;
  if (pending || role === undefined) return 'loading' as const;
  if (role !== 'CLIENT') return 'blocked' as const;
  return 'client' as const;
}
