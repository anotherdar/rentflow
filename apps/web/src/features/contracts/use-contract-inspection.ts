import { useContract, useContractPdf } from '@rentflow/client';
import { useState } from 'react';
import { errorMessage } from '@/lib/error-message.js';

export function useContractInspection(contractId: string) {
  const detail = useContract(contractId);
  const pdf = useContractPdf();
  const [pdfError, setPdfError] = useState<string | null>(null);

  async function openPdf() {
    setPdfError(null);
    try {
      const blob = await pdf.mutateAsync(contractId);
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
    }
  }

  return { detail, pdfError, pdfPending: pdf.isPending, openPdf };
}
