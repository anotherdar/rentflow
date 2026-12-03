import type {
  PublicUser,
  Reservation,
  ReservationStatus,
} from '@rentflow/shared';
import { reservationStatuses } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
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

export function ReservationsPage() {
  const { t } = useTranslation();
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
        title={t('reservations.title')}
        description={t('reservations.description')}
      />
      <FilterPills
        label={t('reservations.filters')}
        value={status}
        options={[
          { value: 'ALL' as const, label: t('status.ALL') },
          ...reservationStatuses.map((value) => ({
            value,
            label: t(`status.${value}`),
          })),
        ]}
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
        loadingLabel={t('reservations.loading')}
        skeleton={
          <ListSkeleton label={t('reservations.loading')} columns={6} />
        }
        emptyTitle={t('reservations.emptyTitle')}
        emptyDescription={t('reservations.emptyDescription')}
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
                  <Th>{t('reservations.id')}</Th>
                  <Th>{t('reservations.client')}</Th>
                  <Th>{t('reservations.vehiclePlate')}</Th>
                  <Th>{t('reservations.dateRange')}</Th>
                  <Th>{t('reservations.totalCost')}</Th>
                  <Th>{t('common.status')}</Th>
                  <Th className="text-right">{t('common.actions')}</Th>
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
                          {client?.fullName ?? t('common.unknownClient')}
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
                          {formatMoney(reservation.totalCost, reservation.currency)}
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
                        {client?.fullName ?? t('common.unknownClient')}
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
                      {formatMoney(reservation.totalCost, reservation.currency)}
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
            ? t('reservations.cancelTitle')
            : t('reservations.rejectTitle')
        }
        description={
          pendingAction?.kind === 'cancel'
            ? t('reservations.cancelDescription')
            : t('reservations.rejectDescription')
        }
        confirmLabel={
          pendingAction?.kind === 'cancel'
            ? t('reservations.cancelConfirm')
            : t('reservations.rejectConfirm')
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
  const { t } = useTranslation();
  return (
    <Dialog
      open={reservation !== null}
      onOpenChange={onOpenChange}
      title={
        reservation
          ? t('reservations.detailTitle', { id: shortId(reservation.id) })
          : t('reservations.detailFallback')
      }
      description={t('reservations.detailDescription')}
    >
      {reservation ? (
        <div className="flex flex-col gap-gutter-md font-body text-body-md">
          <Detail
            label={t('common.customer')}
            value={client?.fullName ?? t('common.unknownClient')}
          />
          <Detail
            label={t('common.email')}
            value={client?.email ?? t('common.unavailable')}
          />
          <Detail
            label={t('common.phone')}
            value={client?.phone ?? t('common.noPhoneOnFile')}
          />
          <Detail
            label={t('common.vehicle')}
            value={`${reservation.vehicle.brand} ${reservation.vehicle.model} · ${reservation.vehicle.licensePlate}`}
          />
          <Detail
            label={t('common.dates')}
            value={formatDateRange(reservation.startDate, reservation.endDate)}
          />
          <Detail
            label={t('common.total')}
            value={formatMoney(reservation.totalCost, reservation.currency)}
          />
          <div className="flex items-center justify-between">
            <span className="text-on-surface-variant">{t('common.status')}</span>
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
                {pending ? t('common.updating') : t('reservations.markActive')}
              </Button>
            ) : null}
            {reservation.status === 'ACTIVE' ? (
              <Button
                size="sm"
                className="w-full sm:w-auto"
                disabled={pending}
                onClick={() => onStatus('COMPLETED')}
              >
                {pending ? t('common.updating') : t('reservations.markCompleted')}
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
                {t('reservations.cancel')}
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
  const { t } = useTranslation();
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
          {pending ? t('reservations.approving') : t('reservations.approve')}
        </Button>
        <Button
          variant="danger"
          size="sm"
          className={stacked ? 'w-full' : undefined}
          onClick={onReject}
        >
          {t('reservations.reject')}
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
      {t('reservations.inspect')}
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
