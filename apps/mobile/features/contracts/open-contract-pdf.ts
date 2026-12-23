import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { apiBaseUrl } from '@/lib/api-url';
import { clearPrivateCache } from '@/lib/private-cache';
import { clearToken } from '@/lib/storage/token';
import { useSessionStore } from '@/lib/store/session';

export async function openContractPdf(id: string, token: string) {
  const destination = new File(Paths.cache, `contract-${id}.pdf`);
  const url = `${apiBaseUrl()}/api/v1/contracts/${encodeURIComponent(id)}/pdf`;
  const probe = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (probe.status === 401) {
    await clearToken();
    await clearPrivateCache();
    useSessionStore.getState().clearSession();
    throw new Error('PDF_UNAVAILABLE');
  }
  if (!probe.ok) throw new Error('PDF_UNAVAILABLE');
  const file = await File.downloadFileAsync(url, destination, {
    headers: { Authorization: `Bearer ${token}` },
    idempotent: true,
  });
  if (await file.canPreview()) {
    await file.preview();
    return;
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
    });
    return;
  }
  throw new Error('PDF_UNAVAILABLE');
}
