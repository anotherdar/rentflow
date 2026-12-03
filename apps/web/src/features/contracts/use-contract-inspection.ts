import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorMessage, fetchContractPdf } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

export function useContractInspection(contractId: string) {
  const detail = useQuery({
    queryKey: queryKeys.contract(contractId),
    queryFn: () => api.contract(contractId),
  });
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfPending, setPdfPending] = useState(false);

  async function openPdf() {
    setPdfError(null);
    setPdfPending(true);
    try {
      const blob = await fetchContractPdf(contractId);
      const url = URL.createObjectURL(blob);
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${contractId}.pdf`;
        anchor.click();
      }
    } catch (error) {
      setPdfError(errorMessage(error));
    } finally {
      setPdfPending(false);
    }
  }

  return { detail, pdfError, pdfPending, openPdf };
}
