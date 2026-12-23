import { useContract, useContractPdf } from '@rentflow/client';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';

export function useContractInspection(contractId: string) {
  const detail = useContract(contractId);
  const pdf = useContractPdf();

  async function openPdf() {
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
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      notify.error(i18n.t('toast.pdfFailed'), {
        description: errorMessage(error),
      });
    }
  }

  return { detail, pdfPending: pdf.isPending, openPdf };
}
