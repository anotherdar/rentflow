import type {
  PublicUser,
  Reservation,
  ReservationStatus,
} from '@rentflow/shared';
import { reservationStatuses } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Button } from '@/components/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { FilterPills } from '@/components/filter-pills.js';
import { Dialog } from '@/components/dialog.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { PageHeader, Panel, StatusBadge } from '@/components/status.js';
import { Table, Td, Th, THead } from '@/components/table.js';
import { api, errorMessage } from '@/lib/api.js';
import { formatDateRange, formatMoney, shortId } from '@/lib/format.js';
import { queryKeys } from '@/lib/query-keys.js';

const filters: { value: ReservationStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  ...reservationStatuses.map((status) => ({
    value: status,
    label: status.charAt(0) + status.slice(1).toLowerCase(),
  })),
];

export function ReservationsPage() {
  const [status, setStatus] = useState<ReservationStatus | 'ALL'>('ALL');
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    kind: 'reject' | 'cancel';
    reservation: Reservation;
  } | null>(null);
  const queryClient = useQueryClient();
  const reservations = useQuery({
    queryKey: queryKeys.reservations(status === 'ALL' ? undefined : status),
    queryFn: () => api.reservations(status === 'ALL' ? undefined : { status }),
  });
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });
  const names = useMemo(
    () => new Map((users.data ?? []).map((user) => [user.id, user])),
    [users.data],
  );

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['reservations'] });
  };

  const approve = useMutation({
    mutationFn: (id: string) => api.approveReservation(id),
    onSuccess: invalidate,
  });
  const reject = useMutation({
    mutationFn: (id: string) => api.rejectReservation(id),
    onSuccess: async () => {
      setPendingAction(null);
      setSelected(null);
      await invalidate();
    },
  });
  const updateStatus = useMutation({
    mutationFn: (input: {
      id: string;
      status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
    }) => api.setReservationStatus(input.id, input.status),
    onSuccess: async (reservation) => {
      setPendingAction(null);
      setSelected(reservation.status === 'CANCELLED' ? null : reservation);
      await invalidate();
    },
  });

  const error = reservations.error ?? users.error;
  const rows = reservations.data ?? [];

  return (
    <div className="flex flex-col gap-gutter-xl">
      <PageHeader
        title="Reservations Inbox"
        description="Review requests, approve bookings, and move rentals through their lifecycle."
      />
      <FilterPills
        label="Reservation status filters"
        value={status}
        options={filters}
        onChange={setStatus}
      />
      {approve.error || updateStatus.error ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {errorMessage(approve.error ?? updateStatus.error)}
        </p>
      ) : null}
      <QueryBody
        isLoading={reservations.isLoading || users.isLoading}
        isError={Boolean(error)}
        errorMessage={error ? errorMessage(error) : undefined}
        isEmpty={!reservations.isLoading && rows.length === 0}
        loadingLabel="Loading reservations…"
        skeleton={<ListSkeleton label="Loading reservations…" columns={6} />}
        emptyTitle="No reservations"
        emptyDescription="Nothing matches this status."
        onRetry={() => {
          void reservations.refetch();
          void users.refetch();
        }}
      >
        <Panel>
          <ResponsiveRecords
            table={
              <Table>
                <THead>
                  <Th>Reservation ID</Th>
                  <Th>Client Name</Th>
                  <Th>Vehicle and Plate</Th>
                  <Th>Date Range</Th>
                  <Th>Total Cost</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </THead>
                <tbody className="divide-y divide-surface-container-high">
                  {rows.map((reservation) => {
                    const client = names.get(reservation.userId);
                    return (
                      <tr key={reservation.id}>
                        <Td className="font-mono text-mono-md tabular-nums">
                          <button
                            type="button"
                            className="text-primary"
                            onClick={() => setSelected(reservation)}
                          >
                            {shortId(reservation.id)}
                          </button>
                        </Td>
                        <Td className="font-headline text-title-md">
                          {client?.fullName ?? 'Unknown client'}
                        </Td>
                        <Td className="text-on-surface-variant">
                          {reservation.vehicle.brand}{' '}
                          {reservation.vehicle.model} ·{' '}
                          {reservation.vehicle.licensePlate}
                        </Td>
                        <Td className="tabular-nums text-on-surface-variant">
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
                        <Td className="text-right">
                          <ReservationActions
                            reservation={reservation}
                            pending={
                              approve.isPending &&
                              approve.variables === reservation.id
                            }
                            onApprove={() => approve.mutate(reservation.id)}
                            onReject={() => {
                              reject.reset();
                              setPendingAction({ kind: 'reject', reservation });
                            }}
                            onInspect={() => setSelected(reservation)}
                          />
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            }
            cards={rows.map((reservation) => {
              const client = names.get(reservation.userId);
              return (
                <li
                  key={reservation.id}
                  className="flex flex-col gap-gutter-md px-gutter-lg py-gutter-lg"
                >
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div className="min-w-0">
                      <p className="font-headline text-title-md">
                        {client?.fullName ?? 'Unknown client'}
                      </p>
                      <button
                        type="button"
                        className="font-mono text-mono-md text-primary"
                        onClick={() => setSelected(reservation)}
                      >
                        {shortId(reservation.id)}
                      </button>
                    </div>
                    <StatusBadge status={reservation.status} />
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {reservation.vehicle.brand} {reservation.vehicle.model} ·{' '}
                    {reservation.vehicle.licensePlate}
                  </p>
                  <div className="flex items-center justify-between gap-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums">
                    <span>
                      {formatDateRange(
                        reservation.startDate,
                        reservation.endDate,
                      )}
                    </span>
                    <span className="font-mono text-mono-md text-on-surface">
                      {formatMoney(reservation.totalCost)}
                    </span>
                  </div>
                  <ReservationActions
                    reservation={reservation}
                    pending={
                      approve.isPending && approve.variables === reservation.id
                    }
                    stacked
                    onApprove={() => approve.mutate(reservation.id)}
                    onReject={() => {
                      reject.reset();
                      setPendingAction({ kind: 'reject', reservation });
                    }}
                    onInspect={() => setSelected(reservation)}
                  />
                </li>
              );
            })}
          />
        </Panel>
      </QueryBody>
      <ReservationDetail
        reservation={selected}
        client={selected ? names.get(selected.userId) : undefined}
        pending={updateStatus.isPending}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        onStatus={(next) => {
          if (!selected) return;
          if (next === 'CANCELLED') {
            updateStatus.reset();
            setPendingAction({ kind: 'cancel', reservation: selected });
            return;
          }
          updateStatus.mutate({ id: selected.id, status: next });
        }}
      />
      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction?.kind === 'cancel'
            ? 'Cancel reservation'
            : 'Reject reservation'
        }
        description={
          pendingAction?.kind === 'cancel'
            ? 'This stops the rental. The reservation will be marked cancelled.'
            : 'This cancels the pending request. The customer will need a new reservation.'
        }
        confirmLabel={
          pendingAction?.kind === 'cancel'
            ? 'Cancel reservation'
            : 'Reject reservation'
        }
        pending={reject.isPending || updateStatus.isPending}
        error={
          reject.error
            ? errorMessage(reject.error)
            : updateStatus.error
              ? errorMessage(updateStatus.error)
              : null
        }
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        onConfirm={() => {
          if (!pendingAction) return;
          if (pendingAction.kind === 'reject') {
            reject.mutate(pendingAction.reservation.id);
            return;
          }
          updateStatus.mutate({
            id: pendingAction.reservation.id,
            status: 'CANCELLED',
          });
        }}
      />
    </div>
  );
}

function ReservationDetail({
  reservation,
  client,
  pending,
  onOpenChange,
  onStatus,
}: {
  reservation: Reservation | null;
  client?: PublicUser;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onStatus: (status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED') => void;
}) {
  return (
    <Dialog
      open={reservation !== null}
      onOpenChange={onOpenChange}
      title={
        reservation ? `Reservation ${shortId(reservation.id)}` : 'Reservation'
      }
      description="Customer, vehicle, and rental lifecycle."
    >
      {reservation ? (
        <div className="flex flex-col gap-gutter-md font-body text-body-md">
          <Detail
            label="Customer"
            value={client?.fullName ?? 'Unknown client'}
          />
          <Detail label="Email" value={client?.email ?? 'Unavailable'} />
          <Detail label="Phone" value={client?.phone ?? 'No phone on file'} />
          <Detail
            label="Vehicle"
            value={`${reservation.vehicle.brand} ${reservation.vehicle.model} · ${reservation.vehicle.licensePlate}`}
          />
          <Detail
            label="Dates"
            value={formatDateRange(reservation.startDate, reservation.endDate)}
          />
          <Detail label="Total" value={formatMoney(reservation.totalCost)} />
          <div className="flex items-center justify-between">
            <span className="text-on-surface-variant">Status</span>
            <StatusBadge status={reservation.status} />
          </div>
          <div className="flex flex-col gap-gutter-sm border-t border-surface-container-high pt-gutter-md sm:flex-row sm:flex-wrap sm:justify-end">
            {reservation.status === 'APPROVED' ? (
              <Button
                size="sm"
                className="w-full sm:w-auto"
                disabled={pending}
                onClick={() => onStatus('ACTIVE')}
              >
                {pending ? 'Updating…' : 'Mark active'}
              </Button>
            ) : null}
            {reservation.status === 'ACTIVE' ? (
              <Button
                size="sm"
                className="w-full sm:w-auto"
                disabled={pending}
                onClick={() => onStatus('COMPLETED')}
              >
                {pending ? 'Updating…' : 'Mark completed'}
              </Button>
            ) : null}
            {reservation.status === 'APPROVED' ||
            reservation.status === 'ACTIVE' ? (
              <Button
                variant="danger"
                size="sm"
                className="w-full sm:w-auto"
                disabled={pending}
                onClick={() => onStatus('CANCELLED')}
              >
                Cancel reservation
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}

function ReservationActions({
  reservation,
  pending,
  stacked = false,
  onApprove,
  onReject,
  onInspect,
}: {
  reservation: Reservation;
  pending: boolean;
  stacked?: boolean;
  onApprove: () => void;
  onReject: () => void;
  onInspect: () => void;
}) {
  if (reservation.status === 'PENDING') {
    return (
      <div
        className={
          stacked
            ? 'grid grid-cols-2 gap-gutter-sm'
            : 'inline-flex gap-gutter-xs'
        }
      >
        <Button
          variant="success"
          size="sm"
          className={stacked ? 'w-full' : undefined}
          disabled={pending}
          onClick={onApprove}
        >
          {pending ? 'Approving…' : 'Approve'}
        </Button>
        <Button
          variant="danger"
          size="sm"
          className={stacked ? 'w-full' : undefined}
          onClick={onReject}
        >
          Reject
        </Button>
      </div>
    );
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      className={stacked ? 'w-full' : undefined}
      onClick={onInspect}
    >
      Inspect
    </Button>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-gutter-xs sm:flex-row sm:items-start sm:justify-between sm:gap-gutter-md">
      <span className="shrink-0 text-on-surface-variant">{label}</span>
      <span className="min-w-0 break-words sm:text-right">{value}</span>
    </div>
  );
}
