import {
  useOwnerAgencies,
  useRestoreOwnerAgency,
  useSuspendOwnerAgency,
} from '@rentflow/client';
import type { OwnerAgencyRow } from '@rentflow/shared';
import { useState } from 'react';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';

export function useOwnerAgenciesPage() {
  const agencies = useOwnerAgencies();
  const [suspending, setSuspending] = useState<OwnerAgencyRow | null>(null);
  const [restoring, setRestoring] = useState<OwnerAgencyRow | null>(null);
  const suspend = useSuspendOwnerAgency({
    onSuccess: () => {
      notify.success(i18n.t('toast.agencySuspended'));
      setSuspending(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const restore = useRestoreOwnerAgency({
    onSuccess: () => {
      notify.success(i18n.t('toast.agencyRestored'));
      setRestoring(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });

  return {
    agencies,
    rows: agencies.data ?? [],
    suspending,
    setSuspending,
    restoring,
    setRestoring,
    suspend,
    restore,
  };
}
