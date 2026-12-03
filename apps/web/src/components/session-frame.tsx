import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell.js';
import { ErrorState } from '@/components/feedback.js';
import { ShellSkeleton } from '@/components/skeleton.js';
import { errorMessage } from '@/lib/error-message.js';
import { useSession } from './use-session.js';

export function SessionFrame({ children }: { children: ReactNode }) {
  const me = useSession();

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
