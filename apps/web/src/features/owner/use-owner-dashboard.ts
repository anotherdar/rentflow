import { useOwnerAgencies, useOwnerReport } from '@rentflow/client';
import type { MonthlyRevenuePoint } from '@rentflow/shared';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

export type OwnerChartPoint = MonthlyRevenuePoint & { label: string };

function monthLabel(key: string, locale: string): string {
  const [year, month] = key.split('-');
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(`${year}-${month}-01T00:00:00Z`));
}

export function useOwnerDashboard() {
  const { i18n } = useTranslation();
  const report = useOwnerReport();
  const agencies = useOwnerAgencies();
  const locale = i18n.language.startsWith('en') ? 'en-US' : 'es-MX';

  const series = useMemo(() => {
    if (!report.data) return [];
    return report.data.monthlyRevenue.map((point) => ({
      ...point,
      label: monthLabel(point.month, locale),
    }));
  }, [locale, report.data]);

  const isLoading = report.isLoading || agencies.isLoading;
  const error = report.error ?? agencies.error;

  function refetch() {
    void report.refetch();
    void agencies.refetch();
  }

  return {
    isLoading,
    error,
    refetch,
    report: report.data,
    agencies: agencies.data ?? [],
    series,
  };
}
