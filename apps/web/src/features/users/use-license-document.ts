import type { PublicUser } from '@rentflow/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api.js';

export function useLicenseDocument(user: PublicUser | null) {
  const document = useQuery({
    queryKey: ['users', user?.id ?? 'none', 'document'],
    queryFn: () => api.userDocument(user?.id ?? ''),
    enabled: Boolean(user?.documentUrl),
  });
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!document.data) return;
    const url = URL.createObjectURL(document.data);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [document.data]);

  const image = document.data?.type.startsWith('image/') ?? false;

  return { document, src, image };
}
