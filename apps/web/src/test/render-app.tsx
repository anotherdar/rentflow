import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { createAppRouter } from '@/app/router.js';
import { AppToaster } from '@/components/toaster.js';
import { createQueryClient } from '@rentflow/client';
import { clearSession, setAccessToken } from '@/lib/session.js';

export function renderApp(path: string, token?: string) {
  if (token) setAccessToken(token);
  else clearSession();

  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { retry: false },
    mutations: { retry: false },
  });
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: [path] }),
  );

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <AppToaster />
    </QueryClientProvider>,
  );
}
