import type { Reservation } from '@rentflow/shared';
import { Link } from '@tanstack/react-router';
import { utcToday } from '@rentflow/shared';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { QueryBody } from '@/components/feedback.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { DashboardSkeleton } from '@/components/skeleton.js';
import { PageFrame, PageScroll, StatusBadge } from '@/components/status.js';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.js';
import { errorMessage } from '@/lib/error-message.js';
import {
  formatDate,
  formatDateRange,
  formatMoney,
  percent,
  shortId,
} from '@/lib/format.js';
import type { MonthlyRevenuePoint, RevenueTotals } from './rental-revenue.js';
import { useDashboard } from './use-dashboard.js';

export function DashboardPage() {
  const { t } = useTranslation();
  const { isLoading, error, refetch, metrics } = useDashboard();

  return (
    <PageFrame>
      <header className="flex shrink-0 flex-col gap-gutter-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-headline-md sm:text-headline-lg">
            {t('dashboard.title')}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {t('dashboard.description')}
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
          loadingLabel={t('dashboard.loading')}
          skeleton={<DashboardSkeleton />}
          emptyTitle=""
          emptyDescription=""
          onRetry={refetch}
        >
          {metrics ? <DashboardContent {...metrics} /> : null}
        </QueryBody>
      </PageScroll>
    </PageFrame>
  );
}

function DashboardContent({
  available,
  rented,
  maintenance,
  pending,
  total,
  contractCount,
  revenue,
  revenueSeries,
  names,
  recent,
}: {
  available: number;
  rented: number;
  maintenance: number;
  pending: number;
  total: number;
  contractCount: number;
  revenue: RevenueTotals;
  revenueSeries: MonthlyRevenuePoint[];
  names: Map<string, string>;
  recent: Reservation[];
}) {
  const { t } = useTranslation();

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
          label={t('dashboard.contracts')}
          value={contractCount}
          note={t('dashboard.signed')}
        />
        <MoneyMetric
          label={t('dashboard.revenue')}
          dop={revenue.DOP}
          usd={revenue.USD}
          note={t('dashboard.revenueNote')}
        />
      </section>
      <RevenueChart data={revenueSeries} />
      <section className="min-w-0 overflow-hidden rounded-md border border-surface-container-high bg-surface-container">
        <div className="flex items-center justify-between border-b border-surface-container-high px-gutter-lg py-gutter-md">
          <h2 className="font-headline text-title-md">
            {t('dashboard.recent')}
          </h2>
          <Link
            to="/reservations"
            className="font-body text-label-md text-primary"
          >
            {t('dashboard.viewAll')}
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-gutter-lg py-section font-body text-body-md text-on-surface-variant">
            {t('dashboard.empty')}
          </p>
        ) : (
          <ResponsiveRecords
            table={
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('dashboard.bookingId')}</TableHead>
                    <TableHead>{t('common.client')}</TableHead>
                    <TableHead>{t('common.vehicle')}</TableHead>
                    <TableHead>{t('common.dates')}</TableHead>
                    <TableHead>{t('common.total')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-surface-container-high">
                  {recent.map((reservation) => (
                    <TableRow key={reservation.id}>
                      <TableCell className="font-mono text-mono-md tabular-nums">
                        {shortId(reservation.id)}
                      </TableCell>
                      <TableCell>
                        {names.get(reservation.userId) ??
                          t('common.unknownClient')}
                      </TableCell>
                      <TableCell className="text-on-surface-variant">
                        {reservation.vehicle.brand} {reservation.vehicle.model}{' '}
                        ({reservation.vehicle.licensePlate})
                      </TableCell>
                      <TableCell className="text-on-surface-variant tabular-nums">
                        {formatDateRange(
                          reservation.startDate,
                          reservation.endDate,
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-mono-md tabular-nums">
                        {formatMoney(
                          reservation.totalCost,
                          reservation.currency,
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={reservation.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            }
            cards={recent.map((reservation) => (
              <li
                key={reservation.id}
                className="flex flex-col gap-gutter-sm px-gutter-lg py-gutter-lg"
              >
                <div className="flex items-start justify-between gap-gutter-md">
                  <p className="min-w-0 font-headline text-title-md">
                    {names.get(reservation.userId) ?? t('common.unknownClient')}
                  </p>
                  <StatusBadge status={reservation.status} />
                </div>
                <p className="font-body text-body-md text-on-surface-variant">
                  {reservation.vehicle.brand} {reservation.vehicle.model} (
                  {reservation.vehicle.licensePlate})
                </p>
                <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {formatDateRange(reservation.startDate, reservation.endDate)}
                </p>
                <div className="flex items-center justify-between gap-gutter-md">
                  <span className="font-mono text-mono-md text-on-surface-variant">
                    {shortId(reservation.id)}
                  </span>
                  <span className="font-mono text-mono-md tabular-nums">
                    {formatMoney(reservation.totalCost, reservation.currency)}
                  </span>
                </div>
              </li>
            ))}
          />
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

function RevenueChart({ data }: { data: MonthlyRevenuePoint[] }) {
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
