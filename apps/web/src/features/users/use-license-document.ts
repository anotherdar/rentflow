import type { PublicUser } from '@rentflow/shared';
import { useUserDocument } from '@rentflow/client';
import { useEffect, useState } from 'react';

export function useLicenseDocument(user: PublicUser | null) {
  const userId = user ? user.id : null;
  const document = useUserDocument(userId, Boolean(user?.documentUrl));
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!document.data) return;
    const url = URL.createObjectURL(document.data);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [document.data]);

  const image = document.data ? document.data.type.startsWith('image/') : false;

  return { document, src, image };
}
