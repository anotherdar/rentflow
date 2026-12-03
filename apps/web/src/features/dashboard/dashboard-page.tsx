import type { PublicUser, Reservation, Vehicle } from '@rentflow/shared';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { utcToday } from '@rentflow/shared';
import { useTranslation } from 'react-i18next';
import { QueryBody } from '@/components/feedback.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { DashboardSkeleton } from '@/components/skeleton.js';
import { StatusBadge } from '@/components/status.js';
import { Table, Td, Th, THead } from '@/components/table.js';
import { api, errorMessage } from '@/lib/api.js';
import {
  formatDate,
  formatDateRange,
  formatMoney,
  percent,
  shortId,
} from '@/lib/format.js';
import { queryKeys } from '@/lib/query-keys.js';

export function DashboardPage() {
  const { t } = useTranslation();
  const vehicles = useQuery({
    queryKey: queryKeys.vehicles(),
    queryFn: () => api.vehicles(),
  });
  const reservations = useQuery({
    queryKey: queryKeys.reservations(),
    queryFn: () => api.reservations(),
  });
  const contracts = useQuery({
    queryKey: queryKeys.contracts,
    queryFn: () => api.contracts(),
  });
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });

  const isLoading =
    vehicles.isLoading ||
    reservations.isLoading ||
    contracts.isLoading ||
    users.isLoading;
  const error =
    vehicles.error ?? reservations.error ?? contracts.error ?? users.error;

  return (
    <div className="flex flex-col gap-gutter-xl">
      <header className="flex flex-col gap-gutter-sm sm:flex-row sm:items-start sm:justify-between">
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
      <QueryBody
        isLoading={isLoading}
        isError={Boolean(error)}
        errorMessage={error ? errorMessage(error) : undefined}
        isEmpty={false}
        loadingLabel={t('dashboard.loading')}
        skeleton={<DashboardSkeleton />}
        emptyTitle=""
        emptyDescription=""
        onRetry={() => {
          void vehicles.refetch();
          void reservations.refetch();
          void contracts.refetch();
          void users.refetch();
        }}
      >
        {vehicles.data && reservations.data && contracts.data && users.data ? (
          <DashboardContent
            vehicles={vehicles.data}
            reservations={reservations.data}
            contractCount={contracts.data.length}
            users={users.data}
          />
        ) : null}
      </QueryBody>
    </div>
  );
}

function DashboardContent({
  vehicles,
  reservations,
  contractCount,
  users,
}: {
  vehicles: Vehicle[];
  reservations: Reservation[];
  contractCount: number;
  users: PublicUser[];
}) {
  const { t } = useTranslation();
  const available = vehicles.filter(
    (vehicle) => vehicle.status === 'AVAILABLE',
  ).length;
  const rented = vehicles.filter(
    (vehicle) => vehicle.status === 'RENTED',
  ).length;
  const maintenance = vehicles.filter(
    (vehicle) => vehicle.status === 'MAINTENANCE',
  ).length;
  const pending = reservations.filter(
    (reservation) => reservation.status === 'PENDING',
  ).length;
  const names = new Map(users.map((user) => [user.id, user.fullName]));
  const total = vehicles.length;

  return (
    <>
      <section
        aria-label={t('dashboard.metrics')}
        className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-5"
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
      </section>
      <section className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-md">
            {t('dashboard.breakdown')}
          </h2>
          <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
            {t('dashboard.units', { count: total })}
          </span>
        </div>
        <div
          className="flex h-3 gap-gutter-xs overflow-hidden rounded-full bg-surface"
          role="img"
          aria-label={t('dashboard.breakdownLabel', {
            available,
            rented,
            maintenance,
          })}
        >
          <div
            className="h-full bg-success"
            style={{ width: `${percent(available, total)}%` }}
          />
          <div
            className="h-full bg-primary"
            style={{ width: `${percent(rented, total)}%` }}
          />
          <div
            className="h-full bg-error"
            style={{ width: `${percent(maintenance, total)}%` }}
          />
        </div>
      </section>
      <section className="min-w-0 overflow-hidden rounded-md border border-surface-container-high bg-surface-container">
        <div className="flex items-center justify-between border-b border-surface-container-high px-gutter-lg py-gutter-md">
          <h2 className="font-headline text-title-md">{t('dashboard.recent')}</h2>
          <Link
            to="/reservations"
            className="font-body text-label-md text-primary"
          >
            {t('dashboard.viewAll')}
          </Link>
        </div>
        {reservations.length === 0 ? (
          <p className="px-gutter-lg py-section font-body text-body-md text-on-surface-variant">
            {t('dashboard.empty')}
          </p>
        ) : (
          <ResponsiveRecords
            table={
              <Table>
                <THead>
                  <Th>{t('dashboard.bookingId')}</Th>
                  <Th>{t('common.client')}</Th>
                  <Th>{t('common.vehicle')}</Th>
                  <Th>{t('common.dates')}</Th>
                  <Th>{t('common.total')}</Th>
                  <Th>{t('common.status')}</Th>
                </THead>
                <tbody className="divide-y divide-surface-container-high">
                  {reservations.slice(0, 6).map((reservation) => (
                    <tr key={reservation.id}>
                      <Td className="font-mono text-mono-md tabular-nums">
                        {shortId(reservation.id)}
                      </Td>
                      <Td>
                        {names.get(reservation.userId) ?? t('common.unknownClient')}
                      </Td>
                      <Td className="text-on-surface-variant">
                        {reservation.vehicle.brand} {reservation.vehicle.model}{' '}
                        ({reservation.vehicle.licensePlate})
                      </Td>
                      <Td className="text-on-surface-variant tabular-nums">
                        {formatDateRange(
                          reservation.startDate,
                          reservation.endDate,
                        )}
                      </Td>
                      <Td className="font-mono text-mono-md tabular-nums">
                        {formatMoney(reservation.totalCost, reservation.currency)}
                      </Td>
                      <Td>
                        <StatusBadge status={reservation.status} />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            }
            cards={reservations.slice(0, 6).map((reservation) => (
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
