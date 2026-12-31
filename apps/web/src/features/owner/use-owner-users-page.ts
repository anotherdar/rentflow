import {
  useMe,
  useOwnerUsers,
  useRestoreOwnerUser,
  useSuspendOwnerUser,
  useUnlockOwnerUser,
} from '@rentflow/client';
import type { OwnerUser, UserRole } from '@rentflow/shared';
import { useMemo, useState } from 'react';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';

type RoleFilter = 'ALL' | UserRole;

export function isUserLocked(user: OwnerUser): boolean {
  if (!user.lockedUntil) return false;
  return new Date(user.lockedUntil).getTime() > Date.now();
}

export function useOwnerUsersPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<RoleFilter>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [suspending, setSuspending] = useState<OwnerUser | null>(null);
  const [restoring, setRestoring] = useState<OwnerUser | null>(null);
  const [unlocking, setUnlocking] = useState<OwnerUser | null>(null);
  const me = useMe();
  const users = useOwnerUsers();
  const suspend = useSuspendOwnerUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userSuspended'));
      setSuspending(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const restore = useRestoreOwnerUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userRestored'));
      setRestoring(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const unlock = useUnlockOwnerUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userUnlocked'));
      setUnlocking(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (users.data ?? []).filter((user) => {
      if (role !== 'ALL' && user.role !== role) return false;
      if (!needle) return true;
      return `${user.fullName} ${user.email} ${user.phone ?? ''}`
        .toLowerCase()
        .includes(needle);
    });
  }, [users.data, role, search]);

  return {
    search,
    setSearch,
    role,
    setRole,
    formOpen,
    setFormOpen,
    suspending,
    setSuspending,
    restoring,
    setRestoring,
    unlocking,
    setUnlocking,
    me,
    users,
    rows,
    suspend,
    restore,
    unlock,
  };
}
