import type { PublicUser, Reservation, Vehicle } from '@rentflow/shared';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { utcToday } from '@rentflow/shared';
import { QueryBody } from '@/components/feedback.js';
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
      <header className="flex items-start justify-between gap-gutter-md">
        <div>
          <h1 className="font-display text-headline-lg">Operations Overview</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Live fleet availability, active contracts, and recent reservations.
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
        loadingLabel="Loading operations…"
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
        aria-label="Key metrics"
        className="grid grid-cols-2 gap-gutter-lg xl:grid-cols-5"
      >
        <Metric
          label="Available Vehicles"
          value={available}
          note={`${percent(available, total)}%`}
        />
        <Metric
          label="Rented Vehicles"
          value={rented}
          note={`${percent(rented, total)}%`}
          accent
        />
        <Metric
          label="In Maintenance"
          value={maintenance}
          note={`${percent(maintenance, total)}%`}
        />
        <Metric
          label="Pending Reservations"
          value={pending}
          note={pending > 0 ? 'Action' : 'Clear'}
          accent={pending > 0}
        />
        <Metric label="Active Contracts" value={contractCount} note="Signed" />
      </section>
      <section className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-md">
            Fleet Status Breakdown
          </h2>
          <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
            {total} Total Units
          </span>
        </div>
        <div
          className="flex h-3 gap-gutter-xs overflow-hidden rounded-full bg-surface"
          role="img"
          aria-label={`Fleet status breakdown: ${available} available, ${rented} rented, ${maintenance} maintenance`}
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
      <section className="overflow-hidden rounded-md border border-surface-container-high bg-surface-container">
        <div className="flex items-center justify-between border-b border-surface-container-high px-gutter-lg py-gutter-md">
          <h2 className="font-headline text-title-md">Recent Reservations</h2>
          <Link
            to="/reservations"
            className="font-body text-label-md text-primary"
          >
            View All
          </Link>
        </div>
        {reservations.length === 0 ? (
          <p className="px-gutter-lg py-section font-body text-body-md text-on-surface-variant">
            No reservations yet.
          </p>
        ) : (
          <Table>
            <THead>
              <Th>Booking ID</Th>
              <Th>Client</Th>
              <Th>Vehicle</Th>
              <Th>Dates</Th>
              <Th>Total</Th>
              <Th>Status</Th>
            </THead>
            <tbody className="divide-y divide-surface-container-high">
              {reservations.slice(0, 6).map((reservation) => (
                <tr key={reservation.id}>
                  <Td className="font-mono text-mono-md tabular-nums">
                    {shortId(reservation.id)}
                  </Td>
                  <Td>{names.get(reservation.userId) ?? 'Unknown client'}</Td>
                  <Td className="text-on-surface-variant">
                    {reservation.vehicle.brand} {reservation.vehicle.model} (
                    {reservation.vehicle.licensePlate})
                  </Td>
                  <Td className="text-on-surface-variant tabular-nums">
                    {formatDateRange(
                      reservation.startDate,
                      reservation.endDate,
                    )}
                  </Td>
                  <Td className="font-mono text-mono-md tabular-nums">
                    {formatMoney(reservation.totalCost)}
                  </Td>
                  <Td>
                    <StatusBadge status={reservation.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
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
    <article className="flex flex-col justify-between gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none">
      <span className="font-body text-label-md text-on-surface-variant">
        {label}
      </span>
      <div className="flex items-baseline justify-between gap-gutter-sm">
        <span
          className={
            accent
              ? 'font-display text-display-lg text-primary tabular-nums'
              : 'font-display text-display-lg tabular-nums'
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
