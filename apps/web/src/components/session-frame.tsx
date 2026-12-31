import { useCurrentAgency, useMe } from '@rentflow/client';
import { isAgencyOffice, isOwnerPanel } from '@rentflow/shared';
import { Navigate, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell.js';
import { ShellSkeleton } from '@/components/skeleton.js';
import { ClientBlockedScreen } from '@/features/auth/client-blocked-screen.js';
import { ErrorRecoveryPage } from '@/features/error-recovery/error-recovery-page.js';
import { PaywallPage } from '@/features/plans/paywall-page.js';
import { isOfficePath, isOwnerPath } from '@/lib/home-path.js';

export function SessionFrame({ children }: { children: ReactNode }) {
  const me = useMe({ retry: false });
  const officeUser = Boolean(
    me.data && isAgencyOffice(me.data.role, me.data.agencyId),
  );
  const agency = useCurrentAgency({ enabled: officeUser });
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  if (me.isLoading) return <ShellSkeleton />;
  if (me.isError) {
    return (
      <ErrorRecoveryPage error={me.error} reset={() => void me.refetch()} />
    );
  }
  if (!me.data) {
    return <ShellSkeleton />;
  }

  const owner = isOwnerPanel(me.data.role, me.data.agencyId);
  const office = isAgencyOffice(me.data.role, me.data.agencyId);

  if (owner) {
    if (isOfficePath(pathname)) {
      return <Navigate to="/owner" />;
    }
    return <AppShell user={me.data}>{children}</AppShell>;
  }

  if (office) {
    if (isOwnerPath(pathname)) {
      return <ClientBlockedScreen variant="owner" />;
    }
    if (agency.isLoading) return <ShellSkeleton />;
    if (agency.data?.billingStatus === 'PAST_DUE') {
      return <PaywallPage />;
    }
    return <AppShell user={me.data}>{children}</AppShell>;
  }

  return <ClientBlockedScreen />;
}
