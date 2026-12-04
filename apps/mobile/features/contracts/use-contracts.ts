import { useContracts, useReservations } from '@rentflow/client';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  buildContractRows,
  filterContractRows,
  type ContractTab,
} from '@/features/contracts/contract-rows';
import { openContractPdf } from '@/features/contracts/open-contract-pdf';
import { useLocale, useSessionStore } from '@/lib/store/session';

function formatRange(start: string, end: string, language: string) {
  const locale = language.startsWith('en') ? 'en-US' : 'es-MX';
  const format = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const startDate =
    start.length === 10 ? new Date(`${start}T00:00:00Z`) : new Date(start);
  const endDate =
    end.length === 10 ? new Date(`${end}T00:00:00Z`) : new Date(end);
  return `${format.format(startDate)} – ${format.format(endDate)}`;
}

export function useContractsScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [tab, setTab] = useState<ContractTab>('active');
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const contracts = useContracts();
  const reservations = useReservations();

  const rows = useMemo(() => {
    const contractList = Array.isArray(contracts.data) ? contracts.data : [];
    const reservationList = Array.isArray(reservations.data)
      ? reservations.data
      : [];
    return buildContractRows(contractList, reservationList, (start, end) =>
      formatRange(start, end, locale),
    );
  }, [contracts.data, locale, reservations.data]);

  const visible = useMemo(() => filterContractRows(rows, tab), [rows, tab]);
  const activeCount = useMemo(
    () => filterContractRows(rows, 'active').length,
    [rows],
  );

  const isLoading = contracts.isLoading || reservations.isLoading;
  const isError = contracts.isError || reservations.isError;
  const refreshing =
    (contracts.isRefetching || reservations.isRefetching) && !isLoading;

  return {
    tab,
    setTab,
    rows: visible,
    activeCount,
    isLoading,
    isError,
    refreshing,
    pdfError,
    openingId,
    empty: !isLoading && !isError && visible.length === 0,
    refetch: () => {
      void contracts.refetch();
      void reservations.refetch();
    },
    openPdf: async (id: string) => {
      const token = useSessionStore.getState().token;
      if (!token) {
        setPdfError(t('contracts.pdfFailed'));
        return;
      }
      if (openingId) return;
      setPdfError(null);
      setOpeningId(id);
      try {
        await openContractPdf(id, token);
      } catch {
        setPdfError(t('contracts.pdfFailed'));
      } finally {
        setOpeningId(null);
      }
    },
  };
}
