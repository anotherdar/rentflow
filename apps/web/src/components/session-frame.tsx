import { useQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useLayoutEffect, type ReactNode } from 'react';
import { AppShell } from '@/components/app-shell.js';
import { ErrorState } from '@/components/feedback.js';
import { ShellSkeleton } from '@/components/skeleton.js';
import { api, errorMessage } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
import { clearSession } from '@/lib/session.js';

export function SessionFrame({ children }: { children: ReactNode }) {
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

  return <AppShell user={me.data}>{children}</AppShell>;
}
