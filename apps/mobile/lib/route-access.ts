export function routeAccess(hasToken: boolean) {
  return {
    app: hasToken,
    auth: !hasToken,
    appRedirect: '/login' as const,
    authRedirect: '/explore' as const,
  };
}
