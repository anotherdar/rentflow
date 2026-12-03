import { useQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useLayoutEffect } from 'react';
import { api } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
import { clearSession } from '@/lib/session.js';

export function useSession() {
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

  return me;
}
