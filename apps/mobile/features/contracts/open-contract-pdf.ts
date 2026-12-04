import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { apiBaseUrl } from '@/lib/api-url';

export async function openContractPdf(id: string, token: string) {
  const destination = new File(Paths.cache, `contract-${id}.pdf`);
  const file = await File.downloadFileAsync(
    `${apiBaseUrl()}/api/v1/contracts/${encodeURIComponent(id)}/pdf`,
    destination,
    {
      headers: { Authorization: `Bearer ${token}` },
      idempotent: true,
    },
  );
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
