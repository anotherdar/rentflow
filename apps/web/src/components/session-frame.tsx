import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell.js';
import { ShellSkeleton } from '@/components/skeleton.js';
import { ErrorRecoveryPage } from '@/features/error-recovery/error-recovery-page.js';
import { useSession } from './use-session.js';

export function SessionFrame({ children }: { children: ReactNode }) {
  const me = useSession();

  if (me.isLoading) return <ShellSkeleton />;
  if (me.isError) {
    return (
      <ErrorRecoveryPage
        error={me.error}
        reset={() => void me.refetch()}
      />
    );
  }
  if (!me.data || me.data.role !== 'ADMIN') {
    return <ShellSkeleton />;
  }

  return <AppShell user={me.data}>{children}</AppShell>;
}
