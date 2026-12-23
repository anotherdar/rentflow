import { createQueryClient, RentflowClientProvider } from '@rentflow/client';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  createBrowserHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
  RouterProvider,
  useRouter,
} from '@tanstack/react-router';
import type { RouterHistory } from '@tanstack/react-router';
import { SessionFrame } from '@/components/session-frame.js';
import { AppToaster } from '@/components/toaster.js';
import { LoginPage } from '@/features/auth/login-page.js';
import { LegalPage } from '@/features/legal/legal-page.js';
import { ClientsPage } from '@/features/clients/clients-page.js';
import { ContractsPage } from '@/features/contracts/contracts-page.js';
import { DashboardPage } from '@/features/dashboard/dashboard-page.js';
import { ProfilePage } from '@/features/profile/profile-page.js';
import { ReservationsPage } from '@/features/reservations/reservations-page.js';
import { UsersPage } from '@/features/users/users-page.js';
import { CategoriesPage } from '@/features/categories/categories-page.js';
import { ErrorRecoveryPage } from '@/features/error-recovery/error-recovery-page.js';
import { NotFoundPage } from '@/features/not-found/not-found-page.js';
import { VehiclesPage } from '@/features/vehicles/vehicles-page.js';
import { clearSession, getAccessToken } from '@/lib/session.js';

function Root() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const config = useMemo(
    () => ({
      baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:3001',
      getToken: getAccessToken,
      onUnauthorized() {
        clearSession();
        queryClient.clear();
        void router.navigate({
          to: '/login',
          search: { reason: 'expired' },
        });
      },
    }),
    [queryClient, router],
  );
  return (
    <RentflowClientProvider config={config}>
      <Outlet />
    </RentflowClientProvider>
  );
}

function AuthenticatedLayout() {
  return (
    <SessionFrame>
      <Outlet />
    </SessionFrame>
  );
}

export function createAppRouter(history?: RouterHistory) {
  const rootRoute = createRootRoute({
    component: Root,
    notFoundComponent: NotFoundPage,
    errorComponent: ErrorRecoveryPage,
  });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    beforeLoad: () => {
      throw redirect({
        to: getAccessToken() ? '/dashboard' : '/login',
      });
    },
  });
  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',
    validateSearch: (
      search: Record<string, unknown>,
    ): { reason?: 'expired' } => {
      if (search.reason === 'expired') {
        return { reason: search.reason };
      }
      return {};
    },
    component: LoginPage,
  });
  const termsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/terms',
    validateSearch: legalSearch,
    component: TermsRoute,
  });
  const privacyRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/privacy',
    validateSearch: legalSearch,
    component: PrivacyRoute,
  });
  const authenticatedRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'authenticated',
    beforeLoad: () => {
      if (!getAccessToken()) throw redirect({ to: '/login' });
    },
    component: AuthenticatedLayout,
  });
  const dashboardRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/dashboard',
    component: DashboardPage,
  });
  const vehiclesRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/vehicles',
    component: VehiclesPage,
  });
  const categoriesRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/categories',
    component: CategoriesPage,
  });
  const reservationsRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/reservations',
    component: ReservationsPage,
  });
  const contractsRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/contracts',
    component: ContractsPage,
  });
  const clientsRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/clients',
    component: ClientsPage,
  });
  const usersRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/users',
    component: UsersPage,
  });
  const profileRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: '/profile',
    component: ProfilePage,
  });

  function TermsRoute() {
    const search = termsRoute.useSearch();
    return <LegalPage page="terms" embed={search.embed} lang={search.lang} />;
  }

  function PrivacyRoute() {
    const search = privacyRoute.useSearch();
    return <LegalPage page="privacy" embed={search.embed} lang={search.lang} />;
  }

  const routeTree = rootRoute.addChildren([
    indexRoute,
    loginRoute,
    termsRoute,
    privacyRoute,
    authenticatedRoute.addChildren([
      dashboardRoute,
      vehiclesRoute,
      categoriesRoute,
      reservationsRoute,
      contractsRoute,
      clientsRoute,
      usersRoute,
      profileRoute,
    ]),
  ]);

  return createRouter({
    routeTree,
    history: history ?? createBrowserHistory(),
    defaultNotFoundComponent: NotFoundPage,
  });
}

function legalSearch(search: Record<string, unknown>): {
  embed?: true;
  lang?: 'es' | 'en';
} {
  const next: { embed?: true; lang?: 'es' | 'en' } = {};
  if (search.embed === true || search.embed === '1') next.embed = true;
  if (search.lang === 'es' || search.lang === 'en') next.lang = search.lang;
  return next;
}

const queryClient = createQueryClient();
const router = createAppRouter();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <AppToaster />
    </QueryClientProvider>
  );
}

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
