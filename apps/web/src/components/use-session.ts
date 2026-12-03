import { useMe } from '@rentflow/client';
import { useRouter } from '@tanstack/react-router';
import { useLayoutEffect } from 'react';
import { clearSession } from '@/lib/session.js';

export function useSession() {
  const router = useRouter();
  const me = useMe({ retry: false });

  useLayoutEffect(() => {
    if (me.data && me.data.role !== 'ADMIN') {
      clearSession();
      void router.navigate({
        to: '/login',
        search: { reason: 'forbidden' },
      });
    }
  }, [me.data, router]);

  return me;
}
