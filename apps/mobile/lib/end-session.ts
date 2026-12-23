import type { RentflowClient } from '@rentflow/client';
import { logout } from '@rentflow/client';
import { clearPrivateCache } from '@/lib/private-cache';
import { clearToken } from '@/lib/storage/token';
import { useSessionStore } from '@/lib/store/session';

export async function endSession(
  client: RentflowClient | null,
  queryClear: () => void,
): Promise<void> {
  if (client && useSessionStore.getState().token) {
    try {
      await logout(client);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
    }
  }
  await clearToken();
  await clearPrivateCache();
  queryClear();
  useSessionStore.getState().clearSession();
}
