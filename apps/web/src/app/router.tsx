import {
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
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
import { useLayoutEffect } from 'react';
import { AppShell } from '@/components/app-shell.js';
import { ShellSkeleton } from '@/components/skeleton.js';
import { ErrorState } from '@/components/feedback.js';
import { LoginPage } from '@/features/auth/login-page.js';
import { ClientsPage } from '@/features/clients/clients-page.js';
import { ContractsPage } from '@/features/contracts/contracts-page.js';
import { DashboardPage } from '@/features/dashboard/dashboard-page.js';
import { ProfilePage } from '@/features/profile/profile-page.js';
import { ReservationsPage } from '@/features/reservations/reservations-page.js';
import { UsersPage } from '@/features/users/users-page.js';
import { CategoriesPage } from '@/features/categories/categories-page.js';
import { VehiclesPage } from '@/features/vehicles/vehicles-page.js';
import { api, errorMessage, setUnauthorizedHandler } from '@/lib/api.js';
import { createQueryClient } from '@/lib/query-client.js';
import { queryKeys } from '@/lib/query-keys.js';
import { clearSession, getAccessToken } from '@/lib/session.js';

function Root() {
  const router = useRouter();
  const queryClient = useQueryClient();
  setUnauthorizedHandler(() => {
    clearSession();
    queryClient.clear();
    void router.navigate({
      to: '/login',
      search: { reason: 'expired' },
    });
  });
  return <Outlet />;
}

function AuthenticatedLayout() {
  const router = useRouter();
  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.me(),
    retry: false,
  });

  useLayoutEffect(() => {
    if (me.data && me.data.role !== 'ADMIN') {
      clearSession();
      void router.navigate({
        to: '/login',
        search: { reason: 'forbidden' },
      });
    }
  }, [me.data, router]);

  if (me.isLoading) return <ShellSkeleton />;
  if (me.isError) {
    return (
      <div className="p-section">
        <ErrorState
          message={errorMessage(me.error)}
          onRetry={() => void me.refetch()}
        />
      </div>
    );
  }
  if (!me.data || me.data.role !== 'ADMIN') {
    return <ShellSkeleton />;
  }

  return (
    <AppShell user={me.data}>
      <Outlet />
    </AppShell>
  );
}

export function createAppRouter(history?: RouterHistory) {
  const rootRoute = createRootRoute({ component: Root });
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
    ): { reason?: 'expired' | 'forbidden' } => {
      if (search.reason === 'expired' || search.reason === 'forbidden') {
        return { reason: search.reason };
      }
      return {};
    },
    component: LoginPage,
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

  const routeTree = rootRoute.addChildren([
    indexRoute,
    loginRoute,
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
    defaultNotFoundComponent: () => <p>Page not found</p>,
    defaultErrorComponent: ({ error }) => (
      <pre>
        {error instanceof Error ? error.message : 'Something went wrong'}
      </pre>
    ),
  });
}

const queryClient = createQueryClient();
const router = createAppRouter();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
