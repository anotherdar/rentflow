import { utcToday } from '@rentflow/shared';
import { Link } from '@tanstack/react-router';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { QueryBody } from '@/components/feedback.js';
import { DashboardSkeleton } from '@/components/skeleton.js';
import { PageFrame, PageScroll } from '@/components/status.js';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart.js';
import { errorMessage } from '@/lib/error-message.js';
import { formatDate, formatMoney, percent } from '@/lib/format.js';
import { AgencyRecords } from './agency-records.js';
import {
  useOwnerDashboard,
  type OwnerChartPoint,
} from './use-owner-dashboard.js';

export function OwnerDashboardPage() {
  const { t } = useTranslation();
  const { isLoading, error, refetch, report, agencies, series } =
    useOwnerDashboard();

  return (
    <PageFrame>
      <header className="flex shrink-0 flex-col gap-gutter-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-headline-md sm:text-headline-lg">
            {t('owner.dashboardTitle')}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {t('owner.dashboardDescription')}
          </p>
        </div>
        <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
          {formatDate(utcToday())}
        </span>
      </header>
      <PageScroll>
        <QueryBody
          isLoading={isLoading}
          isError={Boolean(error)}
          errorMessage={error ? errorMessage(error) : undefined}
          isEmpty={false}
          loadingLabel={t('owner.dashboardLoading')}
          skeleton={<DashboardSkeleton />}
          emptyTitle=""
          emptyDescription=""
          onRetry={refetch}
        >
          {report ? (
            <OwnerDashboardContent
              report={report}
              series={series}
              agencies={agencies}
            />
          ) : null}
        </QueryBody>
      </PageScroll>
    </PageFrame>
  );
}

function OwnerDashboardContent({
  report,
  series,
  agencies,
}: {
  report: NonNullable<ReturnType<typeof useOwnerDashboard>['report']>;
  series: OwnerChartPoint[];
  agencies: ReturnType<typeof useOwnerDashboard>['agencies'];
}) {
  const { t } = useTranslation();
  const available = report.vehiclesByStatus.AVAILABLE;
  const rented = report.vehiclesByStatus.RENTED;
  const maintenance = report.vehiclesByStatus.MAINTENANCE;
  const total =
    report.vehiclesByStatus.AVAILABLE +
    report.vehiclesByStatus.RENTED +
    report.vehiclesByStatus.INSPECTION +
    report.vehiclesByStatus.CLEANING +
    report.vehiclesByStatus.MAINTENANCE;
  const pending = report.reservationsByStatus.PENDING;

  return (
    <>
      <section
        aria-label={t('dashboard.metrics')}
        className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-3"
      >
        <Metric
          label={t('dashboard.available')}
          value={available}
          note={`${percent(available, total)}%`}
        />
        <Metric
          label={t('dashboard.rented')}
          value={rented}
          note={`${percent(rented, total)}%`}
          accent
        />
        <Metric
          label={t('dashboard.maintenance')}
          value={maintenance}
          note={`${percent(maintenance, total)}%`}
        />
        <Metric
          label={t('dashboard.pending')}
          value={pending}
          note={pending > 0 ? t('dashboard.action') : t('dashboard.clear')}
          accent={pending > 0}
        />
        <Metric
          label={t('owner.signedContracts')}
          value={report.signedContractCount}
          note={t('dashboard.signed')}
        />
        <MoneyMetric
          label={t('dashboard.revenue')}
          dop={report.revenue.DOP}
          usd={report.revenue.USD}
          note={t('dashboard.revenueNote')}
        />
      </section>
      <RevenueChart data={series} />
      <section className="min-w-0 overflow-hidden rounded-md border border-surface-container-high bg-surface-container">
        <div className="flex items-center justify-between border-b border-surface-container-high px-gutter-lg py-gutter-md">
          <h2 className="font-headline text-title-md">{t('owner.agencies')}</h2>
          <Link
            to="/owner/agencies"
            className="font-body text-label-md text-primary"
          >
            {t('dashboard.viewAll')}
          </Link>
        </div>
        {agencies.length === 0 ? (
          <p className="px-gutter-lg py-section font-body text-body-md text-on-surface-variant">
            {t('owner.agenciesEmpty')}
          </p>
        ) : (
          <AgencyRecords rows={agencies} />
        )}
      </section>
    </>
  );
}

const revenueChartConfig = {
  DOP: {
    label: 'DOP',
    color: 'var(--color-success)',
  },
  USD: {
    label: 'USD',
    color: 'var(--color-primary)',
  },
} satisfies ChartConfig;

function RevenueChart({ data }: { data: OwnerChartPoint[] }) {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
      <div className="flex flex-col gap-gutter-xs sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-headline text-title-md">
            {t('dashboard.revenueChart')}
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            {t('dashboard.revenueChartDescription')}
          </p>
        </div>
      </div>
      <ChartContainer
        config={revenueChartConfig}
        className="aspect-auto h-56 w-full"
      >
        <AreaChart
          accessibilityLayer
          data={data}
          margin={{ left: 12, right: 12 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="line"
                formatter={(value, name) => {
                  if (typeof value !== 'number') {
                    throw new Error('Revenue chart value must be a number');
                  }
                  if (name !== 'DOP' && name !== 'USD') {
                    throw new Error('Revenue chart series must be DOP or USD');
                  }
                  return (
                    <div className="flex w-full items-center justify-between gap-gutter-md">
                      <span className="text-muted-foreground">
                        {revenueChartConfig[name].label}
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {formatMoney(value, name)}
                      </span>
                    </div>
                  );
                }}
              />
            }
          />
          <Area
            dataKey="DOP"
            type="natural"
            fill="var(--color-DOP)"
            fillOpacity={0.35}
            stroke="var(--color-DOP)"
          />
          <Area
            dataKey="USD"
            type="natural"
            fill="var(--color-USD)"
            fillOpacity={0.45}
            stroke="var(--color-USD)"
          />
          <ChartLegend content={<ChartLegendContent />} />
        </AreaChart>
      </ChartContainer>
    </section>
  );
}

function Metric({
  label,
  value,
  note,
  accent = false,
}: {
  label: string;
  value: number;
  note: string;
  accent?: boolean;
}) {
  return (
    <article className="flex min-w-0 flex-col justify-between gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none">
      <span className="font-body text-label-md text-on-surface-variant">
        {label}
      </span>
      <div className="flex items-baseline justify-between gap-gutter-sm">
        <span
          className={
            accent
              ? 'font-display text-headline-lg text-primary tabular-nums sm:text-display-lg'
              : 'font-display text-headline-lg tabular-nums sm:text-display-lg'
          }
        >
          {value}
        </span>
        <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
          {note}
        </span>
      </div>
    </article>
  );
}

function MoneyMetric({
  label,
  dop,
  usd,
  note,
}: {
  label: string;
  dop: number;
  usd: number;
  note: string;
}) {
  return (
    <article className="flex min-w-0 flex-col justify-between gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none">
      <span className="font-body text-label-md text-on-surface-variant">
        {label}
      </span>
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-display text-headline-md text-primary tabular-nums">
          {formatMoney(usd, 'USD')}
        </span>
        <span className="font-mono text-mono-md tabular-nums text-on-surface">
          {formatMoney(dop, 'DOP')}
        </span>
        <span className="font-body text-body-sm text-on-surface-variant">
          {note}
        </span>
      </div>
    </article>
  );
}
