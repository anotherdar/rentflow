import { useMe } from '@rentflow/client';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell.js';
import { ShellSkeleton } from '@/components/skeleton.js';
import { ClientBlockedScreen } from '@/features/auth/client-blocked-screen.js';
import { ErrorRecoveryPage } from '@/features/error-recovery/error-recovery-page.js';

export function SessionFrame({ children }: { children: ReactNode }) {
  const me = useMe({ retry: false });

  if (me.isLoading) return <ShellSkeleton />;
  if (me.isError) {
    return (
      <ErrorRecoveryPage
        error={me.error}
        reset={() => void me.refetch()}
      />
    );
  }
  if (!me.data) {
    return <ShellSkeleton />;
  }
  if (me.data.role !== 'ADMIN') {
    return <ClientBlockedScreen />;
  }

  return <AppShell user={me.data}>{children}</AppShell>;
}
